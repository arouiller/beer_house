import { expect, request, test, type APIRequestContext, type Page } from '@playwright/test';

/**
 * Growlers y préstamo de envases (P-26, entrega de diseño 1.3.1, §8), en
 * tamaño de celular. Arranca de cero: vacía los datos de prueba, carga una
 * IPA tirada con pinta y presentación de 2 litros, y abre la jornada.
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

let api: APIRequestContext;

test.beforeAll(async () => {
  api = await request.newContext({ baseURL: BASE, extraHTTPHeaders: { Origin: BASE, 'X-Requested-With': 'fetch' } });
  await api.post('/api/sesion', { data: { usuario: 'gerente', contrasena: '4826' } });
  expect((await api.post('/api/admin/vaciar-datos-prueba', { data: { confirmacion: 'VACIAR' } })).status()).toBe(200);
  const cat = (await (await api.post('/api/carta/categorias', { data: { nombre: 'Tiradas', activa: true } })).json()).id;
  const r = await api.post('/api/carta/productos', {
    data: {
      categoriaId: cat,
      nombre: 'IPA',
      descripcion: null,
      sector: 'BARRA',
      esTirada: true,
      activo: true,
      presentaciones: [
        { nombre: 'Pinta', precioCentavos: 520000, volumenMl: 473, activa: true },
        { nombre: 'Growler', precioCentavos: 1300000, volumenMl: 2000, activa: true },
      ],
    },
  });
  expect(r.status(), await r.text()).toBe(201);
  const j = await api.post('/api/jornada', { data: { efectivoInicialCentavos: 0 } });
  expect(j.status(), await j.text()).toBe(201);
});

test.describe.configure({ mode: 'serial' });

test('carta: el gerente marca "Growler" en la presentación de 2 litros de una tirada (CU-04 4d)', async ({ page }) => {
  await gerente(page);
  await page.goto('/app/admin/carta');
  await page.getByRole('button', { name: 'Editar IPA' }).click();
  const panel = page.getByRole('dialog');
  await expect(panel.getByText('Marcá “Growler” en la de 2 litros')).toBeVisible();
  await panel.getByLabel('Growler: growler').check();
  await panel.getByRole('button', { name: 'Guardar cambios' }).click();
  await expect(page.getByText('Cambios guardados.')).toBeVisible();
  await expect(page.getByText('growler', { exact: true })).toBeVisible();
});

test('envases: el alta arranca en 0, con 0 no se registra, y suma al total (CU-27)', async ({ page }) => {
  await sofi(page);
  await page.goto('/app/prestamos?vista=envases');
  const cant = page.getByLabel('Cantidad');
  await expect(cant).toHaveValue('0');
  await page.getByLabel('Motivo').fill('Compra inicial');
  await page.getByRole('button', { name: 'Registrar alta' }).click();
  await expect(page.getByText('La cantidad tiene que ser mayor que 0.')).toBeVisible();
  await cant.click();
  await page.keyboard.type('5');
  await page.getByRole('button', { name: 'Registrar alta' }).click();
  await expect(page.getByText('Alta de 5 envases registrada.')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Estado de los envases' })).toContainText('Total5');
  await expect(page.getByText('+ 5 envases · alta')).toBeVisible();
});

test('venta de mostrador: elige growlers, presta un envase con nombre, cobra con vuelto y queda cerrada (CU-25)', async ({ page }) => {
  await sofi(page);
  await page.goto('/app/mesas');
  await page.getByRole('link', { name: 'Venta de mostrador' }).click();
  await expect(page.getByRole('heading', { name: 'Venta de mostrador' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Elegí un growler' })).toBeDisabled();
  await page.getByRole('button', { name: 'Un Growler IPA más' }).click();
  await page.getByRole('button', { name: 'Un Growler IPA más' }).click();
  // Los envases arrancan en 0 prestados: lo habitual es que el cliente traiga el suyo.
  await expect(page.getByText('Todos los envases son del cliente')).toBeVisible();
  await page.getByRole('button', { name: 'Un prestado más' }).click();
  await expect(page.getByText('1 prestado · 1 del cliente')).toBeVisible();
  await expect(page.getByText('Quedan 5 envases disponibles; después de esta venta, 4.')).toBeVisible();
  await page.getByRole('button', { name: 'Cobrar $ 26.000' }).click();
  await expect(page.getByText('Escribí el nombre y apellido de quien se lleva el envase.').first()).toBeVisible();
  await page.getByLabel(/Nombre y apellido de quien se lleva el envase/).fill('Juan Pérez');
  const recibido = page.getByLabel(/Recibido/);
  await expect(recibido).toHaveValue('0');
  await recibido.click();
  await page.keyboard.type('30000');
  await page.screenshot({ path: 'test-results/v2d-mostrador.png' });
  await page.getByRole('button', { name: 'Cobrar $ 26.000' }).click();
  await expect(page.getByRole('heading', { name: 'Venta registrada' })).toBeVisible();
  await expect(page.getByText('2 × Growler IPA (1 prestado)')).toBeVisible();
  await expect(page.getByText('Envase prestado a Juan Pérez')).toBeVisible();
  await expect(page.getByText('$ 4.000')).toBeVisible();
  await expect(page.getByText('Envases disponibles: 4.')).toBeVisible();
  await page.getByRole('button', { name: 'Volver a mesas' }).click();
  await expect(page.getByRole('link', { name: 'Growlers prestados · 1' })).toBeVisible();
});

test('préstamos: devolución con "Deshacer", y la búsqueda sin acentos trae el historial (CU-26, RF-GRW-07)', async ({ page }) => {
  await sofi(page);
  await page.goto('/app/mesas');
  await page.getByRole('link', { name: 'Growlers prestados · 1' }).click();
  const tarjeta = page.getByRole('article', { name: /Juan Pérez/ });
  await expect(tarjeta).toContainText('1 envase');
  await expect(tarjeta).toContainText('hoy');
  await tarjeta.getByRole('button', { name: 'Devuelto' }).click();
  const hoja = page.getByRole('dialog');
  await expect(hoja.getByText('Lo puede traer otra persona. El envase vuelve a estar disponible.')).toBeVisible();
  await hoja.getByRole('button', { name: 'Registrar 1 envase devuelto' }).click();
  await expect(page.getByText('1 envase devuelto de Juan Pérez.')).toBeVisible();
  await expect(page.getByText('No hay envases prestados.')).toBeVisible();
  await page.getByRole('status').getByRole('button', { name: 'Deshacer' }).click();
  await expect(page.getByText('Deshecho: el envase vuelve a estar prestado a Juan Pérez.')).toBeVisible();
  await expect(page.getByRole('article', { name: /Juan Pérez/ })).toBeVisible();

  await page.getByLabel('Buscar por nombre del cliente').fill('juan perez');
  await expect(page.getByRole('heading', { name: 'Historial de “juan perez”' })).toBeVisible();
  await expect(page.locator('.hist')).toContainText('Prestado');
});

test('pedido en una mesa: el growler pide el envase y un nombre; al anularlo pregunta si se lo llevó (CU-10 5d, CU-13 3b)', async ({ page }) => {
  const mozo = await request.newContext({ baseURL: BASE, extraHTTPHeaders: { Origin: BASE, 'X-Requested-With': 'fetch' } });
  await mozo.post('/api/sesion', { data: { usuario: 'sofi', contrasena: '7316' } });
  await mozo.post('/api/sesion/rol', { data: { rol: 'MOZO' } });
  const salon = await (await mozo.get('/api/salon')).json();
  const mesa = salon.sectores.flatMap((s: { mesas: { id: number; nombre: string }[] }) => s.mesas).find((m: { nombre: string }) => m.nombre === '4');
  const cuentaId = (await (await mozo.post('/api/cuentas', { data: { tipo: 'MESA', mesaId: mesa.id } })).json()).id;
  await mozo.dispose();

  await sofi(page);
  await page.goto(`/app/cuentas/${cuentaId}/pedido`);
  await page.getByRole('button', { name: /^Agregar Growler IPA/ }).click();
  await page.getByRole('button', { name: /^Ver pedido/ }).click();
  const hoja = page.getByRole('dialog');
  await expect(hoja.getByRole('heading', { name: 'Envases de los growlers' })).toBeVisible();
  await expect(hoja.getByText('Envase del cliente')).toBeVisible();
  await hoja.getByRole('button', { name: 'Un prestado más' }).click();
  await hoja.getByRole('button', { name: 'Confirmar pedido' }).click();
  await expect(hoja.getByText('Escribí el nombre y apellido de quien se lleva el envase.')).toBeVisible();
  await hoja.getByLabel(/Nombre y apellido de quien se lleva el envase/).fill('Ana Muñoz');
  await hoja.getByRole('button', { name: 'Confirmar pedido' }).click();
  await expect(page.getByText('1 envase prestado')).toBeVisible();
  await expect(page.getByText('a Ana Muñoz')).toBeVisible();
  await page.getByRole('button', { name: 'No, sigue abierta' }).click();

  await expect(page.getByText('Envase prestado a Ana Muñoz')).toBeVisible();
  await page.getByRole('button', { name: 'Acciones de 1 × Growler IPA' }).click();
  await page.getByRole('button', { name: 'Anular…' }).click();
  const d = page.getByRole('alertdialog');
  await d.getByRole('button', { name: 'Anular 1 unidad' }).click();
  await expect(d.getByText('Indicá si se llevó el envase.')).toBeVisible();
  await d.getByRole('radio', { name: /No se lo llevó/ }).click();
  await expect(d.getByText('Se anula 1 préstamo a Ana Muñoz.')).toBeVisible();
  await d.getByRole('button', { name: 'Anular 1 unidad' }).click();
  await expect(page.getByText('Anulado: 1 × Growler IPA. Se anula 1 préstamo a Ana Muñoz.')).toBeVisible();
});

test('reporte de growlers: vendidos por variedad, envase y lugar, y el estado de los envases (RF-REP-10)', async ({ page }) => {
  await gerente(page);
  await page.goto('/app/reportes/anulaciones');
  await page.getByRole('link', { name: 'Growlers' }).click();
  await expect(page.getByRole('heading', { name: 'Growlers', exact: true })).toBeVisible();
  const resumen = page.getByRole('region', { name: 'Resumen' });
  await expect(resumen).toContainText('Growlers vendidos2');
  await expect(resumen).toContainText('4 L');
  await expect(resumen).toContainText('$ 26.000');
  await expect(resumen).toContainText('4 disponibles');
  const fila = page.getByRole('row', { name: /IPA/ });
  // Propio 1, prestado 1, mostrador 2, mesas 0, total 2.
  await expect(fila).toContainText('IPA11202');
  await page.screenshot({ path: 'test-results/v2d-reporte.png', fullPage: true });
});
