import { sql, type Kysely } from 'kysely';
import type { Migration } from 'kysely/migration';

/**
 * Migración 0007: growlers y préstamo de envases (P-26, 05 DA-30, §6.2 y
 * §6.3, respuesta del arquitecto sobre growlers §2).
 *
 * Solo agrega, salvo el `CHECK cuenta_mesa_o_nombre`, que admite la venta de
 * mostrador: una cuenta sin mesa ni nombre (DA-29). Se puede repetir si se
 * corta a mitad de camino.
 */
const tablas: string[] = [
  `CREATE TABLE IF NOT EXISTS prestamo_envase (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    item_id BIGINT UNSIGNED NOT NULL,
    cuenta_id BIGINT UNSIGNED NOT NULL,
    jornada_id BIGINT UNSIGNED NOT NULL,
    cliente_nombre VARCHAR(80) NOT NULL,
    cliente_busqueda VARCHAR(80) NOT NULL,
    estado VARCHAR(10) NOT NULL,
    prestado_en DATETIME(3) NOT NULL,
    prestado_por BIGINT UNSIGNED NOT NULL,
    rol_activo VARCHAR(10) NOT NULL,
    devuelto_en DATETIME(3) NULL,
    devuelto_por BIGINT UNSIGNED NULL,
    perdido_en DATETIME(3) NULL,
    perdido_por BIGINT UNSIGNED NULL,
    observacion_perdida VARCHAR(300) NULL,
    anulado_en DATETIME(3) NULL,
    anulado_por BIGINT UNSIGNED NULL,
    motivo_anulacion VARCHAR(300) NULL,
    envase_numero VARCHAR(20) NULL,
    envase_prestado VARCHAR(20) GENERATED ALWAYS AS (IF(estado = 'PRESTADO', envase_numero, NULL)) STORED,
    UNIQUE KEY prestamo_envase_prestado (envase_prestado),
    KEY prestamo_estado_en (estado, prestado_en),
    KEY prestamo_cliente (cliente_busqueda),
    KEY prestamo_item (item_id),
    CONSTRAINT prestamo_estado CHECK (estado IN ('PRESTADO', 'DEVUELTO', 'PERDIDO', 'ANULADO')),
    CONSTRAINT prestamo_item_fk FOREIGN KEY (item_id) REFERENCES item (id),
    CONSTRAINT prestamo_cuenta FOREIGN KEY (cuenta_id) REFERENCES cuenta (id),
    CONSTRAINT prestamo_jornada FOREIGN KEY (jornada_id) REFERENCES jornada (id),
    CONSTRAINT prestamo_prestado_por FOREIGN KEY (prestado_por) REFERENCES usuario (id),
    CONSTRAINT prestamo_devuelto_por FOREIGN KEY (devuelto_por) REFERENCES usuario (id),
    CONSTRAINT prestamo_perdido_por FOREIGN KEY (perdido_por) REFERENCES usuario (id),
    CONSTRAINT prestamo_anulado_por FOREIGN KEY (anulado_por) REFERENCES usuario (id)
  )`,
  `CREATE TABLE IF NOT EXISTS movimiento_envases (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    tipo VARCHAR(5) NOT NULL,
    cantidad INT NOT NULL,
    motivo VARCHAR(300) NOT NULL,
    usuario_id BIGINT UNSIGNED NOT NULL,
    rol_activo VARCHAR(10) NOT NULL,
    en DATETIME(3) NOT NULL,
    anulado TINYINT(1) NOT NULL DEFAULT 0,
    anulado_en DATETIME(3) NULL,
    anulado_por BIGINT UNSIGNED NULL,
    motivo_anulacion VARCHAR(300) NULL,
    CONSTRAINT movimiento_envases_tipo CHECK (tipo IN ('ALTA', 'BAJA')),
    CONSTRAINT movimiento_envases_cantidad CHECK (cantidad > 0),
    CONSTRAINT movimiento_envases_usuario FOREIGN KEY (usuario_id) REFERENCES usuario (id),
    CONSTRAINT movimiento_envases_anulado_por FOREIGN KEY (anulado_por) REFERENCES usuario (id)
  )`,
];

export const migracionGrowlers: Migration = {
  async up(db: Kysely<any>) {
    // RF-CAR-08: que sea solo en cerveza tirada lo valida el servicio.
    await sql`ALTER TABLE presentacion ADD COLUMN IF NOT EXISTS es_growler TINYINT(1) NOT NULL DEFAULT 0`.execute(db);

    // RN-28: la venta de mostrador es una cuenta sin mesa ni nombre.
    await sql`ALTER TABLE cuenta ADD COLUMN IF NOT EXISTS de_mostrador TINYINT(1) NOT NULL DEFAULT 0`.execute(db);
    await sql`ALTER TABLE cuenta DROP CONSTRAINT IF EXISTS cuenta_mesa_o_nombre`.execute(db);
    await sql`ALTER TABLE cuenta ADD CONSTRAINT cuenta_mesa_o_nombre CHECK (mesa_id IS NOT NULL OR nombre_amistoso IS NOT NULL OR de_mostrador = 1)`.execute(db);

    // RF-GRW-02: el envase de un growler, congelado al pedir; vacío si no es growler.
    await sql`ALTER TABLE item ADD COLUMN IF NOT EXISTS envase VARCHAR(10) NULL`.execute(db);
    await sql`ALTER TABLE item DROP CONSTRAINT IF EXISTS item_envase`.execute(db);
    await sql`ALTER TABLE item ADD CONSTRAINT item_envase CHECK (envase IS NULL OR envase IN ('PROPIO', 'PRESTADO'))`.execute(db);

    for (const t of tablas) await sql.raw(t).execute(db);
  },
};
