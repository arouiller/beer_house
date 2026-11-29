import { sql, type Kysely } from 'kysely';
import type { Migration } from 'kysely/migration';
import type { Ambiente } from '../../config.js';

/**
 * Migración 0003, paso a la versión 2.0.0 (05 DA-25): pagos por ítem, cuenta
 * Cerrada, bebidas sin comanda de barra y rol Barman desactivado.
 *
 * Es la única que no es compatible con la versión anterior (DA-15). No
 * convierte datos de operación: producción no tiene datos y los de testing se
 * descartan por decisión del dueño (05 §2.1).
 *
 * Cada paso se puede repetir si un arranque se corta a mitad de camino:
 * MariaDB confirma cada cambio de tabla por separado, así que la migración
 * puede volver a correr desde el principio sobre una base a medio cambiar.
 *
 * 1. ANTES de cambiar nada, cuenta las jornadas. Si hay alguna y la base no
 *    es de testing (variable AMBIENTE y marca de la base, DA-22), no hace
 *    nada y la app no arranca: nunca borra datos reales.
 * 2. Borra los datos de operación y su auditoría. Conserva usuarios, roles,
 *    sesiones, carta, salón, medios de pago y configuración.
 * 3. Vuelve a crear vacías las tablas de operación que cambian, con el
 *    diseño de 05 §6.2 y §6.3 (decisión de la respuesta al pedido, §6).
 * 4. Roles (04 §6): quien tenía Barman pasa a Mozo, Barman queda inactivo y
 *    se cierran las sesiones con Barman como rol activo.
 */

export const ENTIDADES_DE_OPERACION = [
  'jornada',
  'cuenta',
  'pedido',
  'item',
  'descuento',
  'pago',
  'pago_medio',
  'pago_item',
  'devolucion',
  'movimiento_caja',
  'arqueo_detalle',
] as const;

/** Tablas de operación que se vuelven a crear, en orden de borrado (hijas primero). */
const RECREADAS = ['pago_item', 'pago_medio', 'devolucion', 'pago', 'descuento', 'item', 'pedido', 'cuenta'] as const;

