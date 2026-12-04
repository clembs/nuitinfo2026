import { defineConfig } from 'vite';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const packageRoot = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig({
  root: resolve(packageRoot, 'demo'),
  base: './',
  server: {
    fs: {
      allow: [packageRoot],
    },
  },
  build: {
    outDir: resolve(packageRoot, 'dist-demo'),
    emptyOutDir: true,
  },
});
