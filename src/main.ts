import './style.css';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger);

const root = document.documentElement;
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

root.classList.remove('no-js');
root.classList.add('js');
root.classList.toggle('reduce', reduceMotion);

if (!reduceMotion) {
  root.classList.add('motion');
}

/* ---------- Smooth scroll ---------- */

let lenis: Lenis | null = null;

if (!reduceMotion) {
  lenis = new Lenis({
    duration: 1.15,
    smoothWheel: true,
    wheelMultiplier: 0.9,
  });

  lenis.on('scroll', ScrollTrigger.update);

  gsap.ticker.add((time) => {
    lenis?.raf(time * 1000);
  });
  gsap.ticker.lagSmoothing(0);
}

const scrollToElement = (target: HTMLElement) => {
  if (lenis) {
    lenis.scrollTo(target, { duration: 1.35 });
  } else {
    target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
  }
};

/* ---------- Header + progress ---------- */

const header = document.querySelector<HTMLElement>('.site-header');
const progressBar = document.querySelector<HTMLElement>('.scroll-progress__bar');

const updateScrollUI = () => {
  header?.classList.toggle('is-scrolled', window.scrollY > 24);

  if (progressBar) {
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    const progress = maxScroll > 0 ? Math.min(window.scrollY / maxScroll, 1) : 0;
    progressBar.style.transform = `scaleX(${progress})`;
  }
};

window.addEventListener('scroll', updateScrollUI, { passive: true });
updateScrollUI();

/* ---------- Clock + year ---------- */

const timeFormatter = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Fortaleza',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
  hourCycle: 'h23',
});

const updateClock = () => {
  const time = timeFormatter.format(new Date());
  document.querySelectorAll<HTMLElement>('[data-clock]').forEach((element) => {
    element.textContent = time;
  });
};

updateClock();
window.setInterval(updateClock, 30_000);

document.querySelectorAll<HTMLElement>('.site-footer [data-year]').forEach((element) => {
  element.textContent = String(new Date().getFullYear());
});

/* ---------- Menu mobile ---------- */

const menu = document.querySelector<HTMLElement>('#menu');
const menuToggle = document.querySelector<HTMLButtonElement>('.menu-toggle');

const isMenuOpen = () => menu?.classList.contains('is-open') ?? false;

const setMenu = (open: boolean, restoreFocus = true) => {
  if (!menu || !menuToggle) return;

  menu.classList.toggle('is-open', open);
  menu.setAttribute('aria-hidden', String(!open));
  menuToggle.setAttribute('aria-expanded', String(open));
  menuToggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
  document.body.classList.toggle('menu-open', open);

  if (open) {
    lenis?.stop();
    menu.querySelector<HTMLAnchorElement>('.menu__nav a')?.focus({ preventScroll: true });
  } else {
    lenis?.start();
    if (restoreFocus) {
      menuToggle.focus({ preventScroll: true });
    }
  }
};

menuToggle?.addEventListener('click', () => setMenu(!isMenuOpen()));

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && isMenuOpen()) {
    setMenu(false);
  }
});

window.matchMedia('(min-width: 981px)').addEventListener('change', (event) => {
  if (event.matches && isMenuOpen()) {
    setMenu(false, false);
  }
});

/* ---------- Anchor links ---------- */

document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]:not(.skip-link)').forEach((link) => {
  link.addEventListener('click', (event) => {
    const hash = link.getAttribute('href');
    if (!hash || hash === '#') return;

    const target = document.querySelector<HTMLElement>(hash);
    if (!target) return;

    event.preventDefault();

    if (isMenuOpen()) {
      setMenu(false, false);
    }

    scrollToElement(target);

    if (window.location.hash !== hash) {
      window.history.pushState(null, '', hash);
    }
  });
});

/* ---------- Footer top ---------- */

document.querySelector<HTMLButtonElement>('[data-top]')?.addEventListener('click', () => {
  scrollToElement(document.querySelector<HTMLElement>('#inicio') ?? document.body);
});

/* ---------- Intro + reveals ---------- */

if (!reduceMotion) {
  const intro = gsap.timeline({
    delay: 0.15,
    defaults: { ease: 'expo.out' },
  });

  gsap.set('.hero__fade', { y: 18 });

  intro
    .to('.hero__title .line > span', {
      y: 0,
      duration: 1.35,
      stagger: 0.075,
    })
    .to(
      '.hero__fade',
      {
        opacity: 1,
        y: 0,
        duration: 1.05,
        stagger: 0.07,
      },
      0.34,
    );

  ScrollTrigger.batch('[data-reveal]', {
    start: 'top 88%',
    once: true,
    onEnter: (batch) => {
      gsap.to(batch, {
        opacity: 1,
        y: 0,
        duration: 1,
        ease: 'power3.out',
        stagger: 0.075,
        overwrite: true,
      });
    },
  });

  document.fonts?.ready.then(() => ScrollTrigger.refresh());
}