const tablas: string[] = [
  `CREATE TABLE IF NOT EXISTS cuenta (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    jornada_id BIGINT UNSIGNED NOT NULL,
    tipo VARCHAR(5) NOT NULL,
    mesa_id BIGINT UNSIGNED NULL,
    nombre_amistoso VARCHAR(40) NULL,
    estado VARCHAR(10) NOT NULL,
    version INT NOT NULL DEFAULT 1,
    pidio_cuenta TINYINT(1) NOT NULL DEFAULT 0,
    abierta_en DATETIME(3) NOT NULL,
    abierta_por BIGINT UNSIGNED NOT NULL,
    cerrada_en DATETIME(3) NULL,
    cerrada_por BIGINT UNSIGNED NULL,
    rol_cierre VARCHAR(10) NULL,
    anulada_en DATETIME(3) NULL,
    anulada_por BIGINT UNSIGNED NULL,
    motivo_anulacion VARCHAR(300) NULL,
    mesa_abierta BIGINT UNSIGNED GENERATED ALWAYS AS (IF(estado = 'ABIERTA', mesa_id, NULL)) STORED,
    nombre_barra_abierto VARCHAR(40) GENERATED ALWAYS AS (IF(estado = 'ABIERTA' AND tipo = 'BARRA', LOWER(nombre_amistoso), NULL)) STORED,
    UNIQUE KEY cuenta_mesa_abierta (mesa_abierta),
    UNIQUE KEY cuenta_nombre_barra_abierto (nombre_barra_abierto),
    KEY cuenta_jornada_estado (jornada_id, estado),
    CONSTRAINT cuenta_tipo CHECK (tipo IN ('MESA', 'BARRA')),
    CONSTRAINT cuenta_estado CHECK (estado IN ('ABIERTA', 'CERRADA', 'ANULADA')),
    CONSTRAINT cuenta_jornada FOREIGN KEY (jornada_id) REFERENCES jornada (id),
    CONSTRAINT cuenta_mesa FOREIGN KEY (mesa_id) REFERENCES mesa (id),
    CONSTRAINT cuenta_abierta_por FOREIGN KEY (abierta_por) REFERENCES usuario (id),
    CONSTRAINT cuenta_cerrada_por FOREIGN KEY (cerrada_por) REFERENCES usuario (id),
    CONSTRAINT cuenta_anulada_por FOREIGN KEY (anulada_por) REFERENCES usuario (id)
  )`,
  `CREATE TABLE IF NOT EXISTS pedido (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    cuenta_id BIGINT UNSIGNED NOT NULL,
    usuario_id BIGINT UNSIGNED NOT NULL,
    rol_activo VARCHAR(10) NOT NULL,
    confirmado_en DATETIME(3) NOT NULL,
    clave_idempotencia CHAR(36) NOT NULL,
    ya_entregado TINYINT(1) NOT NULL DEFAULT 0,
    UNIQUE KEY pedido_clave (clave_idempotencia),
    CONSTRAINT pedido_cuenta FOREIGN KEY (cuenta_id) REFERENCES cuenta (id),
    CONSTRAINT pedido_usuario FOREIGN KEY (usuario_id) REFERENCES usuario (id)
  )`,
  `CREATE TABLE IF NOT EXISTS item (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    pedido_id BIGINT UNSIGNED NOT NULL,
    cuenta_id BIGINT UNSIGNED NOT NULL,
    presentacion_id BIGINT UNSIGNED NOT NULL,
    cantidad INT NOT NULL,
    precio_unitario_centavos BIGINT NOT NULL,
    volumen_ml INT NULL,
    nombre_producto VARCHAR(80) NOT NULL,
    nombre_presentacion VARCHAR(60) NOT NULL,
    sector VARCHAR(10) NOT NULL,
    observacion VARCHAR(200) NULL,
    estado VARCHAR(15) NOT NULL,
    pendiente_en DATETIME(3) NOT NULL,
    preparacion_en DATETIME(3) NULL,
    listo_en DATETIME(3) NULL,
    entregado_en DATETIME(3) NULL,
    entregado_por BIGINT UNSIGNED NULL,
    anulado_en DATETIME(3) NULL,
    anulado_por BIGINT UNSIGNED NULL,
    motivo_anulacion VARCHAR(300) NULL,
    destino_anulacion VARCHAR(10) NULL,
    estado_al_anular VARCHAR(15) NULL,
    aviso_anulacion_descartado_en DATETIME(3) NULL,
    item_origen_id BIGINT UNSIGNED NULL,
    item_raiz_id BIGINT UNSIGNED NULL,
    KEY item_cuenta (cuenta_id),
    KEY item_sector_estado (sector, estado),
    CONSTRAINT item_cantidad CHECK (cantidad > 0),
    CONSTRAINT item_sector CHECK (sector IN ('BARRA', 'COCINA')),
    CONSTRAINT item_estado CHECK (estado IN ('PENDIENTE', 'EN_PREPARACION', 'LISTO', 'ENTREGADO', 'ANULADO')),
    CONSTRAINT item_bebida_sin_preparacion CHECK (sector = 'COCINA' OR estado IN ('PENDIENTE', 'ENTREGADO', 'ANULADO')),
    CONSTRAINT item_destino CHECK (destino_anulacion IS NULL OR destino_anulacion IN ('DEVOLUCION', 'CREDITO')),
    CONSTRAINT item_pedido FOREIGN KEY (pedido_id) REFERENCES pedido (id),
    CONSTRAINT item_cuenta FOREIGN KEY (cuenta_id) REFERENCES cuenta (id),
    CONSTRAINT item_presentacion FOREIGN KEY (presentacion_id) REFERENCES presentacion (id),
    CONSTRAINT item_entregado_por FOREIGN KEY (entregado_por) REFERENCES usuario (id),
    CONSTRAINT item_anulado_por FOREIGN KEY (anulado_por) REFERENCES usuario (id),
    CONSTRAINT item_origen FOREIGN KEY (item_origen_id) REFERENCES item (id),
    CONSTRAINT item_raiz FOREIGN KEY (item_raiz_id) REFERENCES item (id)
  )`,
  `CREATE TABLE IF NOT EXISTS descuento (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    cuenta_id BIGINT UNSIGNED NOT NULL,
    item_id BIGINT UNSIGNED NULL,
    tipo VARCHAR(10) NOT NULL,
    valor BIGINT NOT NULL,
    importe_centavos BIGINT NOT NULL,
    a_cuenta TINYINT(1) NOT NULL DEFAULT 0,
    motivo VARCHAR(300) NOT NULL,
    usuario_id BIGINT UNSIGNED NOT NULL,
    rol_activo VARCHAR(10) NOT NULL,
    en DATETIME(3) NOT NULL,
    anulado TINYINT(1) NOT NULL DEFAULT 0,
    anulado_en DATETIME(3) NULL,
    anulado_por BIGINT UNSIGNED NULL,
    motivo_anulacion VARCHAR(300) NULL,
    item_vigente BIGINT UNSIGNED GENERATED ALWAYS AS (IF(anulado = 0, item_id, NULL)) STORED,
    cuenta_vigente BIGINT UNSIGNED GENERATED ALWAYS AS (IF(anulado = 0 AND item_id IS NULL, cuenta_id, NULL)) STORED,
    UNIQUE KEY descuento_item_vigente (item_vigente),
    UNIQUE KEY descuento_cuenta_vigente (cuenta_vigente),
    CONSTRAINT descuento_tipo CHECK (tipo IN ('PORCENTAJE', 'IMPORTE')),
    CONSTRAINT descuento_importe CHECK (importe_centavos >= 0),
    CONSTRAINT descuento_cuenta FOREIGN KEY (cuenta_id) REFERENCES cuenta (id),
    CONSTRAINT descuento_item FOREIGN KEY (item_id) REFERENCES item (id),
    CONSTRAINT descuento_usuario FOREIGN KEY (usuario_id) REFERENCES usuario (id),
    CONSTRAINT descuento_anulado_por FOREIGN KEY (anulado_por) REFERENCES usuario (id)
  )`,
  `CREATE TABLE IF NOT EXISTS pago (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    cuenta_id BIGINT UNSIGNED NOT NULL,
    tipo VARCHAR(10) NOT NULL,
    importe_centavos BIGINT NOT NULL,
    clave_idempotencia CHAR(36) NULL,
    usuario_id BIGINT UNSIGNED NOT NULL,
    rol_activo VARCHAR(10) NOT NULL,
    en DATETIME(3) NOT NULL,
    anulado TINYINT(1) NOT NULL DEFAULT 0,
    anulado_en DATETIME(3) NULL,
    anulado_por BIGINT UNSIGNED NULL,
    motivo_anulacion VARCHAR(300) NULL,
    cierre_vigente BIGINT UNSIGNED GENERATED ALWAYS AS (IF(anulado = 0 AND tipo = 'CIERRE', cuenta_id, NULL)) STORED,
    UNIQUE KEY pago_clave (clave_idempotencia),
    UNIQUE KEY pago_cierre_vigente (cierre_vigente),
    KEY pago_cuenta (cuenta_id),
    CONSTRAINT pago_tipo CHECK (tipo IN ('A_CUENTA', 'CIERRE')),
    CONSTRAINT pago_importe CHECK (importe_centavos > 0 OR (tipo = 'CIERRE' AND importe_centavos = 0)),
    CONSTRAINT pago_cuenta FOREIGN KEY (cuenta_id) REFERENCES cuenta (id),
    CONSTRAINT pago_usuario FOREIGN KEY (usuario_id) REFERENCES usuario (id),
    CONSTRAINT pago_anulado_por FOREIGN KEY (anulado_por) REFERENCES usuario (id)
  )`,
  `CREATE TABLE IF NOT EXISTS pago_medio (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    pago_id BIGINT UNSIGNED NOT NULL,
    tipo VARCHAR(10) NOT NULL,
    medio_pago_id BIGINT UNSIGNED NULL,
    importe_centavos BIGINT NOT NULL,
    recibido_centavos BIGINT NULL,
    anulado TINYINT(1) NOT NULL DEFAULT 0,
    anulado_en DATETIME(3) NULL,
    anulado_por BIGINT UNSIGNED NULL,
    motivo_anulacion VARCHAR(300) NULL,
    medio_vigente BIGINT UNSIGNED GENERATED ALWAYS AS (IF(anulado = 0, IFNULL(medio_pago_id, 0), NULL)) STORED,
    UNIQUE KEY pago_medio_vigente (pago_id, medio_vigente),
    CONSTRAINT pago_medio_tipo CHECK ((tipo = 'MEDIO' AND medio_pago_id IS NOT NULL) OR (tipo = 'CREDITO' AND medio_pago_id IS NULL)),
    CONSTRAINT pago_medio_importe CHECK (importe_centavos > 0),
    CONSTRAINT pago_medio_recibido CHECK (recibido_centavos IS NULL OR recibido_centavos >= importe_centavos),
    CONSTRAINT pago_medio_pago FOREIGN KEY (pago_id) REFERENCES pago (id),
    CONSTRAINT pago_medio_medio FOREIGN KEY (medio_pago_id) REFERENCES medio_pago (id),
    CONSTRAINT pago_medio_anulado_por FOREIGN KEY (anulado_por) REFERENCES usuario (id)
  )`,
  `CREATE TABLE IF NOT EXISTS pago_item (
    pago_id BIGINT UNSIGNED NOT NULL,
    item_id BIGINT UNSIGNED NOT NULL,
    importe_centavos BIGINT NOT NULL,
    anulado TINYINT(1) NOT NULL DEFAULT 0,
    item_vigente BIGINT UNSIGNED GENERATED ALWAYS AS (IF(anulado = 0, item_id, NULL)) STORED,
    PRIMARY KEY (pago_id, item_id),
    UNIQUE KEY pago_item_vigente (item_vigente),
    CONSTRAINT pago_item_importe CHECK (importe_centavos >= 0),
    CONSTRAINT pago_item_pago FOREIGN KEY (pago_id) REFERENCES pago (id),
    CONSTRAINT pago_item_item FOREIGN KEY (item_id) REFERENCES item (id)
  )`,
  `CREATE TABLE IF NOT EXISTS devolucion (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    cuenta_id BIGINT UNSIGNED NOT NULL,
    jornada_id BIGINT UNSIGNED NOT NULL,
    importe_centavos BIGINT NOT NULL,
    origen VARCHAR(20) NOT NULL,
    item_id BIGINT UNSIGNED NULL,
    motivo VARCHAR(300) NOT NULL,
    usuario_id BIGINT UNSIGNED NOT NULL,
    rol_activo VARCHAR(10) NOT NULL,
    en DATETIME(3) NOT NULL,
    anulado TINYINT(1) NOT NULL DEFAULT 0,
    anulado_en DATETIME(3) NULL,
    anulado_por BIGINT UNSIGNED NULL,
    motivo_anulacion VARCHAR(300) NULL,
    KEY devolucion_cuenta (cuenta_id),
    KEY devolucion_jornada (jornada_id),
    CONSTRAINT devolucion_importe CHECK (importe_centavos > 0),
    CONSTRAINT devolucion_origen CHECK (origen IN ('ANULACION_ITEM', 'CREDITO_CIERRE', 'EXCESO_DESCUENTO')),
    CONSTRAINT devolucion_item CHECK ((origen = 'ANULACION_ITEM') = (item_id IS NOT NULL)),
    CONSTRAINT devolucion_cuenta FOREIGN KEY (cuenta_id) REFERENCES cuenta (id),
    CONSTRAINT devolucion_jornada FOREIGN KEY (jornada_id) REFERENCES jornada (id),
    CONSTRAINT devolucion_item_fk FOREIGN KEY (item_id) REFERENCES item (id),
    CONSTRAINT devolucion_usuario FOREIGN KEY (usuario_id) REFERENCES usuario (id),
    CONSTRAINT devolucion_anulado_por FOREIGN KEY (anulado_por) REFERENCES usuario (id)
  )`,
];

