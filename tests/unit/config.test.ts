import { describe, expect, it } from 'vitest';
import { leerConfig } from '../../src/server/config.js';

const base = {
  AMBIENTE: 'testing',
  DB_HOST: '127.0.0.1',
  DB_NAME: 'u1_testing',
  DB_USER: 'u1_usuario',
  DB_PASSWORD: 'x',
  PUBLIC_BASE_URL: 'https://algo.hostingersite.com/',
};

describe('leerConfig (06 PRO-03)', () => {
  it('lee las variables y aplica los valores por defecto', () => {
    const c = leerConfig(base);
    expect(c.ambiente).toBe('testing');
    expect(c.db.port).toBe(3306);
    expect(c.port).toBe(3000);
    expect(c.publicBaseUrl).toBe('https://algo.hostingersite.com');
    expect(c.diagnosticoToken).toBeUndefined();
  });

  it('rechaza un AMBIENTE desconocido', () => {
    expect(() => leerConfig({ ...base, AMBIENTE: 'pruebas' })).toThrow(/AMBIENTE/);
  });

  it('informa todas las variables que faltan', () => {
    expect(() => leerConfig({ AMBIENTE: 'testing' })).toThrow(/DB_HOST.*DB_NAME/s);
  });

  it('en el hosting no arranca con AMBIENTE=desarrollo (OD-02)', () => {
    expect(() => leerConfig({ ...base, NODE_ENV: 'production', AMBIENTE: 'desarrollo' })).toThrow(/AMBIENTE vale "desarrollo"/);
  });

  it('en el hosting exige PUBLIC_BASE_URL con https (OD-02)', () => {
    expect(() => leerConfig({ ...base, NODE_ENV: 'production', PUBLIC_BASE_URL: 'http://localhost:5173' })).toThrow(/https:\/\//);
  });

  it('las variables que precargó Hostinger desde el ejemplo se rechazan juntas (OD-02)', () => {
    const precargadas = { ...base, NODE_ENV: 'production', AMBIENTE: 'desarrollo', PUBLIC_BASE_URL: 'http://localhost:5173' };
    expect(() => leerConfig(precargadas)).toThrow(/AMBIENTE.*PUBLIC_BASE_URL/s);
  });

  it('con valores correctos arranca en el hosting', () => {
    expect(leerConfig({ ...base, NODE_ENV: 'production' }).ambiente).toBe('testing');
  });

  it('un DIAGNOSTICO_TOKEN vacío equivale a no tenerlo', () => {
    expect(leerConfig({ ...base, DIAGNOSTICO_TOKEN: '   ' }).diagnosticoToken).toBeUndefined();
    expect(leerConfig({ ...base, DIAGNOSTICO_TOKEN: ' abc ' }).diagnosticoToken).toBe('abc');
  });
});
