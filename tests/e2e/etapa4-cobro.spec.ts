import { expect, test, type Page } from '@playwright/test';

/**
 * Pasos 12 a 15 de la prueba del dueño (pedido §4.1): un retiro de efectivo,
 * cobrar la mesa con un descuento por ítem y otro sobre la cuenta y dos
 * medios de pago, cobrar la cuenta de barra en efectivo con vuelto y cerrar
 * la jornada con arqueo. Sigue a la etapa 3 (misma base): jornada abierta con
 * $ 20.000; Mesa 4 con $ 26.500 (2 gaseosas sin entregar) y Banqueta 1 con
 * una gaseosa de $ 2.500.
 */
async function ingresar(page: Page, usuario: string, contrasena: string, rol?: RegExp) {
  await page.context().clearCookies();
  await page.goto('/app/ingresar');
  await page.getByLabel('Usuario').fill(usuario);
  await page.getByLabel('Contraseña', { exact: true }).fill(contrasena);
  await page.getByRole('button', { name: 'Ingresar' }).click();
  await page.waitForURL((u) => !u.pathname.endsWith('/ingresar'));
  if (rol) await page.getByRole('button', { name: rol }).click();
}
const gerente = (page: Page) => ingresar(page, 'gerente', 'gerente-propia-1');

test.describe.configure({ mode: 'serial' });

test('el gerente registra un retiro de efectivo (CU-20, paso 12)', async ({ page }) => {
  await gerente(page);
  await page.getByRole('button', { name: '+ Retiro o gasto' }).click();
  const d = page.getByRole('dialog');
  await d.getByRole('button', { name: 'Registrar retiro' }).click();
  await expect(d.getByText('El motivo es obligatorio.')).toBeVisible();
  await d.getByLabel('Importe').fill('5000');
  await d.getByLabel('Motivo').fill('Retiro para resguardo');
  await d.getByRole('button', { name: 'Registrar retiro' }).click();
  await expect(page.getByText('Retiro de $ 5.000 registrado.')).toBeVisible();
  await expect(page.locator('.cifra').first()).toHaveText('$ 15.000');
  await expect(page.getByText('Retiro · Retiro para resguardo')).toBeVisible();
});

