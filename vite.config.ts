import { defineConfig } from 'vite';

export default defineConfig({
  base: '/luis-souza/',
  server: {
    host: '127.0.0.1',
    port: 5173,
  },
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 650,
    rollupOptions: {
      output: {
        manualChunks: (id) => {
          if (id.includes('three')) return 'three';
          if (id.includes('src/scene.ts')) return 'scene';
        },
      },
    },
  },
});