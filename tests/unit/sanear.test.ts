import { describe, expect, it } from 'vitest';
import { sanearMensaje, sanearTraza } from '../../src/server/diagnostico/sanear.js';

describe('sanearMensaje (el diagnóstico no muestra datos del negocio, DA-19)', () => {
  it.each([
    ["Duplicate entry 'Mesa de Juan' for key 'cuenta_nombre_barra_abierto'", "Duplicate entry '…' for key '…'"],
    ['Importe 1234500 mayor que la base 99999', 'Importe # mayor que la base #'],
    ['No se pudo avisar a juan.perez@correo.com', 'No se pudo avisar a <correo>'],
    ['El cliente dijo "sin hielo"', 'El cliente dijo "…"'],
    ['Unknown column `cuenta`.`total` in field list', 'Unknown column `cuenta`.`total` in field list'],
    ['Mesa 12 ocupada', 'Mesa 12 ocupada'],
  ])('%s', (entrada, esperado) => {
    expect(sanearMensaje(entrada)).toBe(esperado);
  });

  it('corta los mensajes largos', () => {
    const r = sanearMensaje('x'.repeat(800), 500);
    expect(r).toHaveLength(500);
    expect(r.endsWith('…')).toBe(true);
  });
});

describe('sanearTraza', () => {
  it('conserva solo las líneas "at", sin el mensaje', () => {
    const traza = "Error: Duplicate entry 'Juan'\n    at Servicio.cobrar (file:///app/dist/server/cob/service.js:10:5)\n    at next (x.js:1:1)";
    expect(sanearTraza(traza)).toBe('at Servicio.cobrar (file:///app/dist/server/cob/service.js:10:5)\nat next (x.js:1:1)');
  });

  it('devuelve null sin traza', () => {
    expect(sanearTraza(undefined)).toBeNull();
    expect(sanearTraza('Error: sin líneas')).toBeNull();
  });
});