test('el mozo cobra la mesa con descuento por ítem, descuento sobre la cuenta y dos medios (CU-16, paso 13)', async ({ page }) => {
  await ingresar(page, 'sofi', 'sofi-propia-2', /Mozo/);
  await page.getByRole('button', { name: /Mesa 4, ocupada/ }).click();
  await page.getByRole('button', { name: 'Cobrar', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Cobrar Mesa 4' })).toBeVisible();
  await expect(page.getByText('1 ítem todavía sin entregar')).toBeVisible();

  // Descuento por ítem: $ 6.500 de las hamburguesas ($ 19.000).
  await page.getByRole('button', { name: 'Descontar 2 × Hamburguesa clásica' }).click();
  const hoja = page.getByRole('dialog');
  await hoja.getByRole('button', { name: '$ importe' }).click();
  await hoja.getByLabel('Importe a descontar').fill('6500');
  await hoja.getByRole('button', { name: 'Aplicar' }).click();
  await expect(hoja.getByText('Elegí un motivo.')).toBeVisible();
  await hoja.getByRole('button', { name: 'Demora' }).click();
  await hoja.getByRole('button', { name: 'Aplicar' }).click();

  // 10 % sobre la cuenta, calculado después del descuento por ítem (RN-16): 10 % de $ 20.000.
  await page.getByRole('button', { name: '+ Descuento sobre la cuenta' }).click();
  await expect(hoja.getByText(/Se calcula sobre \$ 20\.000, el total después de los descuentos por ítem/)).toBeVisible();
  await hoja.getByRole('button', { name: 'Invitación de la casa' }).click();
  await hoja.getByRole('button', { name: 'Aplicar' }).click();
  const totales = page.getByRole('region', { name: 'Totales' });
  await expect(totales.getByText('$ 26.500')).toBeVisible();
  await expect(totales.getByText('− $ 6.500')).toBeVisible();
  await expect(totales.getByText('− $ 2.000')).toBeVisible();
  await expect(totales.getByText('$ 18.000')).toBeVisible();

  // Dos medios: mitad en efectivo y el resto con débito.
  await page.getByRole('button', { name: '+ Pagar con otro medio también' }).click();
  await expect(page.getByLabel(/Importe en Efectivo/)).toHaveValue('9000');
  await expect(page.getByLabel(/Importe en Débito/)).toHaveValue('9000');
  // El último medio completa lo que falta, hasta que se lo escribe a mano (prototipo de cobro).
  await page.getByLabel(/Importe en Efectivo/).fill('10000');
  await expect(page.getByLabel(/Importe en Débito/)).toHaveValue('8000');
  await page.getByLabel(/Importe en Débito/).fill('9000');
  await expect(page.getByText('Los importes superan el total por $ 1.000')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Cobrar $ 18.000' })).toBeDisabled();
  await page.getByLabel(/Importe en Débito/).fill('8000');
  await expect(page.getByText('Los importes suman el total')).toBeVisible();
  await page.screenshot({ path: 'test-results/etapa4-cobro.png', fullPage: true });

  await page.getByRole('button', { name: 'Cobrar $ 18.000' }).click();
  await expect(page.getByRole('alertdialog').getByText('Incluye 1 ítem sin entregar.')).toBeVisible();
  await page.getByRole('button', { name: 'Sí, cobrar $ 18.000' }).click();
  await expect(page.getByRole('heading', { name: 'Cuenta cobrada' })).toBeVisible();
  await expect(page.getByText('$ 18.000 · Mesa 4 quedó libre')).toBeVisible();
  await page.screenshot({ path: 'test-results/etapa4-cobrada.png' });
  await page.getByRole('button', { name: 'Volver a mesas' }).click();
  await expect(page.getByRole('button', { name: 'Mesa 4, libre' })).toBeVisible();
});

test('el barman cobra la cuenta de barra en efectivo, con vuelto (CU-16, paso 14)', async ({ page }) => {
  await ingresar(page, 'sofi', 'sofi-propia-2', /Barman/);
  await page.getByRole('link', { name: 'Cuentas de barra' }).click();
  await page.getByRole('button', { name: /Banqueta 1/ }).click();
  await page.getByRole('button', { name: 'Cobrar', exact: true }).click();
  await page.getByLabel(/Recibido/).fill('2000');
  await expect(page.getByText('Lo recibido es menos que el importe en efectivo.')).toBeVisible();
  await page.getByLabel(/Recibido/).fill('5000');
  await expect(page.getByText('$ 2.500').last()).toBeVisible();
  await page.getByRole('button', { name: 'Cobrar $ 2.500' }).click();
  await page.getByRole('button', { name: 'Sí, cobrar $ 2.500' }).click();
  await expect(page.getByRole('heading', { name: 'Cuenta cobrada' })).toBeVisible();
  await expect(page.getByText('Vuelto a entregar')).toBeVisible();
});

test('el gerente cierra la jornada con arqueo: inicial + efectivo − retiro (CU-18, paso 15)', async ({ page }) => {
  await gerente(page);
  await expect(page.getByText('Cobrado · 2 cuentas')).toBeVisible();
  await page.getByRole('button', { name: 'Cerrar jornada…' }).click();
  // 20.000 inicial + 10.000 + 2.500 en efectivo − 5.000 de retiro
  await expect(page.getByText('Esperado $ 27.500 = inicial $ 20.000 + cobrado $ 12.500 − retiros y gastos $ 5.000')).toBeVisible();

  await page.getByRole('button', { name: 'Cerrar jornada', exact: true }).click();
  await expect(page.getByText(/Completá lo contado o verificado de cada medio/)).toBeVisible();
  await page.getByLabel('Contado en Efectivo').fill('27000');
  await expect(page.getByText('Falta $ 500').first()).toBeVisible();
  await page.getByLabel('Verificado en Débito').fill('8000');
  for (const m of ['QR', 'Mercado Pago', 'Transferencia']) await page.getByLabel(`Verificado en ${m}`).fill('0');
  await page.getByLabel('Observación (opcional)').fill('Faltante de $ 500, posible error de vuelto');
  await page.screenshot({ path: 'test-results/etapa4-arqueo.png', fullPage: true });
  await page.getByRole('button', { name: 'Cerrar jornada', exact: true }).click();
  await page.getByRole('button', { name: 'Sí, cerrar jornada' }).click();
  await expect(page.getByRole('heading', { name: 'Jornada cerrada' })).toBeVisible();

  await page.getByRole('link', { name: 'Volver al panel' }).click();
  await expect(page.getByRole('heading', { name: 'Abrir la jornada' })).toBeVisible();
});
