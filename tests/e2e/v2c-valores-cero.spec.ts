import { expect, request, test, type APIRequestContext, type Page } from '@playwright/test';

/**
 * Pedido del dueño: los campos numéricos arrancan en 0
 * (exchanges/pedido_cero_por_defecto_beer_house.md 1.1.0), en tamaño de
 * celular. Sigue a la etapa B, que deja la jornada abierta: acá se vacían los
 * datos de prueba y se arranca de cero, con una carta de un producto.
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

let api: APIRequestContext;

/** Tocar el campo y escribir: lo escrito reemplaza al 0, no queda "05000". */
async function tocarYEscribir(page: Page, campo: ReturnType<Page['getByLabel']>, texto: string) {
  await campo.click();
  await page.keyboard.type(texto);
  await expect(campo).toHaveValue(texto);
}

test.beforeAll(async () => {
  api = await request.newContext({ baseURL: BASE, extraHTTPHeaders: { Origin: BASE, 'X-Requested-With': 'fetch' } });
  await api.post('/api/sesion', { data: { usuario: 'gerente', contrasena: '4826' } });
  expect((await api.post('/api/admin/vaciar-datos-prueba', { data: { confirmacion: 'VACIAR' } })).status()).toBe(200);
  const cat = (await (await api.post('/api/carta/categorias', { data: { nombre: 'Todo', activa: true } })).json()).id;
  const r = await api.post('/api/carta/productos', {
    data: { categoriaId: cat, nombre: 'Pinta IPA', descripcion: null, sector: 'BARRA', esTirada: false, activo: true, presentaciones: [{ nombre: 'Unidad', precioCentavos: 520000, volumenMl: null, activa: true }] },
  });
  expect(r.status()).toBe(201);
});

test.describe.configure({ mode: 'serial' });

test('abrir la jornada: el efectivo inicial arranca en 0 y con $ 0 pide reconfirmar (CU-08)', async ({ page }) => {
  await gerente(page);
  const campo = page.getByLabel('Efectivo inicial en caja');
  await expect(campo).toHaveValue('0');
  await page.getByRole('button', { name: 'Abrir jornada' }).click();
  await expect(page.getByText('Vas a abrir la jornada sin efectivo inicial ($ 0). ¿Confirmás?')).toBeVisible();
  await page.screenshot({ path: 'test-results/v2c-abrir-cero.png' });
  // Volver deja corregirlo; tocar el campo selecciona el 0.
  await page.getByRole('button', { name: 'Volver' }).click();
  await tocarYEscribir(page, campo, '1000');
  await campo.fill('0');
  await page.getByRole('button', { name: 'Abrir jornada' }).click();
  await page.getByRole('button', { name: 'Sí, abrir sin efectivo' }).click();
  await expect(page.getByRole('heading', { name: /Jornada del/ })).toBeVisible();
});

test('movimiento de caja: el importe arranca en 0 y con 0 no deja registrar (CU-20)', async ({ page }) => {
  await gerente(page);
  await page.getByRole('button', { name: '+ Retiro o gasto' }).click();
  const d = page.getByRole('dialog');
  await expect(d.getByLabel('Importe')).toHaveValue('0');
  await d.getByLabel('Motivo').fill('Compra de hielo');
  await d.getByRole('button', { name: 'Registrar retiro' }).click();
  await expect(d.getByText('El importe tiene que ser mayor que $ 0.')).toBeVisible();
  await tocarYEscribir(page, d.getByLabel('Importe'), '500');
  await d.getByRole('button', { name: 'Cancelar' }).click();
});

test('carta: el precio arranca en 0 y con 0 no se guarda (RF-CAR-03)', async ({ page }) => {
  await gerente(page);
  await page.goto('/app/admin/carta');
  await page.getByRole('group', { name: 'Categoría' }).getByRole('button', { name: 'Todo', exact: true }).click();
  await page.getByRole('button', { name: '+ Producto' }).click();
  const panel = page.getByRole('dialog');
  await panel.getByLabel('Nombre', { exact: true }).fill('Agua');
  await expect(panel.getByLabel('Precio')).toHaveValue('0');
  await panel.getByRole('button', { name: 'Agregar a la carta' }).click();
  await expect(panel.getByText('Poné el precio. Para regalar algo, usá un descuento al cobrar.')).toBeVisible();
  await tocarYEscribir(page, panel.getByLabel('Precio'), '1500');
  await panel.getByRole('button', { name: 'Agregar a la carta' }).click();
  await expect(page.getByText('Agua quedó en la carta.')).toBeVisible();
});

