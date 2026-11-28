import { expect, test, type Page } from '@playwright/test';

/**
 * Pasos 3 a 8 y 10 de la prueba del dueño (pedido §4.1): abrir la jornada,
 * abrir una mesa, cargar un pedido, verlo en las comandas de cocina y de
 * barra, prepararlo, entregarlo y anular un ítem. Sigue a las etapas 1 y 2
 * (misma base): existen "gerente" y "sofi" (Mozo y Barman), y una carta chica
 * con la IPA agotada.
 */
async function ingresar(page: Page, usuario: string, contrasena: string, rol?: RegExp) {
  // Otra persona en el mismo dispositivo: se empieza sin sesión.
  await page.context().clearCookies();
  await page.goto('/app/ingresar');
  await page.getByLabel('Usuario').fill(usuario);
  await page.getByLabel('Contraseña', { exact: true }).fill(contrasena);
  await page.getByRole('button', { name: 'Ingresar' }).click();
  await page.waitForURL((u) => !u.pathname.endsWith('/ingresar'));
  if (rol) await page.getByRole('button', { name: rol }).click();
}

const gerente = (page: Page) => ingresar(page, 'gerente', 'gerente-propia-1');
const mozo = (page: Page) => ingresar(page, 'sofi', 'sofi-propia-2', /Mozo/);

async function categoria(page: Page, nombre: string) {
  await page.getByRole('group', { name: 'Categorías' }).getByRole('button', { name: nombre, exact: true }).click();
}

test.describe.configure({ mode: 'serial' });

test('sin jornada no se opera; el gerente la abre con el efectivo inicial (CU-08, paso 3)', async ({ page }) => {
  await mozo(page);
  await expect(page).toHaveURL(/\/app\/mesas$/);
  await expect(page.getByRole('heading', { name: 'Todavía no se abrió la jornada' })).toBeVisible();

  await gerente(page);
  await expect(page).toHaveURL(/\/app\/jornada$/);
  await page.getByRole('button', { name: 'Abrir jornada' }).click();
  await expect(page.getByText(/Escribí el efectivo/)).toBeVisible();
  await page.getByLabel('Efectivo inicial en caja').fill('20000');
  await page.getByRole('button', { name: 'Abrir jornada' }).click();
  await expect(page.getByRole('heading', { name: /Jornada del/ })).toBeVisible();
  await expect(page.locator('.cifra').first()).toHaveText('$ 20.000');
  await page.screenshot({ path: 'test-results/etapa3-jornada.png' });
});

test('el mozo abre la mesa 4 y carga un pedido; el borrador sobrevive a recargar (CU-09, CU-10, pasos 4 y 5)', async ({ page }) => {
  await mozo(page);
  await page.getByRole('button', { name: 'Mesa 4, libre' }).click();
  await page.getByRole('button', { name: 'Abrir cuenta y cargar pedido' }).click();
  await expect(page.getByRole('heading', { name: 'Nuevo pedido' })).toBeVisible();

  // La IPA está agotada desde la etapa 2: no se puede pedir (RN-11).
  await categoria(page, 'Cervezas tiradas');
  await expect(page.getByRole('button', { name: /Agregar Pinta IPA/ })).toBeDisabled();

  await categoria(page, 'Para comer');
  await page.getByRole('button', { name: /Agregar Hamburguesa clásica/ }).click();
  await page.getByRole('button', { name: /Agregar Hamburguesa clásica/ }).click();
  await page.getByRole('button', { name: /Agregar Docena Empanadas/ }).click();

  // El borrador queda en el dispositivo (05 §7.3).
  await page.reload();
  await expect(page.getByRole('button', { name: /Ver pedido · 3 ítems/ })).toBeVisible();

  await categoria(page, 'Otras bebidas');
  await page.getByRole('button', { name: /Agregar Gaseosa/ }).click();
  await page.getByRole('button', { name: /Ver pedido · 4 ítems/ }).click();
  const hoja = page.getByRole('dialog');
  await hoja.getByLabel('Observación de Hamburguesa clásica').fill('sin cebolla');
  await page.screenshot({ path: 'test-results/etapa3-borrador.png' });
  await hoja.getByRole('button', { name: 'Confirmar pedido' }).click();

  await expect(page).toHaveURL(/\/app\/cuentas\/\d+$/);
  await expect(page.getByText('Pedido enviado a barra y cocina.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Mesa 4' })).toBeVisible();
  // 2 × 9.500 + 19.000 + 2.500
  await expect(page.locator('.total-grande')).toHaveText('$ 40.500');
  await expect(page.getByText('Ronda 1')).toBeVisible();
  await page.screenshot({ path: 'test-results/etapa3-cuenta.png' });
});

