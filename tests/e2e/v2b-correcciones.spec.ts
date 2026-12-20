import { expect, request, test, type APIRequestContext, type Page } from '@playwright/test';

/**
 * Versión 2.0.0, etapa B: pasos 8 a 13, 15 y 19 de la prueba del dueño
 * (pedido de la 2.0.0, §4.1), en tamaño de celular. Sigue a la etapa A, que
 * termina vaciando los datos de prueba y con la jornada cerrada: acá se arma
 * una carta chica y se abre otra jornada. Existen "gerente", "sofi" y "martin".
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
let cuentaId = 0;

async function sesion(usuario: string, contrasena: string, rol?: string) {
  const c = await request.newContext({ baseURL: BASE, extraHTTPHeaders: { Origin: BASE, 'X-Requested-With': 'fetch' } });
  await c.post('/api/sesion', { data: { usuario, contrasena } });
  if (rol) await c.post('/api/sesion/rol', { data: { rol } });
  return c;
}

/**
 * Lo que no es parte de lo que se prueba acá (pasos 3 a 7, ya probados en la
 * etapa A): la carta, la jornada y la Mesa 2 con dos pintas, una hamburguesa
 * y unas papas; el Pago 1 de las dos pintas con QR y el Pago 2 de las papas
 * con débito.
 */
test.beforeAll(async () => {
  api = await sesion('gerente', '4826');
  const cat = (await (await api.post('/api/carta/categorias', { data: { nombre: 'Todo', activa: true } })).json()).id;
  for (const [nombre, sector, precio] of [
    ['Pinta IPA', 'BARRA', 520000],
    ['Hamburguesa', 'COCINA', 950000],
    ['Papas', 'COCINA', 400000],
  ] as const) {
    const r = await api.post('/api/carta/productos', {
      data: { categoriaId: cat, nombre, descripcion: null, sector, esTirada: false, activo: true, presentaciones: [{ nombre: 'Unidad', precioCentavos: precio, volumenMl: null, activa: true }] },
    });
    expect(r.status()).toBe(201);
  }
  await api.post('/api/jornada', { data: { efectivoInicialCentavos: 2000000 } });

  const mozo = await sesion('sofi', '7316', 'MOZO');
  const salon = await (await mozo.get('/api/salon')).json();
  const mesa2 = salon.sectores.flatMap((s: { mesas: { id: number; nombre: string }[] }) => s.mesas).find((m: { nombre: string }) => m.nombre === '2');
  cuentaId = (await (await mozo.post('/api/cuentas', { data: { tipo: 'MESA', mesaId: mesa2.id } })).json()).id;
  const carta = await (await mozo.get('/api/carta/pedido')).json();
  const pres = (n: string) => carta.categorias.flatMap((c: { productos: { nombre: string; presentaciones: { id: number }[] }[] }) => c.productos).find((p: { nombre: string }) => p.nombre === n).presentaciones[0].id;
  const r = await mozo.post(`/api/cuentas/${cuentaId}/pedidos`, {
    data: {
      clave: crypto.randomUUID(),
      yaEntregado: true,
      items: [
        { presentacionId: pres('Pinta IPA'), cantidad: 2, observacion: null },
        { presentacionId: pres('Hamburguesa'), cantidad: 1, observacion: null },
        { presentacionId: pres('Papas'), cantidad: 1, observacion: null },
      ],
    },
  });
  expect(r.status(), await r.text()).toBe(201);
  const medios = await (await mozo.get('/api/medios-pago')).json();
  const medio = (n: string) => medios.find((m: { nombre: string }) => m.nombre === n).id;
  const d = await (await mozo.get(`/api/cuentas/${cuentaId}`)).json();
  const item = (n: string) => d.items.find((i: { nombre: string }) => i.nombre === n);
  const pagar = (nombre: string, medioNombre: string) =>
    mozo.post(`/api/cuentas/${cuentaId}/pagos`, {
      data: {
        clave: crypto.randomUUID(),
        items: [{ itemId: item(nombre).id, cantidad: item(nombre).cantidad, aPagarVistoCentavos: item(nombre).aPagarCentavos }],
        medios: [{ tipo: 'MEDIO', medioPagoId: medio(medioNombre), importeCentavos: item(nombre).aPagarCentavos, recibidoCentavos: null }],
      },
    });
  expect((await pagar('Pinta IPA', 'QR')).status()).toBe(201);
  expect((await pagar('Papas', 'Débito')).status()).toBe(201);
});

