import { defineConfig } from 'vite';
import { resolve } from 'node:path';

// Two pages: the editor (index.html) and the print view (print.html) that the
// editor opens for PDFs and that the command-line exporter renders.
export default defineConfig({
  server: { port: 5180 },
  build: {
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      input: {
        editor: resolve(import.meta.dirname, 'index.html'),
        print: resolve(import.meta.dirname, 'print.html'),
      },
    },
  },
});
