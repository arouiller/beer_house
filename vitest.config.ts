import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    setupFiles: ['tests/ayudas/entorno.ts'],
    // Las pruebas de integración comparten una sola base de prueba, que cada
    // archivo vuelve a crear: no se pueden correr en paralelo.
    fileParallelism: false,
    testTimeout: 30_000,
    hookTimeout: 60_000,
  },
});