test.describe.configure({ mode: 'serial' });

test('paso 8: anular una pinta pagada con "Dejar a cuenta"; el crédito aparece en el detalle y en el listado', async ({ page }) => {
  await sofi(page);
  await page.getByRole('button', { name: /Mesa 2, ocupada/ }).click();
  await page.getByRole('button', { name: 'Acciones de 2 × Pinta IPA' }).click();
  await page.getByRole('button', { name: 'Anular…' }).click();
  const d = page.getByRole('alertdialog');
  await d.getByRole('button', { name: 'Uno menos' }).click();
  await d.getByRole('radio', { name: 'Mal tirada' }).click();
  await expect(d.getByText('Ya está pagado: $ 5.200')).toBeVisible();
  await d.getByRole('radio', { name: /Dejar a cuenta/ }).click();
  await page.screenshot({ path: 'test-results/v2b-anular-pagado.png' });
  await d.getByRole('button', { name: 'Anular 1 unidad y dejar $ 5.200 a cuenta' }).click();
  await expect(page.getByText('Anulado: 1 × Pinta IPA. Quedaron $ 5.200 a favor del cliente.')).toBeVisible();
  const importes = page.getByRole('region', { name: 'Importes de la cuenta' });
  await expect(importes.getByText('Crédito a favor del cliente')).toBeVisible();
  await expect(importes.getByText('$ 5.200')).toBeVisible();
  await page.getByRole('button', { name: '‹ Mesas' }).click();
  await expect(page.getByText('A favor $ 5.200')).toBeVisible();
});

test('paso 9: un pago con el crédito y otro medio', async ({ page }) => {
  await sofi(page);
  await page.getByRole('button', { name: /Mesa 2, ocupada/ }).click();
  await page.getByRole('button', { name: 'Cobrar' }).click();
  const cobro = page.getByRole('dialog');
  await cobro.getByRole('button', { name: 'Ninguno' }).click();
  await cobro.getByLabel('Pagar 1 × Hamburguesa').check();
  await cobro.getByRole('button', { name: 'Usar $ 5.200 de crédito' }).click();
  await cobro.getByRole('group', { name: 'Medio de pago 2' }).getByRole('button', { name: 'Efectivo' }).click();
  await cobro.getByRole('button', { name: 'Registrar pago de $ 9.500' }).click();
  await expect(page.getByText(/Pago registrado: \$ 9\.500/)).toBeVisible();
  await expect(page.getByRole('region', { name: 'Importes de la cuenta' }).getByText('Crédito a favor del cliente')).toHaveCount(0);
});

test('paso 10: corregir el medio del Pago 1, de QR a efectivo (no se puede anular: una pinta se anuló después)', async ({ page }) => {
  await sofi(page);
  await page.getByRole('button', { name: /Mesa 2, ocupada/ }).click();
  await page.getByRole('button', { name: 'Opciones del pago 1' }).click();
  const hoja = page.getByRole('dialog');
  await expect(hoja.getByText(/No se puede anular: 1 × Pinta IPA se anuló/)).toBeVisible();
  await hoja.getByRole('button', { name: 'Corregir el medio de pago' }).click();
  const c = page.getByRole('dialog');
  await expect(c.getByText('Antes: QR $ 10.400.', { exact: false })).toBeVisible();
  await c.getByRole('group', { name: 'Medio de pago 1' }).getByRole('button', { name: 'Efectivo' }).click();
  await c.getByRole('radio', { name: 'Se registró otro medio' }).click();
  await c.getByRole('button', { name: 'Guardar corrección' }).click();
  await expect(page.getByText('Medio del pago 1 corregido. El pago y sus ítems no cambian.')).toBeVisible();
  await expect(page.getByText('Efectivo $ 10.400')).toBeVisible();
});

