import { defineConfig } from 'vite';
import { resolve } from 'node:path';

const input = {
  editor: resolve(import.meta.dirname, 'index.html'),
  print: resolve(import.meta.dirname, 'print.html'),
};

// Two pages: the editor (index.html) and the print view (print.html) that the
// editor opens for PDFs and that the command-line exporter renders.
// `--mode page` builds the editor alone, for a private page on claude.ai (src/hosted.ts).
export default defineConfig(({ mode }) => ({
  server: { port: 5180 },
  ...(mode === 'page' && { base: './' }),
  build: {
    chunkSizeWarningLimit: 600,
    ...(mode === 'page' && { outDir: 'out/page', emptyOutDir: true }),
    rollupOptions: { input: mode === 'page' ? { editor: input.editor } : input },
  },
}));
