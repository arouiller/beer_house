import { expect, request, test, type Browser, type Page } from '@playwright/test';

/**
 * Versión 2.0.0, etapa A: pasos 1 a 7, 14, 16, 17, 18 y 20 de la prueba del
 * dueño (pedido de la 2.0.0, §4.1), en tamaño de celular y con varios
 * dispositivos a la vez. Sigue a las etapas 1 y 2 (misma base): existen
 * "gerente" y "sofi" (Mozo y Cocinero), y una carta chica con la IPA agotada.
 */
const BASE = 'http://localhost:3100';

async function ingresar(page: Page, usuario: string, contrasena: string, rol?: RegExp) {
  await page.context().clearCookies();
  await page.goto('/app/ingresar');
  await page.getByLabel('Usuario').fill(usuario);
  await page.getByLabel('PIN', { exact: true }).fill(contrasena);
  await page.getByRole('button', { name: 'Ingresar' }).click();
  await page.waitForURL((u) => !u.pathname.endsWith('/ingresar'));
  if (rol) await page.getByRole('button', { name: rol }).click();
}
const gerente = (page: Page) => ingresar(page, 'gerente', '4826');
const sofi = (page: Page) => ingresar(page, 'sofi', '7316', /Mozo/);

/** Otro dispositivo, con su propia sesión. */
async function dispositivo(browser: Browser, usuario: string, contrasena: string) {
  const ctx = await browser.newContext({ baseURL: BASE, viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true, locale: 'es-AR', timezoneId: 'America/Argentina/Buenos_Aires' });
  const page = await ctx.newPage();
  await ingresar(page, usuario, contrasena);
  return page;
}

/** Datos que no son parte de lo que se prueba acá: usuarios nuevos y la IPA disponible otra vez. */
test.beforeAll(async () => {
  const api = await request.newContext({ baseURL: BASE, extraHTTPHeaders: { Origin: BASE, 'X-Requested-With': 'fetch' } });
  await api.post('/api/sesion', { data: { usuario: 'gerente', contrasena: '4826' } });
  const carta = await (await api.get('/api/carta')).json();
  const ipa = carta.productos.find((p: { nombre: string }) => p.nombre === 'IPA');
  await api.put(`/api/disponibilidad/productos/${ipa.id}`, { data: { disponible: true } });
  for (const [nombre, roles] of [
    ['martin', ['MOZO']],
    ['cocina', ['COCINERO']],
  ] as const) {
    await api.post('/api/usuarios', { data: { nombre, nombreUsuario: nombre, roles, contrasenaTemporal: '7391' } });
    const u = await request.newContext({ baseURL: BASE, extraHTTPHeaders: { Origin: BASE, 'X-Requested-With': 'fetch' } });
    await u.post('/api/sesion', { data: { usuario: nombre, contrasena: '7391' } });
    await u.post('/api/sesion/contrasena', { data: { nueva: nombre === 'martin' ? '6018' : '6019' } });
  }
});

test.describe.configure({ mode: 'serial' });

test('paso 1: el rol Barman no aparece en Usuarios ni al ingresar (P-19)', async ({ page }) => {
  await gerente(page);
  await page.goto('/app/admin/usuarios');
  await page.getByRole('button', { name: '+ Nuevo usuario' }).click();
  await expect(page.getByRole('dialog').getByText('Mozo', { exact: true })).toBeVisible();
  await expect(page.getByRole('dialog').getByText('Barman', { exact: true })).toHaveCount(0);
});

test('paso 2: el gerente abre la jornada', async ({ page }) => {
  await gerente(page);
  await page.getByLabel('Efectivo inicial en caja').fill('20000');
  await page.getByRole('button', { name: 'Abrir jornada' }).click();
  await expect(page.getByRole('heading', { name: /Jornada del/ })).toBeVisible();
});