test('paso 11: anular el Pago 2, cuyos ítems no cambiaron: las papas vuelven a sin pagar', async ({ page }) => {
  await sofi(page);
  await page.getByRole('button', { name: /Mesa 2, ocupada/ }).click();
  await page.getByRole('button', { name: 'Opciones del pago 2' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Anular el pago…' }).click();
  const d = page.getByRole('alertdialog');
  await expect(d.getByText(/Vuelven a quedar sin pagar: 1 × Papas/)).toBeVisible();
  await d.getByRole('radio', { name: 'Error de carga' }).click();
  await d.getByRole('button', { name: 'Anular el pago' }).click();
  await expect(page.getByText('Pago 2 anulado. Sus ítems vuelven a estar sin pagar.')).toBeVisible();
  await expect(page.getByRole('heading', { name: /Sin pagar/ })).toContainText('$ 4.000');
});

test('paso 12: dividir el saldo entre 3 y marcar "Pidió la cuenta"', async ({ page }) => {
  await sofi(page);
  await page.getByRole('button', { name: /Mesa 2, ocupada/ }).click();
  await page.getByRole('button', { name: 'Dividir', exact: true }).click();
  const h = page.getByRole('dialog');
  await h.getByRole('button', { name: 'Una persona más' }).click();
  await expect(h.getByText('$ 1.334')).toBeVisible();
  await expect(h.getByText('$ 1.333')).toHaveCount(2);
  await page.screenshot({ path: 'test-results/v2b-dividir.png' });
  await h.getByRole('button', { name: 'Marcar que pidió la cuenta' }).click();
  await expect(page.getByText('Marcada: pidió la cuenta.')).toBeVisible();
  await page.getByRole('button', { name: '‹ Mesas' }).click();
  await expect(page.getByText('Pidió la cuenta', { exact: true })).toBeVisible();
});

test('paso 13: mover la cuenta a la Mesa 9, con sus pagos', async ({ page }) => {
  await sofi(page);
  await page.getByRole('button', { name: /Mesa 2, ocupada/ }).click();
  await page.getByRole('button', { name: 'Mover de mesa' }).click();
  await page.getByRole('dialog').getByRole('radio', { name: 'Mesa 9', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Mover a la Mesa 9' }).click();
  await expect(page.getByText('Movida a la Mesa 9.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Mesa 9' })).toBeVisible();
  await expect(page.getByText(/Pago 1 ·/)).toBeVisible();
  await page.getByRole('button', { name: '‹ Mesas' }).click();
  await expect(page.getByRole('button', { name: 'Mesa 2, libre' })).toBeVisible();
});

test('paso 15: el gerente reabre la cuenta cerrada; vuelven los pagos a cuenta, se anula solo el cierre, y se cierra de nuevo', async ({ page }) => {
  // Paso 14, ya probado en la etapa A: se cierra cobrando las papas.
  const mozo = await sesion('sofi', '7316', 'MOZO');
  const d = await (await mozo.get(`/api/cuentas/${cuentaId}`)).json();
  const medios = await (await mozo.get('/api/medios-pago')).json();
  const efectivo = medios.find((m: { nombre: string }) => m.nombre === 'Efectivo').id;
  const r = await mozo.post(`/api/cuentas/${cuentaId}/cierre`, {
    data: { clave: crypto.randomUUID(), version: d.cuenta.version, confirmaSinEntregar: true, descuentoCuenta: null, medios: [{ tipo: 'MEDIO', medioPagoId: efectivo, importeCentavos: 400000, recibidoCentavos: null }] },
  });
  expect(r.status(), await r.text()).toBe(200);

  await gerente(page);
  await expect(page.getByRole('heading', { name: /Cuentas cerradas · 1/ })).toBeVisible();
  await page.getByRole('button', { name: /Mesa 9.*Cerrada a las/ }).click();
  await expect(page.getByText('Cobro al cerrar', { exact: false })).toBeVisible();
  await page.getByRole('button', { name: 'Reabrir la cuenta…' }).click();
  const dlg = page.getByRole('alertdialog');
  await dlg.getByRole('radio', { name: 'Se cobró mal' }).click();
  await dlg.getByRole('button', { name: 'Reabrir la cuenta' }).click();
  await expect(page.getByText('Mesa 9 reabierta.')).toBeVisible();
  await expect(page.getByText('Cobro al cerrar', { exact: false })).toHaveCount(0);
  await expect(page.getByText(/Pago 1 ·/)).toBeVisible();
  await expect(page.getByText(/Pago 3 ·/)).toBeVisible();
  await expect(page.getByRole('region', { name: 'Importes de la cuenta' }).getByText('$ 4.000')).toBeVisible();
  await page.screenshot({ path: 'test-results/v2b-reabierta.png', fullPage: true });

  await page.getByRole('button', { name: 'Cerrar cuenta' }).click();
  await page.getByRole('button', { name: 'Cerrar cuenta y cobrar $ 4.000' }).click();
  await page.getByRole('button', { name: 'Sí, cerrar' }).click();
  await expect(page.getByRole('heading', { name: 'Cuenta cerrada' })).toBeVisible();
});

test('paso 19: el gerente ve el reporte de anulaciones, devoluciones y descuentos con la jornada abierta', async ({ page }) => {
  await gerente(page);
  await page.getByRole('link', { name: 'Reportes' }).click();
  await expect(page.getByRole('heading', { name: 'Anulaciones, devoluciones y descuentos' })).toBeVisible();
  const tabla = page.locator('.tabla-env').first();
  await expect(tabla.getByText('Ítem anulado')).toBeVisible();
  await expect(tabla.getByText('ya estaba entregado · pagado')).toBeVisible();
  await expect(tabla.getByText('Pago 1: QR $ 10.400 → Efectivo $ 10.400')).toBeVisible();
  await expect(tabla.getByText('Pago anulado')).toBeVisible();
  await expect(tabla.getByText('Cuenta reabierta')).toBeVisible();
  await page.screenshot({ path: 'test-results/v2b-reporte.png', fullPage: true });
  // Un recuadro filtra por tipo.
  await page.getByRole('button', { name: /Crédito generado/ }).click();
  await expect(page.getByText('1 registro · crédito generado', { exact: false })).toBeVisible();
  await expect(tabla.getByText('Quedó a cuenta')).toBeVisible();
});

test('mesas con nombre (P-25): se abre una con nombre, una mesa numerada lleva alias, y la mesa con nombre se asigna a una mesa libre', async ({ page }) => {
  await sofi(page);
  // Alias de una mesa numerada (RF-ATE-11).
  await page.getByRole('button', { name: 'Mesa 3, libre' }).click();
  await page.getByRole('button', { name: 'Abrir cuenta y cargar pedido' }).click();
  // Desde la carga del pedido, "‹" vuelve a la cuenta.
  await page.getByRole('button', { name: '‹ Mesa 3' }).click();
  await page.getByRole('button', { name: 'Poner alias' }).click();
  await page.getByLabel('Alias de la Mesa 3').fill('Grupo de Ana');
  await page.getByRole('button', { name: 'Guardar' }).click();
  await expect(page.getByRole('heading', { name: 'Mesa 3 · Grupo de Ana' })).toBeVisible();
  await page.getByRole('button', { name: '‹ Mesas' }).click();
  await expect(page.getByRole('button', { name: /Mesa 3 · Grupo de Ana, ocupada/ })).toBeVisible();

  // Nueva mesa con nombre; el nombre no se repite con el alias (RN-26).
  await page.getByRole('tab', { name: /Con nombre/ }).click();
  await page.getByRole('button', { name: '+ Nueva mesa con nombre' }).click();
  await page.getByLabel('Nombre para reconocer al cliente o al grupo').fill('grupo de ana');
  await expect(page.getByText('Ya hay una cuenta abierta con ese nombre. Elegí otro.')).toBeVisible();
  await page.getByLabel('Nombre para reconocer al cliente o al grupo').fill('Gorra roja');
  await page.getByRole('button', { name: 'Abrir cuenta y cargar pedido' }).click();
  await page.getByRole('button', { name: '‹ Gorra roja' }).click();
  await expect(page.getByText(/Mesa con nombre, sin mesa asignada/)).toBeVisible();
  await page.getByRole('button', { name: '‹ Con nombre' }).click();
  await expect(page.getByRole('button', { name: 'Gorra roja, Sin consumo' })).toBeVisible();
  await page.getByRole('button', { name: 'Gorra roja, Sin consumo' }).click();

  // Asignar a una mesa (RF-ATE-08).
  await page.getByRole('button', { name: 'Asignar a una mesa' }).click();
  const hoja = page.getByRole('dialog');
  await expect(hoja.getByText('Después de asignarla, ya no vuelve a ser mesa con nombre.')).toBeVisible();
  await expect(hoja.getByRole('radio', { name: 'Mesa 3, ocupada' })).toBeDisabled();
  await hoja.getByRole('radio', { name: 'Mesa 5', exact: true }).click();
  await page.screenshot({ path: 'test-results/v2b-asignar.png' });
  await hoja.getByRole('button', { name: 'Asignar a la Mesa 5' }).click();
  await expect(page.getByText('Asignada a la Mesa 5.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Mesa 5 · Gorra roja' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Cambiar alias' })).toBeVisible();
  await page.getByRole('button', { name: '‹ Mesas' }).click();
  await expect(page.getByRole('button', { name: /Mesa 5 · Gorra roja, ocupada/ })).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Con nombre · 0' })).toBeVisible();
  await page.screenshot({ path: 'test-results/v2b-mesas-alias.png' });
});

