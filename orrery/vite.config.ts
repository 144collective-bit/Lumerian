import { defineConfig } from 'vite';

// The 3D library and the account client are split into their own files, so they stay cached
// when the app itself is updated.
export default defineConfig({
  build: {
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/three')) return 'three';
          if (id.includes('node_modules/astronomy-engine')) return 'astronomy';
        },
      },
    },
  },
});
