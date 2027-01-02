import { defineConfig } from 'vite';
import { resolve } from 'node:path';

// The 3D library and the account client are split into their own files, so they stay cached
// when the app itself is updated.
export default defineConfig({
  build: {
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      input: { main: resolve(import.meta.dirname, 'index.html'), deck: resolve(import.meta.dirname, 'deck.html'), tarot: resolve(import.meta.dirname, 'tarot.html'), suit: resolve(import.meta.dirname, 'suit.html'), learn: resolve(import.meta.dirname, 'learn.html'), wheel: resolve(import.meta.dirname, 'wheel.html'), tree: resolve(import.meta.dirname, 'tree.html'), work: resolve(import.meta.dirname, 'work.html'), hermetics: resolve(import.meta.dirname, 'hermetics.html'), temple: resolve(import.meta.dirname, 'hermetics-temple.html'), profile: resolve(import.meta.dirname, 'profile.html'), alchemy: resolve(import.meta.dirname, 'alchemy.html'), astrology: resolve(import.meta.dirname, 'astrology.html'), kabbalah: resolve(import.meta.dirname, 'kabbalah.html'), mysticism: resolve(import.meta.dirname, 'mysticism.html'), quantum: resolve(import.meta.dirname, 'quantum.html'), library: resolve(import.meta.dirname, 'library.html'), blackWhole: resolve(import.meta.dirname, 'quantum/black-whole.html'), singularity: resolve(import.meta.dirname, 'quantum/singularity.html') },
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/three')) return 'three';
          if (id.includes('node_modules/astronomy-engine')) return 'astronomy';
        },
      },
    },
  },
});
