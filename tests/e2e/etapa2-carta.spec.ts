import { expect, test, type Page } from '@playwright/test';

/**
 * Paso 2 de la prueba del dueño (pedido §4.1): cargar una carta chica, con
 * una cerveza tirada de dos presentaciones, una bebida y dos comidas. Y la
 * parte de la carta QR del paso 9: lo agotado se ve "Agotado por hoy".
 * Sigue al recorrido de la etapa 1 (misma base): el gerente ya eligió su
 * contraseña y existe "sofi", con los roles Mozo y Barman.
 */
async function ingresar(page: Page, usuario: string, contrasena: string) {
  await page.goto('/app/ingresar');
  await page.getByLabel('Usuario').fill(usuario);
  await page.getByLabel('Contraseña', { exact: true }).fill(contrasena);
  await page.getByRole('button', { name: 'Ingresar' }).click();
  await page.waitForURL((u) => !u.pathname.endsWith('/ingresar'));
}

async function nuevaCategoria(page: Page, nombre: string) {
  // En el celular, con categorías cargadas, "+ Categoría" está dentro de
  // "Ordenar y editar…" (prototipos 2, Carta).
  const ordenar = page.getByRole('button', { name: 'Ordenar y editar…' });
  if (await ordenar.isVisible()) await ordenar.click();
  await page.getByRole('button', { name: '+ Categoría' }).click();
  const d = page.getByRole('dialog');
  await d.getByLabel('Nombre').fill(nombre);
  await d.getByRole('button', { name: 'Guardar' }).click();
  await expect(page.getByText('Categoría agregada al final.')).toBeVisible();
  // La página no se desborda de costado en el celular, aunque haya muchas categorías.
  const desborde = await page.evaluate(() => {
    const ancho = document.documentElement.clientWidth;
    const culpables = [...document.querySelectorAll('body *')]
      .filter((e) => e.getBoundingClientRect().right > ancho + 1)
      .slice(0, 6)
      .map((e) => `${e.tagName}.${(e as HTMLElement).className}:${Math.round(e.getBoundingClientRect().width)}`);
    return { exceso: document.documentElement.scrollWidth - ancho, culpables: culpables.join(' | ') };
  });
  expect(desborde.exceso, desborde.culpables).toBeLessThanOrEqual(0);
  const listo = page.getByRole('button', { name: 'Listo', exact: true });
  if (await listo.isVisible()) await listo.click();
}

async function elegirCategoria(page: Page, nombre: string) {
  // En el celular, las categorías están en la fila deslizable.
  await page.getByRole('group', { name: 'Categoría' }).getByRole('button', { name: nombre, exact: true }).click();
}

async function nuevoProducto(page: Page, datos: { nombre: string; sector?: 'Barra' | 'Cocina'; tirada?: boolean; presentaciones: [string, string, string?][] }) {
  await page.getByRole('button', { name: '+ Producto' }).click();
  const panel = page.getByRole('dialog');
  await panel.getByLabel('Nombre', { exact: true }).fill(datos.nombre);
  if (datos.sector) await panel.getByRole('button', { name: datos.sector, exact: true }).click();
  const tirada = panel.getByRole('checkbox', { name: /Es cerveza tirada/ });
  if (datos.tirada !== undefined && (await tirada.isChecked()) !== datos.tirada) await tirada.click({ force: true });
  for (let i = 0; i < datos.presentaciones.length; i++) {
    if (i > 0) await panel.getByRole('button', { name: '+ Agregar presentación' }).click();
    const [nombre, precio, ml] = datos.presentaciones[i]!;
    await panel.getByLabel('Nombre de la presentación').nth(i).fill(nombre);
    await panel.getByLabel('Precio').nth(i).fill(precio);
    if (ml) await panel.getByLabel('Volumen en mililitros').nth(i).fill(ml);
  }
  await panel.getByRole('button', { name: 'Agregar a la carta' }).click();
  await expect(page.getByText(`${datos.nombre} quedó en la carta.`)).toBeVisible();
}

test.describe.configure({ mode: 'serial' });