/* ---------- Cursor ---------- */

const cursor = document.querySelector<HTMLElement>('.cursor');
const cursorRing = document.querySelector<HTMLElement>('.cursor__ring');

if (finePointer && !reduceMotion && cursor && cursorRing) {
  document.body.classList.add('custom-cursor');

  const moveCursor = (event: PointerEvent) => {
    cursor.style.transform = `translate3d(${event.clientX}px, ${event.clientY}px, 0)`;
    cursor.classList.add('is-visible');
  };

  window.addEventListener('pointermove', moveCursor, { passive: true });

  document.addEventListener('pointerover', (event) => {
    const target = event.target as Element | null;
    cursorRing.classList.toggle(
      'is-active',
      Boolean(target?.closest('a, button, summary, [data-case]')),
    );
  });
}

/* ---------- Magnetic buttons ---------- */

if (finePointer && !reduceMotion) {
  document.querySelectorAll<HTMLElement>('.magnetic').forEach((element) => {
    element.addEventListener('pointermove', (event) => {
      const rect = element.getBoundingClientRect();
      const x = ((event.clientX - rect.left - rect.width / 2) / rect.width) * 12;
      const y = ((event.clientY - rect.top - rect.height / 2) / rect.height) * 12;
      element.style.transform = `translate(${x}px, ${y}px)`;
    });

    element.addEventListener('pointerleave', () => {
      element.style.transform = '';
    });
  });
}

/* ---------- 3D card tilt ---------- */

if (finePointer && !reduceMotion) {
  document.querySelectorAll<HTMLElement>('[data-tilt]').forEach((card) => {
    card.addEventListener('pointermove', (event) => {
      const rect = card.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;

      card.style.setProperty('--ry', `${x * 5}deg`);
      card.style.setProperty('--rx', `${y * -5}deg`);
    });

    card.addEventListener('pointerleave', () => {
      card.style.setProperty('--ry', '0deg');
      card.style.setProperty('--rx', '0deg');
    });
  });
}

/* ---------- Case dialog ---------- */

const caseDialog = document.querySelector<HTMLDialogElement>('#case-dialog');
const casePreviewHost = caseDialog?.querySelector<HTMLElement>('.case-dialog__preview');

const setCaseField = (name: string, value: string) => {
  const element = caseDialog?.querySelector<HTMLElement>(`[data-case-${name}]`);
  if (element) element.textContent = value;
};

let lastCaseTrigger: HTMLButtonElement | null = null;

document.querySelectorAll<HTMLElement>('[data-case]').forEach((card) => {
  const trigger = card.querySelector<HTMLButtonElement>('.lab-card__hit');
  const browser = card.querySelector<HTMLElement>('.browser');

  trigger?.addEventListener('click', () => {
    if (!caseDialog) return;

    lastCaseTrigger = trigger;

    if (browser && casePreviewHost) {
      casePreviewHost.replaceChildren(browser.cloneNode(true));
    }

    setCaseField('label', card.dataset.label ?? 'Conceito');
    setCaseField('title', card.dataset.title ?? 'Estudo');
    setCaseField('desc', card.dataset.desc ?? '');
    setCaseField('sector', card.dataset.sector ?? '—');
    setCaseField('year', card.dataset.year ?? '—');

    caseDialog.showModal();
    lenis?.stop();
  });
});

caseDialog?.addEventListener('close', () => {
  lenis?.start();
  const trigger = lastCaseTrigger;
  window.setTimeout(() => trigger?.focus({ preventScroll: true }), 0);
});

caseDialog?.addEventListener('click', (event) => {
  if (event.target === caseDialog) {
    caseDialog.close();
  }
});

caseDialog?.querySelector<HTMLButtonElement>('.case-dialog__close')?.addEventListener('click', () => {
  caseDialog.close();
});

/* ---------- Hero WebGL ---------- */

const hero = document.querySelector<HTMLElement>('.hero');
const canvas = document.querySelector<HTMLCanvasElement>('#webgl');

if (hero) {
  if (reduceMotion || !canvas) {
    hero.classList.add('is-fallback');
  } else {
    const loadScene = () => {
      import('./scene')
        .then(({ initHeroScene }) => {
          const handle = initHeroScene(canvas, () => hero.classList.add('is-ready'));
          if (!handle) {
            hero.classList.add('is-fallback');
          }
        })
        .catch(() => {
          hero.classList.add('is-fallback');
        });
    };

    if ('requestIdleCallback' in window) {
      window.requestIdleCallback(loadScene, { timeout: 1200 });
    } else {
      setTimeout(loadScene, 120);
    }
  }
}

/* ---------- Refresh triggers once everything is sized ---------- */

window.addEventListener('load', () => {
  ScrollTrigger.refresh();
});
