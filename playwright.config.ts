import { defineConfig, devices } from '@playwright/test';

/**
 * Recorrido de punta a punta (05 §12, pedido de versión funcional §4.2), en el
 * tamaño de pantalla de un celular. Corre contra la app compilada (`npm run
 * build`) y una base propia que se vacía en cada corrida (scripts/e2e-servidor.mjs).
 */
export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: false,
  workers: 1,
  timeout: 60_000,
  reporter: [['list']],
  use: {
    baseURL: 'http://localhost:3100',
    ...devices['Pixel 7'],
    locale: 'es-AR',
    timezoneId: 'America/Argentina/Buenos_Aires',
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'node scripts/e2e-servidor.mjs',
    url: 'http://localhost:3100/api/salud',
    reuseExistingServer: false,
    timeout: 60_000,
  },
});
