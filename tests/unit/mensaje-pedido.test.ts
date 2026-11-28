import { describe, expect, test } from 'vitest';
import { mensajeEnviado } from '../../src/web/borrador.js';

describe('mensaje al confirmar un pedido', () => {
  test('solo de barra', () => expect(mensajeEnviado(['BARRA', 'BARRA'])).toBe('Pedido enviado a barra.'));
  test('solo de cocina', () => expect(mensajeEnviado(['COCINA'])).toBe('Pedido enviado a cocina.'));
  test('de los dos sectores', () => expect(mensajeEnviado(['BARRA', 'COCINA'])).toBe('Pedido enviado a barra y cocina.'));
  test('un borrador guardado antes del cambio, sin sector, nombra a los dos', () => expect(mensajeEnviado([undefined])).toBe('Pedido enviado a barra y cocina.'));
});