test('cierre de cuenta: el recibido en 0 es "no informado" y un descuento de 0 no se aplica (RF-COB-04, RF-COB-10)', async ({ page }) => {
  const mozo = await request.newContext({ baseURL: BASE, extraHTTPHeaders: { Origin: BASE, 'X-Requested-With': 'fetch' } });
  await mozo.post('/api/sesion', { data: { usuario: 'sofi', contrasena: '7316' } });
  await mozo.post('/api/sesion/rol', { data: { rol: 'MOZO' } });
  const salon = await (await mozo.get('/api/salon')).json();
  const mesa = salon.sectores.flatMap((s: { mesas: { id: number; nombre: string }[] }) => s.mesas).find((m: { nombre: string }) => m.nombre === '4');
  const cuentaId = (await (await mozo.post('/api/cuentas', { data: { tipo: 'MESA', mesaId: mesa.id } })).json()).id;
  const carta = await (await mozo.get('/api/carta/pedido')).json();
  const pinta = carta.categorias.flatMap((c: { productos: { nombre: string; presentaciones: { id: number }[] }[] }) => c.productos).find((p: { nombre: string }) => p.nombre === 'Pinta IPA');
  const r = await mozo.post(`/api/cuentas/${cuentaId}/pedidos`, { data: { clave: crypto.randomUUID(), yaEntregado: true, items: [{ presentacionId: pinta.presentaciones[0].id, cantidad: 1, observacion: null }] } });
  expect(r.status(), await r.text()).toBe(201);
  await mozo.dispose();

  await ingresar(page, 'sofi', '7316', /Mozo/);
  await page.goto(`/app/cuentas/${cuentaId}/cerrar`);
  // Descuento de importe: arranca en 0 y con 0 no se aplica.
  await page.getByRole('button', { name: '+ Descuento sobre la cuenta' }).click();
  const hoja = page.getByRole('dialog');
  await hoja.getByRole('button', { name: '$ importe' }).click();
  await expect(hoja.getByLabel('Importe a descontar')).toHaveValue('0');
  await hoja.getByRole('button', { name: 'Demora' }).click();
  await hoja.getByRole('button', { name: 'Aplicar' }).click();
  await expect(hoja.getByText('Poné el porcentaje o el importe del descuento.')).toBeVisible();
  await hoja.getByRole('button', { name: 'Cancelar' }).click();

  // Recibido en 0: sin vuelto ni error, y se puede cerrar.
  const recibido = page.getByLabel(/Recibido/);
  await expect(recibido).toHaveValue('0');
  await expect(page.getByText('Lo recibido es menos que el importe en efectivo.')).toHaveCount(0);
  await tocarYEscribir(page, recibido, '6000');
  await expect(page.getByText('$ 800', { exact: true })).toBeVisible();
  await recibido.fill('0');
  await page.getByRole('button', { name: 'Cerrar cuenta y cobrar $ 5.200' }).click();
  await page.getByRole('button', { name: 'Sí, cerrar' }).click();
  await expect(page.getByRole('heading', { name: 'Cuenta cerrada' })).toBeVisible();
});

test('arqueo: los medios arrancan en 0 y, si se esperaba plata, pide reconfirmar con la diferencia (CU-18)', async ({ page }) => {
  await gerente(page);
  await page.goto('/app/jornada/cierre');
  const efectivo = page.getByLabel('Contado en Efectivo');
  await expect(efectivo).toHaveValue('0');
  await expect(page.getByLabel('Verificado en QR')).toHaveValue('0');
  await page.getByRole('button', { name: 'Cerrar jornada', exact: true }).click();
  const dialogo = page.getByRole('alertdialog');
  await expect(dialogo.getByRole('heading', { name: 'Quedó un medio en $ 0' })).toBeVisible();
  await expect(dialogo.getByText('Efectivo: contado $ 0, esperado $ 5.200, diferencia −$ 5.200.')).toBeVisible();
  await page.screenshot({ path: 'test-results/v2c-arqueo-cero.png' });
  await dialogo.getByRole('button', { name: 'Volver' }).click();
  // Con lo contado, ya no pregunta por los medios en 0 donde no se esperaba nada.
  await tocarYEscribir(page, efectivo, '5200');
  await page.getByRole('button', { name: 'Cerrar jornada', exact: true }).click();
  await expect(dialogo.getByRole('heading', { name: '¿Cerrar la jornada?' })).toBeVisible();
  await dialogo.getByRole('button', { name: 'Sí, cerrar jornada' }).click();
  await expect(page.getByRole('heading', { name: 'Jornada cerrada' })).toBeVisible();
});
