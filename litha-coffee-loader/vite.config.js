import { defineConfig } from 'vite';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const packageRoot = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig({
  root: resolve(packageRoot, 'demo'),
  server: {
    fs: {
      allow: [packageRoot],
    },
  },
  build: {
    lib: {
      entry: resolve(packageRoot, 'src/index.js'),
      formats: ['es'],
      fileName: 'index',
      cssFileName: 'style',
    },
    outDir: resolve(packageRoot, 'dist'),
    emptyOutDir: true,
  },
});