test('si se corta la respuesta al confirmar, reintentar no duplica el pedido (RNF-02)', async ({ page }) => {
  await mozo(page);
  await page.getByRole('button', { name: /Mesa 4, ocupada/ }).click();
  await page.getByRole('button', { name: '+ Agregar pedido' }).click();
  await categoria(page, 'Otras bebidas');
  for (let i = 0; i < 3; i++) await page.getByRole('button', { name: /Agregar Gaseosa/ }).click();
  await page.getByRole('button', { name: /Ver pedido · 3 ítems/ }).click();

  // El pedido llega al servidor, pero la respuesta se pierde.
  let cortadas = 0;
  await page.route('**/api/cuentas/*/pedidos', async (route) => {
    if (cortadas++ === 0) {
      await route.fetch();
      await route.abort('internetdisconnected');
    } else await route.continue();
  });
  await page.getByRole('dialog').getByRole('button', { name: 'Confirmar pedido' }).click();
  await expect(page.getByText(/Se cortó la conexión y no sabemos si el pedido llegó/)).toBeVisible();
  await page.getByRole('dialog').getByRole('button', { name: 'Reintentar' }).click();
  await expect(page.getByText(/ya había llegado antes del corte/)).toBeVisible();
  await expect(page.getByText('Ronda 2')).toBeVisible();
  await expect(page.getByText('Ronda 3')).toHaveCount(0);
  await expect(page.locator('.total-grande')).toHaveText('$ 48.000');
});

test('cocina y barra ven sus comandas y las preparan (CU-11, pasos 6 y 7)', async ({ page }) => {
  await gerente(page);
  await page.goto('/app/comandas/cocina');
  const comanda = page.getByRole('article', { name: 'Mesa 4, ronda 1' });
  await expect(comanda).toBeVisible();
  await expect(comanda.getByText('“sin cebolla”')).toBeVisible();
  await expect(comanda.getByText('Gaseosa')).toHaveCount(0); // solo lo de su sector

  await comanda.getByRole('button', { name: /Hamburguesa clásica, Pendiente/ }).click();
  await expect(comanda.getByRole('button', { name: /Hamburguesa clásica, En preparación/ })).toBeVisible();
  await comanda.getByRole('button', { name: /Hamburguesa clásica, En preparación/ }).click();
  await expect(page.locator('.listo-tarjeta', { hasText: 'Hamburguesa clásica' })).toBeVisible();
  await page.screenshot({ path: 'test-results/etapa3-comandas-cocina.png' });

  await page.goto('/app/comandas/barra');
  const r1 = page.getByRole('article', { name: 'Mesa 4, ronda 1' });
  await r1.getByRole('button', { name: 'Todo en preparación' }).click();
  await r1.getByRole('button', { name: 'Todo listo' }).click();
  await expect(page.getByText('Mesa 4: todo listo.')).toBeVisible();
  await expect(page.getByRole('article', { name: 'Mesa 4, ronda 2' })).toBeVisible();
  await page.screenshot({ path: 'test-results/etapa3-comandas-barra.png' });
});

