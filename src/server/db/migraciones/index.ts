import type { Migration, MigrationProvider } from 'kysely/migration';
import type { Ambiente } from '../../config.js';
import { migracionBase } from './0001_base.js';
import { migracionModelo } from './0002_modelo.js';
import { migracionOperatoria } from './0003_operatoria.js';
import { migracionPin } from './0004_pin.js';
import { migracionClaveCierre } from './0005_clave_cierre.js';
import { migracionMesasConNombre } from './0006_mesas_con_nombre.js';
import { migracionGrowlers } from './0007_growlers.js';

/**
 * Las migraciones se registran acá, en el código, y no se leen de una carpeta
 * en tiempo de ejecución: el build queda autocontenido (QA-19).
 *
 * Regla de DA-15: cada migración solo agrega, sin romper la versión anterior.
 * Única excepción: la 0003 de la 2.0.0 (DA-25).
 * Nunca se modifica una migración ya publicada: se agrega otra.
 */
export class ProveedorMigraciones implements MigrationProvider {
  constructor(private readonly ambiente: Ambiente) {}

  async getMigrations(): Promise<Record<string, Migration>> {
    return {
      '0001_base': migracionBase(this.ambiente),
      '0002_modelo': migracionModelo,
      '0003_operatoria': migracionOperatoria(this.ambiente),
      '0004_pin': migracionPin,
      '0005_clave_cierre': migracionClaveCierre,
      '0006_mesas_con_nombre': migracionMesasConNombre,
      '0007_growlers': migracionGrowlers,
    };
  }
}