export class ErrorMigracionConDatos extends Error {
  override name = 'ErrorMigracionConDatos';
}

async function existeTabla(db: Kysely<any>, tabla: string): Promise<boolean> {
  const r = await sql<{ n: number }>`
    SELECT COUNT(*) AS n FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = ${tabla}
  `.execute(db);
  return Number(r.rows[0]?.n ?? 0) > 0;
}

/** Paso 1: el control que protege los datos reales. No cambia nada. */
export async function controlarDatos(db: Kysely<any>, ambiente: Ambiente): Promise<{ jornadas: number; marca: string | null }> {
  const jornadas = (await existeTabla(db, 'jornada')) ? Number((await sql<{ n: number }>`SELECT COUNT(*) AS n FROM jornada`.execute(db)).rows[0]?.n ?? 0) : 0;
  const marca = (await existeTabla(db, 'ambiente')) ? ((await sql<{ nombre: string }>`SELECT nombre FROM ambiente WHERE id = 1`.execute(db)).rows[0]?.nombre ?? null) : null;
  if (jornadas > 0 && !(ambiente === 'testing' && marca === 'testing')) {
    throw new ErrorMigracionConDatos(
      `La migración 0003 no se aplicó: la base tiene ${jornadas} jornada(s) y no es la de testing ` +
        `(AMBIENTE=${ambiente}, marca de la base=${marca ?? 'sin marca'}). ` +
        `La 0003 borra los datos de operación y solo puede hacerlo en testing (05 DA-25). No se cambió nada.`,
    );
  }
  return { jornadas, marca };
}

