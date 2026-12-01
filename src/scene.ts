import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

type SceneHandle = {
  dispose: () => void;
};

const ACCENT = 0xff4d1c;

function makeGlowTexture(): THREE.CanvasTexture | null {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;

  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, 'rgba(255, 150, 100, 0.95)');
  gradient.addColorStop(0.28, 'rgba(255, 77, 28, 0.55)');
  gradient.addColorStop(0.65, 'rgba(255, 77, 28, 0.12)');
  gradient.addColorStop(1, 'rgba(255, 77, 28, 0)');

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function initHeroScene(canvas: HTMLCanvasElement, onReady: () => void): SceneHandle | null {
  let renderer: THREE.WebGLRenderer;

  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
  } catch {
    return null;
  }

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b0b0b);
  scene.fog = new THREE.FogExp2(0x0b0b0b, 0.022);

  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
  camera.position.set(0, 0.12, 6.6);

  const pixelRatio = Math.min(window.devicePixelRatio || 1, window.innerWidth < 760 ? 1.5 : 1.75);
  renderer.setPixelRatio(pixelRatio);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const environmentTarget = pmrem.fromScene(room, 0.045);
  scene.environment = environmentTarget.texture;
  scene.environmentIntensity = 1.05;
  pmrem.dispose();

  const sculpture = new THREE.Group();
  sculpture.position.set(1.85, 0, 0);
  sculpture.rotation.set(0.05, -0.38, -0.03);
  scene.add(sculpture);

  const paneGeometry = new RoundedBoxGeometry(1.02, 2.24, 0.16, 5, 0.035);
  const paneMaterial = new THREE.MeshPhysicalMaterial({
    color: 0x101014,
    metalness: 0.88,
    roughness: 0.13,
    envMapIntensity: 0.7,
    clearcoat: 0.85,
    clearcoatRoughness: 0.1,
  });

  const rimMaterial = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(ACCENT) },
      uIntensity: { value: 0.42 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormal;
      varying vec3 vViewPosition;

      void main() {
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewPosition = -mvPosition.xyz;
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uIntensity;
      varying vec3 vNormal;
      varying vec3 vViewPosition;

      void main() {
        vec3 normal = normalize(vNormal);
        vec3 viewDir = normalize(vViewPosition);
        float fresnel = pow(1.0 - clamp(dot(normal, viewDir), 0.0, 1.0), 3.1);
        float strength = fresnel * uIntensity;
        gl_FragColor = vec4(uColor * strength, strength);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.FrontSide,
  });

  const basePositions = [
    new THREE.Vector3(-0.075, 0, -0.27),
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.075, 0, 0.27),
  ];
  const baseRotations = [-0.1, 0, 0.1];
  const panes: THREE.Mesh[] = [];

  basePositions.forEach((position, index) => {
    const pane = new THREE.Mesh(paneGeometry, paneMaterial);
    pane.position.copy(position);
    pane.rotation.y = baseRotations[index] ?? 0;
    pane.renderOrder = 1;

    const rim = new THREE.Mesh(paneGeometry, rimMaterial);
    rim.scale.setScalar(1.018);
    rim.renderOrder = 2;
    pane.add(rim);

    sculpture.add(pane);
    panes.push(pane);
  });

  const coreMaterial = new THREE.MeshBasicMaterial({
    color: 0xff5a26,
    transparent: true,
    opacity: 0.45,
    toneMapped: false,
  });
  const coreGeometry = new THREE.CylinderGeometry(0.038, 0.038, 1.9, 14, 1, true);
  const core = new THREE.Mesh(coreGeometry, coreMaterial);
  core.position.set(0, 0, 0.08);
  sculpture.add(core);

  const glowTexture = makeGlowTexture();
  const glowMaterial = new THREE.SpriteMaterial({
    map: glowTexture,
    color: ACCENT,
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });
  const glow = new THREE.Sprite(glowMaterial);
  glow.scale.set(2.2, 2.2, 1);
  glow.position.set(0, 0, 0.05);
  sculpture.add(glow);

  const floorGlowMaterial = new THREE.MeshBasicMaterial({
    map: makeGlowTexture(),
    color: ACCENT,
    transparent: true,
    opacity: 0.2,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });
  const floorGlow = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 5.2), floorGlowMaterial);
  floorGlow.rotation.x = -Math.PI / 2;
  floorGlow.position.y = -1.42;
  scene.add(floorGlow);

  const keyLight = new THREE.DirectionalLight(0xfff1e5, 2.2);
  keyLight.position.set(-5, 5, 4);
  scene.add(keyLight);

  const rimLight = new THREE.PointLight(ACCENT, 28, 12, 2);
  rimLight.position.set(3.5, 0.8, -2.2);
  scene.add(rimLight);

  const fillLight = new THREE.PointLight(0x5c74ff, 15, 12, 2);
  fillLight.position.set(-3.5, -1, 2.4);
  scene.add(fillLight);

  const topLight = new THREE.PointLight(0xffffff, 14, 10, 2);
  topLight.position.set(0.5, 3.5, 2.4);
  scene.add(topLight);

  const coreLight = new THREE.PointLight(ACCENT, 10, 4, 2);
  coreLight.position.set(0, 0, 0.5);
  sculpture.add(coreLight);

  const particleCount = window.innerWidth < 800 ? 45 : 100;
  const particlePositions = new Float32Array(particleCount * 3);
  for (let i = 0; i < particleCount; i += 1) {
    particlePositions[i * 3] = (Math.random() - 0.5) * 8;
    particlePositions[i * 3 + 1] = (Math.random() - 0.5) * 5;
    particlePositions[i * 3 + 2] = (Math.random() - 0.5) * 5;
  }
  const particleGeometry = new THREE.BufferGeometry();
  particleGeometry.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
  const particleMaterial = new THREE.PointsMaterial({
    color: 0xffa080,
    size: 0.022,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true,
  });
  const particles = new THREE.Points(particleGeometry, particleMaterial);
  scene.add(particles);

  let composer: EffectComposer | null = null;
  let bloomPass: UnrealBloomPass | null = null;

  if (window.innerWidth > 800) {
    composer = new EffectComposer(renderer);
    composer.setPixelRatio(pixelRatio);
    composer.addPass(new RenderPass(scene, camera));

    bloomPass = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.28, 0.62, 0.84);
    composer.addPass(bloomPass);
    composer.addPass(new OutputPass());
  }

  let baseX = 1.85;
  let baseY = 0;
  let baseCameraZ = 6.6;
  let baseCameraY = 0.12;
  let entranceStart = performance.now();
  let raf = 0;
  let visible = true;
  let pointerX = 0;
  let pointerY = 0;
  let smoothX = 0;
  let smoothY = 0;
  let scroll = 0;

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  const layout = () => {
    const width = Math.max(canvas.clientWidth, 1);
    const height = Math.max(canvas.clientHeight, 1);
    const aspect = width / height;
    const isPortrait = aspect < 0.92;
    const isPhone = aspect < 0.62;
    const isNarrow = aspect < 1.2;

    camera.aspect = aspect;
    camera.updateProjectionMatrix();

    if (isPortrait && isPhone) {
      baseX = 0;
      baseY = 0.92;
      baseCameraZ = 7.15;
      baseCameraY = 0.28;
      sculpture.scale.setScalar(0.82);
    } else if (isPortrait) {
      baseX = 0.62;
      baseY = 1.08;
      baseCameraZ = 7.2;
      baseCameraY = 0.28;
      sculpture.scale.setScalar(0.68);
    } else {
      baseX = Math.min(2.02, aspect * 1.16);
      baseY = 0;
      baseCameraZ = 6.6;
      baseCameraY = 0.12;
      sculpture.scale.setScalar(isNarrow ? 0.88 : 0.98);
    }

    sculpture.position.x = baseX;
    sculpture.position.y = baseY;
    camera.position.y = baseCameraY;
    camera.position.z = baseCameraZ;
    camera.lookAt(0, isPortrait ? 0.35 : 0, 0);
  };

  const resize = () => {
    const width = Math.max(canvas.clientWidth, 1);
    const height = Math.max(canvas.clientHeight, 1);
    renderer.setSize(width, height, false);
    composer?.setSize(width, height);
    layout();
  };

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(canvas);

  const onPointerMove = (event: PointerEvent) => {
    pointerX = (event.clientX / window.innerWidth) * 2 - 1;
    pointerY = (event.clientY / window.innerHeight) * 2 - 1;
  };

  if (finePointer) {
    window.addEventListener('pointermove', onPointerMove, { passive: true });
  }

  const intersectionObserver = new IntersectionObserver(
    (entries) => {
      const entry = entries[0];
      visible = entry ? entry.isIntersecting : true;
    },
    { threshold: 0 },
  );
  intersectionObserver.observe(canvas);

  const animate = (now: number) => {
    raf = requestAnimationFrame(animate);

    if (!visible || document.hidden) return;

    const time = (now - entranceStart) / 1000;
    const targetScroll = THREE.MathUtils.clamp(
      window.scrollY / Math.max(window.innerHeight, 1),
      0,
      1,
    );

    scroll += (targetScroll - scroll) * 0.075;
    smoothX += (pointerX - smoothX) * 0.055;
    smoothY += (pointerY - smoothY) * 0.055;

    const entrance = THREE.MathUtils.clamp((now - entranceStart) / 1650, 0, 1);
    const easedEntrance = 1 - Math.pow(1 - entrance, 3);

    sculpture.position.x = baseX + smoothX * 0.045;
    sculpture.position.y = baseY + (1 - easedEntrance) * -0.55 + Math.sin(time * 0.55) * 0.018;
    sculpture.rotation.y = -0.38 + smoothX * 0.34 + scroll * 0.55;
    sculpture.rotation.x = 0.05 + smoothY * 0.1 - scroll * 0.15;
    sculpture.rotation.z = -0.03 + smoothX * 0.025;

    panes.forEach((pane, index) => {
      const direction = index === 0 ? -1 : index === 2 ? 1 : 0;
      const base = basePositions[index];
      pane.position.x = (base?.x ?? 0) + direction * scroll * 0.62 + Math.sin(time * 0.5 + index) * 0.006;
      pane.position.z = (base?.z ?? 0) + direction * scroll * 0.32;
      pane.position.y = Math.sin(time * 0.42 + index * 1.7) * 0.008;
      pane.rotation.y = (baseRotations[index] ?? 0) + direction * scroll * 0.36;
    });

    core.scale.y = 1 + scroll * 0.24;
    coreMaterial.opacity = 0.34 + scroll * 0.56;
    glowMaterial.opacity = 0.12 + scroll * 0.4;
    floorGlowMaterial.opacity = 0.14 + scroll * 0.16;
    glow.scale.set(2.2 + scroll * 0.5, 2.2 + scroll * 0.5, 1);

    if (bloomPass) {
      bloomPass.strength = 0.22 + scroll * 0.28 + Math.sin(time * 1.2) * 0.01;
    }

    coreLight.intensity = 6 + scroll * 10;
    particles.rotation.y = time * 0.018;

    camera.position.z = baseCameraZ + scroll * 1.1;
    camera.position.x = smoothX * 0.05;
    camera.lookAt(0, canvas.clientWidth / canvas.clientHeight < 0.92 ? 0.35 : 0, 0);

    if (composer) {
      composer.render();
    } else {
      renderer.render(scene, camera);
    }
  };

  resize();
  renderer.render(scene, camera);
  window.setTimeout(onReady, 40);

  if (!prefersReducedMotion) {
    raf = requestAnimationFrame(animate);
  }

  return {
    dispose() {
      cancelAnimationFrame(raf);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      window.removeEventListener('pointermove', onPointerMove);

      paneGeometry.dispose();
      paneMaterial.dispose();
      rimMaterial.dispose();
      coreGeometry.dispose();
      coreMaterial.dispose();
      glowTexture?.dispose();
      glowMaterial.dispose();
      floorGlow.geometry.dispose();
      floorGlowMaterial.map?.dispose();
      floorGlowMaterial.dispose();
      particleGeometry.dispose();
      particleMaterial.dispose();
      environmentTarget.texture.dispose();
      composer?.dispose();
      renderer.dispose();
    },
  };
}
