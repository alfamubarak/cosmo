import { defineConfig } from 'vite';

export default defineConfig({
  // Relative base keeps the build portable (static hosting, subfolders, file previews).
  base: './',
  server: {
    port: 5173,
    open: true,
  },
  build: {
    target: 'es2022',
    sourcemap: true,
  },
});