export function migracionOperatoria(ambiente: Ambiente): Migration {
  return {
    async up(db: Kysely<any>) {
      // 1. Control, antes de cualquier cambio.
      await controlarDatos(db, ambiente);

      // 2. Datos de operación y su auditoría.
      const entidades = sql.join(ENTIDADES_DE_OPERACION.map((e) => sql`${e}`));
      await sql`DELETE FROM auditoria WHERE entidad IN (${entidades})`.execute(db);
      for (const t of RECREADAS) await sql.raw(`DROP TABLE IF EXISTS ${t}`).execute(db);
      await sql`DELETE FROM arqueo_detalle`.execute(db);
      await sql`DELETE FROM movimiento_caja`.execute(db);
      await sql`DELETE FROM jornada`.execute(db);

      // 3. Tablas de la 2.0.0, vacías.
      for (const t of tablas) await sql.raw(t).execute(db);

      // 4. Roles (P-19, 04 §6).
      await sql`ALTER TABLE rol ADD COLUMN IF NOT EXISTS activo TINYINT(1) NOT NULL DEFAULT 1`.execute(db);
      await sql`INSERT IGNORE INTO usuario_rol (usuario_id, rol) SELECT usuario_id, 'MOZO' FROM usuario_rol WHERE rol = 'BARMAN'`.execute(db);
      await sql`DELETE FROM usuario_rol WHERE rol = 'BARMAN'`.execute(db);
      await sql`UPDATE rol SET activo = 0 WHERE codigo = 'BARMAN'`.execute(db);
      await sql`UPDATE sesion SET cerrada_en = UTC_TIMESTAMP(3), motivo_cierre = 'ROL_DESACTIVADO' WHERE rol_activo = 'BARMAN' AND cerrada_en IS NULL`.execute(db);
    },
  };
}
