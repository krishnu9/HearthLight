import { defineConfig } from 'vite';

// The project keeps every generated texture and audio-free asset under `assets/`.
// Vite serves that folder as its public root, so an asset stored at
// `assets/tower.lantern.t1.png` is loaded from the URL `/tower.lantern.t1.png`.
export default defineConfig({
  base: './',
  publicDir: 'assets',
  server: {
    port: 5172,
    strictPort: true,
  },
  build: {
    target: 'es2022',
    outDir: 'dist',
    sourcemap: true,
    // Phaser is one large engine chunk. The game bundle is expected to exceed Vite's
    // default 500 kB warning threshold, so set a deliberate ceiling for this project.
    chunkSizeWarningLimit: 1600,
  },
});
