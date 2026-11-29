import { randomUUID } from 'node:crypto';
import { expect } from 'vitest';
import type { DetalleCuenta, ListadoSalon, MedioEnviado, MedioPago } from '../../src/shared/api.js';
import { type AppPrueba, Navegador } from './app.js';

/** Ayudas para las pruebas de la operación 2.0.0: usuarios, carta, cuentas, pagos y cierres. */
export const pesos = (p: number) => Math.round(p * 100);

export class Escenario {
  pres: Record<string, number> = {};
  medios: MedioPago[] = [];
  constructor(
    readonly app: AppPrueba,
    readonly gerente: Navegador,
  ) {}

  async usuario(nombre: string, roles: string[]): Promise<Navegador> {
    await this.gerente.post('/api/usuarios', { nombre, nombreUsuario: nombre, roles, contrasenaTemporal: 'temporal-123' });
    const n = new Navegador(this.app.url);
    await n.ingresar(nombre, 'temporal-123');
    await n.post('/api/sesion/contrasena', { nueva: `${nombre}-propia` });
    return n;
  }

  /** Un producto con una sola presentación ("Unidad") o con varias. */
  async producto(categoriaId: number, nombre: string, sector: 'BARRA' | 'COCINA', presentaciones: [string, number][]) {
    const r = await this.gerente.post('/api/carta/productos', {
      categoriaId,
      nombre,
      descripcion: null,
      sector,
      esTirada: false,
      activo: true,
      presentaciones: presentaciones.map(([n, p]) => ({ nombre: n, precioCentavos: pesos(p), volumenMl: null, activa: true })),
    });
    expect(r.status, JSON.stringify(r.json)).toBe(201);
    const carta = (await this.gerente.get('/api/carta')).json;
    for (const x of carta.productos.find((p: { id: number }) => p.id === r.json.id).presentaciones) {
      this.pres[presentaciones.length > 1 ? `${x.nombre} ${nombre}` : nombre] = x.id;
    }
  }

  async cargarMedios(n: Navegador) {
    this.medios = (await n.get('/api/medios-pago')).json;
  }

  medio(nombre: string): number {
    return this.medios.find((m) => m.nombre === nombre)!.id;
  }

  /** Medio de caja, para armar los pagos. */
  m(nombre: string, importe: number, recibido: number | null = null): MedioEnviado {
    return { tipo: 'MEDIO', medioPagoId: this.medio(nombre), importeCentavos: pesos(importe), recibidoCentavos: recibido === null ? null : pesos(recibido) };
  }

  credito(importe: number): MedioEnviado {
    return { tipo: 'CREDITO', medioPagoId: null, importeCentavos: pesos(importe), recibidoCentavos: null };
  }

  async salon(n: Navegador): Promise<ListadoSalon> {
    return (await n.get('/api/salon')).json;
  }

  async idMesa(n: Navegador, nombre: string): Promise<number> {
    return (await this.salon(n)).sectores.flatMap((s) => s.mesas).find((m) => m.nombre === nombre)!.id;
  }

  async abrirMesa(n: Navegador, nombre: string): Promise<number> {
    const r = await n.post('/api/cuentas', { tipo: 'MESA', mesaId: await this.idMesa(n, nombre) });
    expect(r.status, JSON.stringify(r.json)).toBe(201);
    return r.json.id;
  }

  pedir(n: Navegador, cuentaId: number, items: [string, number, string?][], yaEntregado = true, clave = randomUUID()) {
    return n.post(`/api/cuentas/${cuentaId}/pedidos`, {
      clave,
      yaEntregado,
      items: items.map(([p, cantidad, observacion]) => ({ presentacionId: this.pres[p], cantidad, observacion: observacion ?? null })),
    });
  }

  async cuenta(n: Navegador, id: number): Promise<DetalleCuenta> {
    return (await n.get(`/api/cuentas/${id}`)).json;
  }

  /** El ítem vigente sin pagar de ese nombre (el primero). */
  async item(n: Navegador, cuentaId: number, nombre: string, opciones: { pagado?: boolean } = {}) {
    const d = await this.cuenta(n, cuentaId);
    const it = d.items.find((i) => i.nombre === nombre && (opciones.pagado === undefined || !!i.pago === opciones.pagado));
    if (!it) throw new Error(`No está ${nombre} en la cuenta ${cuentaId}: ${d.items.map((i) => i.nombre).join(', ')}`);
    return it;
  }

  /** Paga ítems (por nombre, con cantidad opcional) con lo que la cuenta muestra en ese momento. */
  async pagar(n: Navegador, cuentaId: number, items: [string, number?][], medios: MedioEnviado[], clave = randomUUID()) {
    const d = await this.cuenta(n, cuentaId);
    const elegidos = items.map(([nombre, cantidad]) => {
      const it = d.items.find((i) => i.nombre === nombre && !i.pago);
      if (!it) throw new Error(`No hay ${nombre} sin pagar en la cuenta ${cuentaId}`);
      return { itemId: it.id, cantidad: cantidad ?? it.cantidad, aPagarVistoCentavos: it.aPagarCentavos };
    });
    return n.post(`/api/cuentas/${cuentaId}/pagos`, { clave, items: elegidos, medios });
  }

  async cerrar(
    n: Navegador,
    cuentaId: number,
    datos: { medios?: MedioEnviado[]; descuento?: { tipo: 'PORCENTAJE' | 'IMPORTE'; valor: number; motivo: string } | null; confirma?: boolean; version?: number } = {},
  ) {
    const d = await this.cuenta(n, cuentaId);
    return n.post(`/api/cuentas/${cuentaId}/cierre`, {
      clave: randomUUID(),
      version: datos.version ?? d.cuenta.version,
      confirmaSinEntregar: datos.confirma ?? true,
      descuentoCuenta: datos.descuento ?? null,
      medios: datos.medios ?? [],
    });
  }
}