test('pasos 3 y 4: pedido con "Ya entregado" y "Cobrar este pedido" de una sola pinta con QR', async ({ page }) => {
  await sofi(page);
  await page.getByRole('button', { name: 'Mesa 4, libre' }).click();
  await page.getByRole('button', { name: 'Abrir cuenta y cargar pedido' }).click();
  await page.getByRole('group', { name: 'Categorías' }).getByRole('button', { name: 'Cervezas tiradas', exact: true }).click();
  const pinta = page.getByRole('button', { name: /Agregar Pinta IPA/ });
  // Un toque suma uno; un doble toque resta uno (decisión 31). Entre toques simples, una pausa mayor que la del doble toque.
  await pinta.click();
  await page.waitForTimeout(400);
  await pinta.click();
  await expect(page.getByRole('button', { name: /Ver pedido · 2 ítems/ })).toBeVisible();
  await page.waitForTimeout(400);
  await pinta.dblclick();
  await expect(page.getByRole('button', { name: /Ver pedido · 1 ítem/ })).toBeVisible();
  await page.waitForTimeout(400);
  await pinta.click();
  await expect(page.getByRole('button', { name: /Ver pedido · 2 ítems/ })).toBeVisible();
  await page.waitForTimeout(400);
  await page.getByRole('group', { name: 'Categorías' }).getByRole('button', { name: 'Para comer', exact: true }).click();
  await page.getByRole('button', { name: /Agregar Hamburguesa clásica/ }).click();
  await page.getByRole('button', { name: /Ver pedido · 3 ítems/ }).click();
  const hoja = page.getByRole('dialog');
  await expect(hoja.getByText('La servís vos ahora')).toBeVisible();
  await expect(hoja.getByText('Va a la cocina')).toBeVisible();
  await expect(hoja.getByLabel(/Ya entregado/)).toBeChecked();
  await page.screenshot({ path: 'test-results/v2a-confirmar.png' });
  await hoja.getByRole('button', { name: 'Confirmar pedido' }).click();

  await expect(page.getByText('Pedido confirmado')).toBeVisible();
  await expect(page.getByText('2 bebidas')).toBeVisible();
  await expect(page.getByText('entregadas', { exact: true })).toBeVisible();
  await expect(page.getByText('en la comanda de cocina')).toBeVisible();
  await page.screenshot({ path: 'test-results/v2a-confirmado.png' });
  await page.getByRole('button', { name: 'Cobrar este pedido · $ 19.900' }).click();

  // Solo una pinta: una menos, y sin la hamburguesa.
  const cobro = page.getByRole('dialog');
  await cobro.getByRole('button', { name: 'Una menos de Pinta IPA' }).click();
  await cobro.getByLabel('Pagar 1 × Hamburguesa clásica').uncheck();
  await expect(cobro.getByText('$ 5.200').first()).toBeVisible();
  await cobro.getByRole('group', { name: 'Medio de pago 1' }).getByRole('button', { name: 'QR' }).click();
  await page.screenshot({ path: 'test-results/v2a-cobrar.png' });
  await cobro.getByRole('button', { name: 'Registrar pago de $ 5.200' }).click();
  await expect(page.getByText(/Pago registrado: \$ 5\.200\. La cuenta sigue abierta\./)).toBeVisible();

  const importes = page.getByRole('region', { name: 'Importes de la cuenta' });
  await expect(importes.getByText('$ 5.200')).toBeVisible();
  await expect(importes.getByText('$ 14.700')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Pagados' })).toBeVisible();
});

test('paso 5: otro mozo carga una pinta sin "Ya entregado"; aparece en los dos celulares; el segundo que la entrega recibe un aviso', async ({ page, browser }) => {
  await sofi(page);
  await expect(page.getByRole('button', { name: /Mesa 4, ocupada, Debe \$ 14\.700/ })).toBeVisible();

  const martin = await dispositivo(browser, 'martin', '6018');
  await martin.getByRole('button', { name: /Mesa 4, ocupada/ }).click();
  await martin.getByRole('button', { name: '+ Pedido' }).click();
  await martin.getByRole('group', { name: 'Categorías' }).getByRole('button', { name: 'Cervezas tiradas', exact: true }).click();
  await martin.getByRole('button', { name: /Agregar Pinta IPA/ }).click();
  await martin.getByRole('button', { name: /Ver pedido/ }).click();
  await martin.getByRole('dialog').getByLabel(/Ya entregado/).uncheck();
  await expect(martin.getByRole('dialog').getByText('Va a "Para preparar en barra"')).toBeVisible();
  await martin.getByRole('dialog').getByRole('button', { name: 'Confirmar pedido' }).click();
  await martin.getByRole('button', { name: 'No, sigue abierta' }).click();

  // En el celular de Sofía, sin tocar nada, en 30 segundos o menos.
  const franja = page.getByRole('region', { name: 'Para preparar en barra' });
  await expect(franja).toBeVisible({ timeout: 35_000 });
  await expect(franja.getByText('Mesa 4: 1 × Pinta IPA')).toBeVisible();
  await page.screenshot({ path: 'test-results/v2a-franja.png' });
  await martin.goto('/app/mesas');
  await martin.getByRole('region', { name: 'Para preparar en barra' }).getByRole('button', { name: /Entregada/ }).click();
  await expect(martin.getByText('Entregada: Pinta IPA (Mesa 4).')).toBeVisible();
  // Sofía todavía la ve: al tocarla, el aviso dice que ya la entregó Martín.
  await franja.getByRole('button', { name: /Entregada/ }).click();
  await expect(page.getByRole('alertdialog')).toContainText('martin ya la entregó');
  await expect(page.getByRole('alertdialog')).toContainText('No hace falta prepararla');
  await martin.context().close();
});

test('paso 6: la cocina ve la hamburguesa sin tocar nada, la prepara y la marca lista; el mozo la entrega', async ({ page, browser }) => {
  const cocina = await dispositivo(browser, 'cocina', '6019');
  await expect(cocina).toHaveURL(/\/app\/comandas\/cocina$/);
  const comanda = cocina.getByRole('article', { name: 'Mesa 4, ronda 1' });
  await comanda.getByRole('button', { name: /Hamburguesa clásica, Pendiente/ }).click();
  await comanda.getByRole('button', { name: /Hamburguesa clásica, En preparación/ }).click();
  await expect(cocina.locator('.listo-tarjeta', { hasText: 'Hamburguesa clásica' })).toBeVisible();
  await cocina.screenshot({ path: 'test-results/v2a-cocina.png' });
  await cocina.context().close();

  await sofi(page);
  await page.getByRole('button', { name: /Mesa 4, ocupada.*1 listos/ }).click();
  await page.getByRole('button', { name: 'Marcar entregado' }).click();
  await expect(page.getByText('Entregado: Hamburguesa clásica.')).toBeVisible();
});

test('paso 7: un descuento sobre un ítem sin pagar baja el saldo', async ({ page }) => {
  await sofi(page);
  await page.getByRole('button', { name: /Mesa 4, ocupada, Debe \$ 19\.900/ }).click();
  await page.getByRole('region', { name: /^Sin pagar/ }).getByRole('button', { name: 'Acciones de 1 × Pinta IPA' }).first().click();
  await page.getByRole('button', { name: 'Aplicar descuento' }).click();
  const hoja = page.getByRole('dialog');
  await hoja.getByRole('button', { name: '%', exact: true }).click();
  await hoja.getByLabel('Porcentaje').fill('50');
  await hoja.getByRole('button', { name: 'Demora' }).click();
  await hoja.getByRole('button', { name: 'Aplicar' }).click();
  await expect(page.getByText('Descuento aplicado.')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Importes de la cuenta' }).getByText('$ 17.300')).toBeVisible();
  await page.screenshot({ path: 'test-results/v2a-cuenta.png', fullPage: true });
});

test('paso 14: cerrar la cuenta con 10 % sobre lo consumido; la mesa queda libre', async ({ page }) => {
  await sofi(page);
  await page.getByRole('button', { name: /Mesa 4, ocupada/ }).click();
  await page.getByRole('button', { name: 'Cerrar cuenta' }).click();
  await page.getByRole('button', { name: '+ Descuento sobre la cuenta' }).click();
  // Consumido: 5.200 + 2.600 + 9.500 + 5.200 = 22.500; el 10 % son 2.250.
  await expect(page.getByRole('dialog').getByText(/Se calcula sobre todo lo consumido \(\$ 22\.500\)/)).toBeVisible();
  await page.getByRole('dialog').getByRole('button', { name: 'Invitación de la casa' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Aplicar' }).click();
  await expect(page.getByText('− $ 2.250')).toBeVisible();
  await page.screenshot({ path: 'test-results/v2a-cerrar.png', fullPage: true });
  await page.getByRole('button', { name: 'Cerrar cuenta y cobrar $ 15.050' }).click();
  await page.getByRole('button', { name: 'Sí, cerrar' }).click();
  await expect(page.getByRole('heading', { name: 'Cuenta cerrada' })).toBeVisible();
  await page.getByRole('button', { name: 'Volver a mesas' }).click();
  await expect(page.getByRole('button', { name: 'Mesa 4, libre' })).toBeVisible();
});

test('paso 16: mesa con nombre (antes, cuenta de barra), una pinta pagada en efectivo con vuelto, y se cierra', async ({ page }) => {
  await sofi(page);
  await page.getByRole('tab', { name: /Con nombre/ }).click();
  await page.getByRole('button', { name: '+ Nueva mesa con nombre' }).click();
  await page.getByLabel('Nombre para reconocer al cliente o al grupo').fill('Lucas');
  await page.getByRole('button', { name: 'Abrir cuenta y cargar pedido' }).click();
  await page.getByRole('group', { name: 'Categorías' }).getByRole('button', { name: 'Cervezas tiradas', exact: true }).click();
  await page.getByRole('button', { name: /Agregar Pinta IPA/ }).click();
  await page.getByRole('button', { name: /Ver pedido/ }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Confirmar pedido' }).click();
  await page.getByRole('button', { name: 'Cobrar este pedido · $ 5.200' }).click();
  const cobro = page.getByRole('dialog');
  await cobro.getByLabel(/Recibido/).fill('10000');
  await expect(cobro.getByText('$ 4.800')).toBeVisible();
  await cobro.getByRole('button', { name: 'Registrar pago de $ 5.200' }).click();
  await expect(page.getByText(/Vuelto: \$ 4\.800\./)).toBeVisible();
  await page.getByRole('button', { name: 'Cerrar cuenta' }).click();
  await expect(page.getByText('A cobrar ahora')).toBeVisible();
  await page.getByRole('button', { name: 'Cerrar cuenta', exact: true }).click();
  await page.getByRole('button', { name: 'Sí, cerrar' }).click();
  await expect(page.getByRole('heading', { name: 'Cuenta cerrada' })).toBeVisible();
  await expect(page.getByText('"Lucas" ya no aparece en las mesas con nombre.')).toBeVisible();
});

test('paso 17: una mesa abierta por error se cierra sin consumo', async ({ page }) => {
  await sofi(page);
  await page.getByRole('button', { name: 'Mesa 7, libre' }).click();
  await page.getByRole('button', { name: 'Abrir cuenta y cargar pedido' }).click();
  await page.getByRole('button', { name: '‹ Mesa 7' }).click();
  await page.getByRole('button', { name: 'Cerrar cuenta sin consumo' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Cerrar sin consumo' }).click();
  await expect(page.getByText('Mesa 7: cerrada sin consumo.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Mesa 7, libre' })).toBeVisible();
});

test('paso 18: dos personas cierran la misma cuenta a la vez; la segunda recibe un aviso claro', async ({ page, browser }) => {
  await sofi(page);
  await page.getByRole('button', { name: 'Mesa 8, libre' }).click();
  await page.getByRole('button', { name: 'Abrir cuenta y cargar pedido' }).click();
  await page.getByRole('group', { name: 'Categorías' }).getByRole('button', { name: 'Otras bebidas', exact: true }).click();
  await page.getByRole('button', { name: /Agregar Gaseosa/ }).click();
  await page.getByRole('button', { name: /Ver pedido/ }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Confirmar pedido' }).click();
  await page.getByRole('button', { name: 'No, sigue abierta' }).click();
  const cuenta = page.url();

  const martin = await dispositivo(browser, 'martin', '6018');
  await martin.goto(`${cuenta}/cerrar`);
  await page.goto(`${cuenta}/cerrar`);
  await martin.getByRole('button', { name: 'Cerrar cuenta y cobrar $ 2.500' }).click();
  await page.getByRole('button', { name: 'Cerrar cuenta y cobrar $ 2.500' }).click();
  await martin.getByRole('button', { name: 'Sí, cerrar' }).click();
  await expect(martin.getByRole('heading', { name: 'Cuenta cerrada' })).toBeVisible();
  await page.getByRole('button', { name: 'Sí, cerrar' }).click();
  await expect(page.getByRole('heading', { name: 'Esta cuenta ya se cerró' })).toBeVisible();
  await expect(page.getByText(/martin cerró esta cuenta/)).toBeVisible();
  await martin.context().close();
});

test('paso 20: el gerente registra un retiro y cierra la jornada; el efectivo esperado resta el retiro', async ({ page }) => {
  await gerente(page);
  await page.getByRole('button', { name: '+ Retiro o gasto' }).click();
  await page.getByRole('dialog').getByLabel('Importe').fill('3000');
  await page.getByRole('dialog').getByLabel('Motivo').fill('Retiro para resguardo');
  await page.getByRole('dialog').getByRole('button', { name: 'Registrar retiro' }).click();
  await page.getByRole('button', { name: 'Cerrar jornada…' }).click();
  // 20.000 + 15.050 + 5.200 + 2.500 en efectivo − 3.000 de retiro
  await expect(page.getByText('Esperado $ 39.750 = inicial $ 20.000 + cobrado $ 22.750 − retiros y gastos $ 3.000')).toBeVisible();
  await page.getByLabel('Contado en Efectivo').fill('39750');
  await page.getByLabel('Verificado en QR').fill('5200');
  for (const m of ['Débito', 'Mercado Pago', 'Transferencia']) await page.getByLabel(`Verificado en ${m}`).fill('0');
  await page.screenshot({ path: 'test-results/v2a-arqueo.png', fullPage: true });
  await page.getByRole('button', { name: 'Cerrar jornada', exact: true }).click();
  await page.getByRole('button', { name: 'Sí, cerrar jornada' }).click();
  await expect(page.getByRole('heading', { name: 'Jornada cerrada' })).toBeVisible();
});

test('el gerente vacía los datos de prueba: la carta y la operación se borran, los usuarios quedan (decisión 33)', async ({ page }) => {
  await gerente(page);
  await page.goto('/app/admin/usuarios');
  await page.getByRole('link', { name: 'Datos de prueba' }).click();
  await page.getByRole('button', { name: 'Vaciar los datos de prueba' }).click();
  await expect(page.getByText('Escribí VACIAR para confirmar.')).toBeVisible();
  await page.getByLabel('Para confirmar, escribí VACIAR').fill('VACIAR');
  await page.screenshot({ path: 'test-results/v2a-vaciar.png' });
  await page.getByRole('button', { name: 'Vaciar los datos de prueba' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Listo. Se borraron' })).toContainText('4 productos en 3 categorías');
  await page.goto('/app/admin/carta');
  await expect(page.getByRole('heading', { name: 'Empezá por una categoría' })).toBeVisible();
  await page.goto('/app/admin/usuarios');
  await expect(page.getByText('usuario: sofi')).toBeVisible();
});

test('el gerente ve el código QR de la carta y lo descarga; con una dirección provisoria, avisa que no se imprima (RF-QR-03)', async ({ page }) => {
  await gerente(page);
  await page.goto('/app/admin/usuarios');
  await page.getByRole('link', { name: 'Código QR' }).click();
  await expect(page.getByText(`${BASE}/carta`)).toBeVisible();
  await expect(page.getByText('Esta dirección es provisoria: no imprimas el QR para las mesas.')).toBeVisible();
  await expect(page.getByRole('img', { name: `Código QR que abre ${BASE}/carta` })).toBeVisible();
  const [descarga] = await Promise.all([page.waitForEvent('download'), page.getByRole('link', { name: 'Descargar PNG' }).click()]);
  expect(descarga.suggestedFilename()).toBe('carta-qr.png');
  await page.screenshot({ path: 'test-results/v2a-qr.png', fullPage: true });
});
