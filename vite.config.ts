import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// La app interna se sirve en /app (DA-17). En desarrollo, Vite reenvía la API
// y la carta al servidor Express (puerto 3000).
export default defineConfig({
  root: 'src/web',
  base: '/app/',
  plugins: [react()],
  build: {
    outDir: '../../dist/web',
    emptyOutDir: true,
    sourcemap: false,
  },
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      '/api': 'http://localhost:3000',
      '/carta': 'http://localhost:3000',
    },
  },
});
