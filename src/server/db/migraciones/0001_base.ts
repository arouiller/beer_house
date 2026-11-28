import { sql, type Kysely } from 'kysely';
import type { Migration } from 'kysely/migration';
import type { Ambiente } from '../../config.js';

/**
 * Tablas técnicas del esqueleto: marca de ambiente (DA-22), ejecuciones de cron
 * y errores del servidor (DA-19). La marca se escribe acá, en la primera
 * migración, con el valor de AMBIENTE del sitio que crea la base.
 */
export function migracionBase(ambiente: Ambiente): Migration {
  return {
    async up(db: Kysely<any>) {
      await db.schema
        .createTable('ambiente')
        .addColumn('id', 'integer', (c) => c.primaryKey())
        .addColumn('nombre', 'varchar(20)', (c) => c.notNull())
        .addColumn('creado_en', sql`datetime(3)`, (c) => c.notNull())
        .addColumn('carga_inicial_en', sql`datetime(3)`)
        .addCheckConstraint('ambiente_fila_unica', sql`id = 1`)
        .execute();

      await db
        .insertInto('ambiente')
        .values({ id: 1, nombre: ambiente, creado_en: new Date(), carga_inicial_en: null })
        .execute();

      await db.schema
        .createTable('cron_ejecucion')
        .addColumn('id', sql`bigint unsigned`, (c) => c.primaryKey().autoIncrement())
        .addColumn('tarea', 'varchar(50)', (c) => c.notNull())
        .addColumn('inicio_en', sql`datetime(3)`, (c) => c.notNull())
        .addColumn('fin_en', sql`datetime(3)`)
        .addColumn('resultado', 'varchar(10)', (c) => c.notNull())
        .addColumn('detalle', 'varchar(500)')
        .execute();
      await db.schema.createIndex('cron_ejecucion_tarea_inicio').on('cron_ejecucion').columns(['tarea', 'inicio_en']).execute();

      await db.schema
        .createTable('error_servidor')
        .addColumn('id', sql`bigint unsigned`, (c) => c.primaryKey().autoIncrement())
        .addColumn('en', sql`datetime(3)`, (c) => c.notNull())
        .addColumn('ruta', 'varchar(200)', (c) => c.notNull())
        .addColumn('codigo', 'integer', (c) => c.notNull())
        .addColumn('mensaje', 'varchar(500)', (c) => c.notNull())
        .addColumn('traza', 'text')
        .execute();
      await db.schema.createIndex('error_servidor_en').on('error_servidor').column('en').execute();
    },
  };
}
