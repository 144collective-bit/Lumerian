import { defineConfig } from 'vite';
import { resolve } from 'node:path';

// Two pages: the editor (index.html) and the print view (print.html) that the
// editor previews in an iframe and that the exporter turns into PDFs.
export default defineConfig({
  server: { port: 5180 },
  build: {
    // Paged.js is one ~500 kB module; it only loads in the print view.
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      input: {
        editor: resolve(import.meta.dirname, 'index.html'),
        print: resolve(import.meta.dirname, 'print.html'),
      },
    },
  },
});