test('el gerente carga una carta chica (CU-04, paso 2)', async ({ page }) => {
  await ingresar(page, 'gerente', 'gerente-propia-1');
  await page.goto('/app/admin/carta');
  await expect(page.getByRole('heading', { name: 'Empezá por una categoría' })).toBeVisible();

  await nuevaCategoria(page, 'Cervezas tiradas');
  await nuevaCategoria(page, 'Otras bebidas');
  await nuevaCategoria(page, 'Para comer');

  await elegirCategoria(page, 'Cervezas tiradas');
  // Una tirada sin volumen no se puede guardar (CU-04 4a).
  await page.getByRole('button', { name: '+ Producto' }).click();
  const panel = page.getByRole('dialog');
  await panel.getByLabel('Nombre', { exact: true }).fill('IPA');
  await panel.getByRole('button', { name: 'Barra', exact: true }).click();
  await panel.getByRole('checkbox', { name: /Es cerveza tirada/ }).click({ force: true });
  // Una tirada nueva trae precargadas la Pinta y la 1/2 pinta, con sus volúmenes (decisión 32).
  await expect(panel.getByLabel('Nombre de la presentación')).toHaveCount(2);
  await expect(panel.getByLabel('Nombre de la presentación').nth(0)).toHaveValue('Pinta');
  await expect(panel.getByLabel('Volumen en mililitros').nth(0)).toHaveValue('473');
  await expect(panel.getByLabel('Nombre de la presentación').nth(1)).toHaveValue('1/2 pinta');
  await expect(panel.getByLabel('Volumen en mililitros').nth(1)).toHaveValue('237');
  await panel.getByLabel('Precio').nth(0).fill('5200');
  await panel.getByLabel('Precio').nth(1).fill('3400,50');
  await panel.getByLabel('Volumen en mililitros').first().fill('');
  await panel.getByRole('button', { name: 'Agregar a la carta' }).click();
  await expect(panel.getByText('Falta el volumen en ml: es cerveza tirada.')).toBeVisible();
  await panel.getByLabel('Volumen en mililitros').first().fill('473');
  await panel.getByRole('button', { name: 'Agregar a la carta' }).click();
  await expect(page.getByText('IPA quedó en la carta.')).toBeVisible();
  await expect(page.getByText('$ 3.400,50')).toBeVisible();

  await elegirCategoria(page, 'Otras bebidas');
  await nuevoProducto(page, { nombre: 'Gaseosa', sector: 'Barra', tirada: false, presentaciones: [['Unidad', '2500']] });

  await elegirCategoria(page, 'Para comer');
  await nuevoProducto(page, { nombre: 'Hamburguesa clásica', sector: 'Cocina', tirada: false, presentaciones: [['Unidad', '9500']] });
  await nuevoProducto(page, { nombre: 'Empanadas', sector: 'Cocina', tirada: false, presentaciones: [['Unidad', '1800'], ['Docena', '19000']] });
  await page.screenshot({ path: 'test-results/etapa2-carta.png' });
});

test('la carta QR muestra la carta cargada, en orden', async ({ page }) => {
  await page.goto('/carta');
  await expect(page.getByRole('heading', { name: 'Cervezas tiradas' })).toBeVisible();
  await expect(page.getByText('Pinta · 473 ml')).toBeVisible();
  await expect(page.getByText('$ 5.200')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Empanadas' })).toBeVisible();
  await page.screenshot({ path: 'test-results/etapa2-carta-qr.png', fullPage: true });
});

test('el mozo marca la 1/2 pinta y después la IPA como agotadas, con deshacer (CU-05, paso 9, P-19)', async ({ page }) => {
  await ingresar(page, 'sofi', 'sofi-propia-2');
  await page.getByRole('button', { name: /Mozo/ }).click();
  await page.getByRole('link', { name: 'Disponibilidad' }).click();
  await expect(page.getByRole('heading', { name: 'Barra' })).toBeVisible();
  await expect(page.getByText('Hamburguesa clásica')).toHaveCount(0); // solo su sector

  await page.getByRole('switch', { name: 'IPA 1/2 pinta, disponible' }).click();
  await expect(page.getByText('IPA, 1/2 pinta: agotada.')).toBeVisible();
  await page.goto('/carta');
  await expect(page.locator('.linea.agotada', { hasText: '1/2 pinta' })).toContainText('agotada');

  await page.goto('/app/disponibilidad');
  await page.getByRole('switch', { name: 'IPA, disponible' }).click();
  await expect(page.getByText('IPA: agotado. Ya no se puede pedir.')).toBeVisible();
  await page.screenshot({ path: 'test-results/etapa2-disponibilidad.png' });
  await page.getByRole('button', { name: 'Deshacer' }).click();
  await expect(page.getByRole('switch', { name: 'IPA, disponible' })).toHaveAttribute('aria-checked', 'true');

  await page.getByRole('switch', { name: 'IPA, disponible' }).click();
  await expect(page.getByRole('switch', { name: 'IPA, disponible' })).toHaveAttribute('aria-checked', 'false');
  await page.goto('/carta');
  await expect(page.locator('article.agotado', { hasText: 'IPA' }).getByText('Agotado por hoy')).toBeVisible();
  await page.screenshot({ path: 'test-results/etapa2-carta-qr-agotado.png', fullPage: true });
});