test('el mozo entrega lo listo y anula lo que no se preparó (CU-12, CU-13, pasos 8 y 10)', async ({ page }) => {
  await mozo(page);
  await expect(page.getByRole('button', { name: /Mesa 4, ocupada, .*2 listos/ })).toBeVisible();
  await page.getByRole('button', { name: /Mesa 4, ocupada/ }).click();
  await expect(page.getByText('2 ítems listos para entregar')).toBeVisible();
  await page.getByRole('button', { name: 'Entregar todos' }).click();
  await expect(page.getByText('2 ítems entregados.')).toBeVisible();

  // Lo entregado no se anula en esta versión.
  await page.getByRole('button', { name: /Hamburguesa clásica/ }).click();
  await expect(page.getByText(/Ya está entregado/)).toBeVisible();

  // Anular una parte: 1 de las 3 gaseosas de la ronda 2 (CU-13 1b).
  await page.locator('.ronda', { hasText: 'Ronda 2' }).getByRole('button', { name: /Gaseosa/ }).click();
  await page.getByRole('button', { name: 'Anular…' }).click();
  const d = page.getByRole('alertdialog');
  await d.getByRole('button', { name: 'Uno menos' }).click();
  await d.getByRole('button', { name: 'Uno menos' }).click();
  await d.getByRole('radio', { name: 'Cambió de idea' }).click();
  await d.getByRole('button', { name: 'Anular ítem' }).click();
  await expect(page.getByText('Anulado: 1 × Gaseosa.')).toBeVisible();

  // La docena de empanadas, entera, con "Otro" motivo.
  await page.getByRole('button', { name: /Docena Empanadas/ }).click();
  await page.getByRole('button', { name: 'Anular…' }).click();
  await d.getByRole('radio', { name: 'Otro…' }).click();
  await d.getByRole('button', { name: 'Anular ítem' }).click();
  await expect(d.getByText('El motivo es obligatorio.')).toBeVisible();
  await d.getByLabel('Otro motivo').fill('Tardaba mucho');
  await d.getByRole('button', { name: 'Anular ítem' }).click();
  await expect(page.getByText('Anulado: 1 × Docena Empanadas.')).toBeVisible();
  // 48.000 − 2.500 − 19.000
  await expect(page.locator('.total-grande')).toHaveText('$ 26.500');
  await page.screenshot({ path: 'test-results/etapa3-anulado.png', fullPage: true });
});

test('cocina ve el aviso de la anulación y lo descarta (RF-COM-07)', async ({ page }) => {
  await gerente(page);
  await page.goto('/app/comandas/cocina');
  const aviso = page.locator('.aviso-anulacion', { hasText: 'Empanadas' });
  await expect(aviso).toBeVisible();
  await expect(page.getByRole('article', { name: 'Mesa 4, ronda 1' })).toHaveCount(0); // ya no queda nada por preparar
  await aviso.getByRole('button', { name: 'Descartar' }).click();
  await expect(aviso).toHaveCount(0);
});

test('el barman abre una cuenta de barra con nombre y le carga un pedido (CU-09 barra)', async ({ page }) => {
  await ingresar(page, 'sofi', 'sofi-propia-2', /Barman/);
  await expect(page).toHaveURL(/\/app\/comandas\/barra$/);
  await page.getByRole('link', { name: 'Cuentas de barra' }).click();
  await page.getByRole('button', { name: '+ Nueva cuenta de barra' }).click();
  await page.getByRole('button', { name: 'Banqueta 1' }).click();
  await page.getByRole('button', { name: 'Abrir cuenta y cargar pedido' }).click();
  await categoria(page, 'Otras bebidas');
  await page.getByRole('button', { name: /Agregar Gaseosa/ }).click();
  await page.getByRole('button', { name: /Ver pedido/ }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Confirmar pedido' }).click();
  await expect(page.getByRole('heading', { name: 'Banqueta 1' })).toBeVisible();
  await expect(page.getByText('Pedido enviado a barra.')).toBeVisible();

  // El nombre no se repite entre las abiertas (CU-09 2a).
  await page.goto('/app/barra');
  await page.getByRole('button', { name: '+ Nueva cuenta de barra' }).click();
  await page.getByLabel('Nombre para reconocer al cliente').fill('banqueta 1');
  await expect(page.getByText('Ya hay una cuenta abierta con ese nombre. Elegí otro.')).toBeVisible();
  await page.getByRole('button', { name: 'Cancelar' }).click();

  // El panel del gerente cuenta las dos cuentas abiertas.
  await gerente(page);
  await expect(page.getByRole('heading', { name: /Cuentas abiertas · 2/ })).toBeVisible();
  await page.screenshot({ path: 'test-results/etapa3-panel.png', fullPage: true });
});
