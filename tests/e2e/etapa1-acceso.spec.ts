import { expect, test, type Page } from '@playwright/test';

/**
 * Pasos 1 y 11 de la prueba del dueño (pedido de versión funcional §4.1):
 * el gerente entra y elige su contraseña, crea usuarios, cada uno entra y
 * elige la suya, y el gerente cambia de rol sin cerrar sesión.
 */
const CONTRASENA_GERENTE_DESARROLLO = 'gerente-desarrollo';

async function ingresar(page: Page, usuario: string, contrasena: string) {
  await page.goto('/app/ingresar');
  await page.getByLabel('Usuario').fill(usuario);
  await page.getByLabel('PIN', { exact: true }).fill(contrasena);
  await page.getByRole('button', { name: 'Ingresar' }).click();
}

async function elegirContrasena(page: Page, nueva: string) {
  await page.getByLabel('PIN nuevo').fill(nueva);
  await page.getByLabel('Repetilo').fill(nueva);
  await page.getByRole('button', { name: 'Guardar y entrar' }).click();
}

async function abrirMenu(page: Page) {
  await page.getByRole('button', { name: /·/ }).click();
}

test.describe.configure({ mode: 'serial' });

test('el gerente entra con la contraseña temporal y elige la suya (CU-01 2b)', async ({ page }) => {
  await ingresar(page, 'gerente', 'equivocada');
  await expect(page.getByRole('alert')).toHaveText('El usuario o el PIN no son correctos.');

  await ingresar(page, 'Gerente', CONTRASENA_GERENTE_DESARROLLO);
  await expect(page.getByRole('heading', { name: /Elegí tu PIN/ })).toBeVisible();

  // Solo números, al menos 4 (pedido del dueño 5): la regla queda sin marcar y avisa.
  await page.getByLabel('PIN nuevo').fill('12a4');
  await page.getByLabel('Repetilo').fill('12a4');
  await page.getByRole('button', { name: 'Guardar y entrar' }).click();
  await expect(page.getByRole('alert')).toHaveText('Solo números.');
  await page.getByLabel('PIN nuevo').fill('123');
  await page.getByLabel('Repetilo').fill('123');
  await page.getByRole('button', { name: 'Guardar y entrar' }).click();
  await expect(page.getByRole('alert')).toContainText('al menos 4 números');

  await elegirContrasena(page, '4826');
  await expect(page).toHaveURL(/\/app\/jornada$/);
  await expect(page.getByText('TESTING')).toHaveCount(0); // desarrollo: la franja dice DESARROLLO
  await expect(page.getByText('DESARROLLO')).toBeVisible();
  await page.screenshot({ path: 'test-results/etapa1-jornada.png' });
});

test('el gerente crea un usuario con dos roles y ve la contraseña temporal una sola vez (CU-03)', async ({ page }) => {
  await ingresar(page, 'gerente', '4826');
  await page.getByRole('link', { name: 'Administración' }).click();
  await expect(page).toHaveURL(/\/app\/admin\/usuarios$/);
  await expect(page.getByText('usuario: gerente')).toBeVisible();

  await page.getByRole('button', { name: '+ Nuevo usuario' }).click();
  const panel = page.getByRole('dialog');
  await panel.getByRole('button', { name: 'Crear usuario' }).click();
  await expect(panel.getByText('Falta el nombre.')).toBeVisible();
  await expect(panel.getByText('Elegí al menos un rol.')).toBeVisible();

  await panel.getByLabel('Nombre', { exact: true }).fill('Sofía Godoy');
  await panel.getByLabel('Nombre de usuario').fill('Sofi');
  await panel.getByText('Mozo', { exact: true }).click();
  // Desde la 2.0.0 el rol Barman no se asigna (P-19).
  await expect(panel.getByText('Barman', { exact: true })).toHaveCount(0);
  await panel.getByText('Cocinero', { exact: true }).click();
  await panel.getByLabel('PIN temporal').fill('7342');
  await panel.getByRole('button', { name: 'Crear usuario' }).click();

  const entrega = page.getByRole('alertdialog');
  await expect(entrega.getByText('Pasale estos datos a Sofía')).toBeVisible();
  await expect(entrega.getByText('sofi', { exact: true })).toBeVisible();
  await expect(entrega.getByText('7342')).toBeVisible();
  await page.screenshot({ path: 'test-results/etapa1-entrega.png' });
  await entrega.getByRole('button', { name: 'Listo, ya se la di' }).click();

  await expect(page.getByText('Todavía no eligió su PIN')).toBeVisible();
  await page.screenshot({ path: 'test-results/etapa1-usuarios.png' });

  // El único gerente: no se le puede quitar el rol ni desactivar.
  await page.getByRole('button', { name: /Gerente de desarrollo/ }).click();
  await expect(page.getByText('Es el único gerente activo')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Desactivar usuario…' })).toBeDisabled();
});

test('el nuevo usuario elige su contraseña, elige rol y cambia de rol sin salir (CU-01, CU-02)', async ({ page }) => {
  await ingresar(page, 'sofi', '7342');
  await elegirContrasena(page, '7342'); // igual a la temporal: el servidor la rechaza
  await expect(page.getByRole('alert')).toHaveText('Tiene que ser distinto del PIN temporal que te dieron.');
  await elegirContrasena(page, '7315');

  await expect(page.getByRole('heading', { name: 'Hola, Sofía' })).toBeVisible();
  await page.screenshot({ path: 'test-results/etapa1-rol.png' });
  await expect(page.getByRole('button', { name: /Barman/ })).toHaveCount(0);
  await page.getByRole('button', { name: /Cocinero/ }).click();
  await expect(page).toHaveURL(/\/app\/comandas\/cocina$/);

  await abrirMenu(page);
  await expect(page.getByRole('dialog').getByText('Trabajando como')).toBeVisible();
  await page.screenshot({ path: 'test-results/etapa1-menu.png' });
  await page.getByRole('button', { name: /Mozo/ }).click();
  await expect(page).toHaveURL(/\/app\/mesas$/);
  await expect(page.getByText('Ahora trabajás como Mozo.')).toBeVisible();

  // Sin el rol Gerente, Administración no está y la ruta lleva a su inicio.
  await page.goto('/app/admin/usuarios');
  await expect(page).toHaveURL(/\/app\/mesas$/);
});

test('cambiar la contraseña propia y cerrar sesión (RF-ACC-07, RN-19)', async ({ page }) => {
  await ingresar(page, 'sofi', '7315');
  await page.getByRole('button', { name: /Mozo/ }).click();
  await abrirMenu(page);
  await page.getByRole('button', { name: 'Cambiar mi PIN' }).click();
  await page.getByLabel('PIN actual').fill('7315');
  await page.getByLabel('PIN nuevo').fill('7316');
  await page.getByLabel('Repetilo').fill('7316');
  await page.getByRole('button', { name: 'Guardar', exact: true }).click();
  await expect(page.getByText('PIN cambiado.')).toBeVisible();

  await abrirMenu(page);
  await page.getByRole('button', { name: /Cerrar sesión/ }).click();
  await expect(page.getByRole('heading', { name: 'Sesión cerrada' })).toBeVisible();
  await expect(page.getByText('Sofía salió.')).toBeVisible();

  await ingresar(page, 'sofi', '7316');
  await expect(page.getByRole('heading', { name: 'Hola, Sofía' })).toBeVisible();
});
