import { sql, type Kysely } from 'kysely';
import type { Migration } from 'kysely/migration';

/**
 * Modelo completo de la versión funcional (04, 05 §6). Las fotos (DA-10)
 * quedan para una migración posterior: están fuera del pedido (§3).
 *
 * Convenciones (05 §6.1): importes en centavos (BIGINT), fechas en UTC
 * (DATETIME(3)), nada con historial se borra. Las restricciones de §6.2 usan
 * columnas generadas STORED con índice UNIQUE, que funcionan en MariaDB 11.8.
 */
const tablas: string[] = [
  `CREATE TABLE rol (
    codigo VARCHAR(10) NOT NULL PRIMARY KEY,
    nombre VARCHAR(20) NOT NULL,
    orden INT NOT NULL
  )`,
  `CREATE TABLE usuario (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(80) NOT NULL,
    nombre_usuario VARCHAR(40) NOT NULL,
    contrasena_hash VARCHAR(255) NOT NULL,
    contrasena_temporal TINYINT(1) NOT NULL DEFAULT 1,
    activo TINYINT(1) NOT NULL DEFAULT 1,
    creado_en DATETIME(3) NOT NULL,
    UNIQUE KEY usuario_nombre_usuario (nombre_usuario)
  )`,
  `CREATE TABLE usuario_rol (
    usuario_id BIGINT UNSIGNED NOT NULL,
    rol VARCHAR(10) NOT NULL,
    PRIMARY KEY (usuario_id, rol),
    CONSTRAINT usuario_rol_usuario FOREIGN KEY (usuario_id) REFERENCES usuario (id),
    CONSTRAINT usuario_rol_rol FOREIGN KEY (rol) REFERENCES rol (codigo)
  )`,
  `CREATE TABLE sesion (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    usuario_id BIGINT UNSIGNED NOT NULL,
    token_hash CHAR(64) NOT NULL,
    rol_activo VARCHAR(10) NULL,
    creada_en DATETIME(3) NOT NULL,
    ultimo_uso_en DATETIME(3) NOT NULL,
    cerrada_en DATETIME(3) NULL,
    motivo_cierre VARCHAR(20) NULL,
    ip VARCHAR(45) NULL,
    UNIQUE KEY sesion_token (token_hash),
    KEY sesion_usuario_abierta (usuario_id, cerrada_en),
    CONSTRAINT sesion_usuario FOREIGN KEY (usuario_id) REFERENCES usuario (id),
    CONSTRAINT sesion_rol FOREIGN KEY (rol_activo) REFERENCES rol (codigo)
  )`,
  `CREATE TABLE intento_login (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    nombre_usuario VARCHAR(40) NOT NULL,
    ip VARCHAR(45) NULL,
    en DATETIME(3) NOT NULL,
    exitoso TINYINT(1) NOT NULL,
    KEY intento_usuario (nombre_usuario, en),
    KEY intento_ip (ip, en),
    KEY intento_en (en)
  )`,
  `CREATE TABLE auditoria (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    en DATETIME(3) NOT NULL,
    usuario_id BIGINT UNSIGNED NULL,
    rol_activo VARCHAR(10) NULL,
    operacion VARCHAR(40) NOT NULL,
    entidad VARCHAR(30) NOT NULL,
    entidad_id BIGINT UNSIGNED NULL,
    antes JSON NULL,
    despues JSON NULL,
    motivo VARCHAR(300) NULL,
    KEY auditoria_en (en),
    KEY auditoria_entidad (entidad, entidad_id),
    CONSTRAINT auditoria_usuario FOREIGN KEY (usuario_id) REFERENCES usuario (id)
  )`,
  `CREATE TABLE configuracion (
    id INT NOT NULL PRIMARY KEY,
    inactividad_minutos INT NOT NULL,
    intervalo_actualizacion_segundos INT NOT NULL,
    version INT NOT NULL DEFAULT 1,
    CONSTRAINT configuracion_fila_unica CHECK (id = 1),
    CONSTRAINT configuracion_inactividad CHECK (inactividad_minutos BETWEEN 5 AND 1440),
    CONSTRAINT configuracion_intervalo CHECK (intervalo_actualizacion_segundos = 0 OR intervalo_actualizacion_segundos BETWEEN 15 AND 120)
  )`,
  `CREATE TABLE categoria (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(60) NOT NULL,
    orden INT NOT NULL,
    activa TINYINT(1) NOT NULL DEFAULT 1,
    KEY categoria_orden (orden)
  )`,
  `CREATE TABLE producto (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    categoria_id BIGINT UNSIGNED NOT NULL,
    nombre VARCHAR(80) NOT NULL,
    descripcion VARCHAR(500) NULL,
    sector VARCHAR(10) NOT NULL,
    es_tirada TINYINT(1) NOT NULL DEFAULT 0,
    activo TINYINT(1) NOT NULL DEFAULT 1,
    disponible TINYINT(1) NOT NULL DEFAULT 1,
    foto_id BIGINT UNSIGNED NULL,
    CONSTRAINT producto_sector CHECK (sector IN ('BARRA', 'COCINA')),
    CONSTRAINT producto_categoria FOREIGN KEY (categoria_id) REFERENCES categoria (id)
  )`,
  `CREATE TABLE presentacion (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    producto_id BIGINT UNSIGNED NOT NULL,
    nombre VARCHAR(60) NOT NULL,
    precio_centavos BIGINT NOT NULL,
    volumen_ml INT NULL,
    orden INT NOT NULL,
    activa TINYINT(1) NOT NULL DEFAULT 1,
    disponible TINYINT(1) NOT NULL DEFAULT 1,
    CONSTRAINT presentacion_precio CHECK (precio_centavos >= 0),
    CONSTRAINT presentacion_volumen CHECK (volumen_ml IS NULL OR volumen_ml > 0),
    CONSTRAINT presentacion_producto FOREIGN KEY (producto_id) REFERENCES producto (id)
  )`,
  `CREATE TABLE carta_version (
    id INT NOT NULL PRIMARY KEY,
    version BIGINT NOT NULL,
    CONSTRAINT carta_version_fila_unica CHECK (id = 1)
  )`,
  `CREATE TABLE sector_salon (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(40) NOT NULL,
    orden INT NOT NULL,
    activo TINYINT(1) NOT NULL DEFAULT 1
  )`,
  `CREATE TABLE mesa (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    sector_id BIGINT UNSIGNED NOT NULL,
    nombre VARCHAR(20) NOT NULL,
    orden INT NOT NULL,
    activa TINYINT(1) NOT NULL DEFAULT 1,
    CONSTRAINT mesa_sector FOREIGN KEY (sector_id) REFERENCES sector_salon (id)
  )`,
  `CREATE TABLE medio_pago (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(40) NOT NULL,
    es_efectivo TINYINT(1) NOT NULL DEFAULT 0,
    orden INT NOT NULL,
    activo TINYINT(1) NOT NULL DEFAULT 1
  )`,
  `CREATE TABLE jornada (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    fecha DATE NOT NULL,
    estado VARCHAR(10) NOT NULL,
    efectivo_inicial_centavos BIGINT NOT NULL,
    abierta_en DATETIME(3) NOT NULL,
    abierta_por BIGINT UNSIGNED NOT NULL,
    cerrada_en DATETIME(3) NULL,
    cerrada_por BIGINT UNSIGNED NULL,
    observacion_cierre VARCHAR(500) NULL,
    abierta_flag TINYINT GENERATED ALWAYS AS (IF(estado = 'ABIERTA', 1, NULL)) STORED,
    UNIQUE KEY jornada_una_abierta (abierta_flag),
    KEY jornada_fecha (fecha),
    CONSTRAINT jornada_estado CHECK (estado IN ('ABIERTA', 'CERRADA')),
    CONSTRAINT jornada_efectivo CHECK (efectivo_inicial_centavos >= 0),
    CONSTRAINT jornada_abierta_por FOREIGN KEY (abierta_por) REFERENCES usuario (id),
    CONSTRAINT jornada_cerrada_por FOREIGN KEY (cerrada_por) REFERENCES usuario (id)
  )`,
  `CREATE TABLE cuenta (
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
    cobrada_en DATETIME(3) NULL,
    cobrada_por BIGINT UNSIGNED NULL,
    rol_cobro VARCHAR(10) NULL,
    anulada_en DATETIME(3) NULL,
    anulada_por BIGINT UNSIGNED NULL,
    motivo_anulacion VARCHAR(300) NULL,
    mesa_abierta BIGINT UNSIGNED GENERATED ALWAYS AS (IF(estado = 'ABIERTA', mesa_id, NULL)) STORED,
    nombre_barra_abierto VARCHAR(40) GENERATED ALWAYS AS (IF(estado = 'ABIERTA' AND tipo = 'BARRA', LOWER(nombre_amistoso), NULL)) STORED,
    UNIQUE KEY cuenta_mesa_abierta (mesa_abierta),
    UNIQUE KEY cuenta_nombre_barra_abierto (nombre_barra_abierto),
    KEY cuenta_jornada_estado (jornada_id, estado),
    CONSTRAINT cuenta_tipo CHECK (tipo IN ('MESA', 'BARRA')),
    CONSTRAINT cuenta_estado CHECK (estado IN ('ABIERTA', 'COBRADA', 'ANULADA')),
    CONSTRAINT cuenta_jornada FOREIGN KEY (jornada_id) REFERENCES jornada (id),
    CONSTRAINT cuenta_mesa FOREIGN KEY (mesa_id) REFERENCES mesa (id),
    CONSTRAINT cuenta_abierta_por FOREIGN KEY (abierta_por) REFERENCES usuario (id),
    CONSTRAINT cuenta_cobrada_por FOREIGN KEY (cobrada_por) REFERENCES usuario (id),
    CONSTRAINT cuenta_anulada_por FOREIGN KEY (anulada_por) REFERENCES usuario (id)
  )`,
  `CREATE TABLE pedido (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    cuenta_id BIGINT UNSIGNED NOT NULL,
    usuario_id BIGINT UNSIGNED NOT NULL,
    rol_activo VARCHAR(10) NOT NULL,
    confirmado_en DATETIME(3) NOT NULL,
    clave_idempotencia CHAR(36) NOT NULL,
    UNIQUE KEY pedido_clave (clave_idempotencia),
    CONSTRAINT pedido_cuenta FOREIGN KEY (cuenta_id) REFERENCES cuenta (id),
    CONSTRAINT pedido_usuario FOREIGN KEY (usuario_id) REFERENCES usuario (id)
  )`,
  `CREATE TABLE item (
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
    anulado_en DATETIME(3) NULL,
    anulado_por BIGINT UNSIGNED NULL,
    motivo_anulacion VARCHAR(300) NULL,
    aviso_anulacion_descartado_en DATETIME(3) NULL,
    item_origen_id BIGINT UNSIGNED NULL,
    KEY item_cuenta (cuenta_id),
    KEY item_sector_estado (sector, estado),
    CONSTRAINT item_cantidad CHECK (cantidad > 0),
    CONSTRAINT item_sector CHECK (sector IN ('BARRA', 'COCINA')),
    CONSTRAINT item_estado CHECK (estado IN ('PENDIENTE', 'EN_PREPARACION', 'LISTO', 'ENTREGADO', 'ANULADO')),
    CONSTRAINT item_pedido FOREIGN KEY (pedido_id) REFERENCES pedido (id),
    CONSTRAINT item_cuenta FOREIGN KEY (cuenta_id) REFERENCES cuenta (id),
    CONSTRAINT item_presentacion FOREIGN KEY (presentacion_id) REFERENCES presentacion (id),
    CONSTRAINT item_anulado_por FOREIGN KEY (anulado_por) REFERENCES usuario (id),
    CONSTRAINT item_origen FOREIGN KEY (item_origen_id) REFERENCES item (id)
  )`,
  `CREATE TABLE descuento (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    cuenta_id BIGINT UNSIGNED NOT NULL,
    item_id BIGINT UNSIGNED NULL,
    tipo VARCHAR(10) NOT NULL,
    valor BIGINT NOT NULL,
    importe_centavos BIGINT NOT NULL,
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
  `CREATE TABLE pago (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    cuenta_id BIGINT UNSIGNED NOT NULL,
    medio_pago_id BIGINT UNSIGNED NOT NULL,
    importe_centavos BIGINT NOT NULL,
    recibido_centavos BIGINT NULL,
    usuario_id BIGINT UNSIGNED NOT NULL,
    rol_activo VARCHAR(10) NOT NULL,
    en DATETIME(3) NOT NULL,
    anulado TINYINT(1) NOT NULL DEFAULT 0,
    anulado_en DATETIME(3) NULL,
    anulado_por BIGINT UNSIGNED NULL,
    motivo_anulacion VARCHAR(300) NULL,
    KEY pago_cuenta (cuenta_id),
    CONSTRAINT pago_importe CHECK (importe_centavos > 0),
    CONSTRAINT pago_cuenta FOREIGN KEY (cuenta_id) REFERENCES cuenta (id),
    CONSTRAINT pago_medio FOREIGN KEY (medio_pago_id) REFERENCES medio_pago (id),
    CONSTRAINT pago_usuario FOREIGN KEY (usuario_id) REFERENCES usuario (id),
    CONSTRAINT pago_anulado_por FOREIGN KEY (anulado_por) REFERENCES usuario (id)
  )`,
  `CREATE TABLE movimiento_caja (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    jornada_id BIGINT UNSIGNED NOT NULL,
    tipo VARCHAR(10) NOT NULL,
    importe_centavos BIGINT NOT NULL,
    motivo VARCHAR(300) NOT NULL,
    usuario_id BIGINT UNSIGNED NOT NULL,
    rol_activo VARCHAR(10) NOT NULL,
    en DATETIME(3) NOT NULL,
    anulado TINYINT(1) NOT NULL DEFAULT 0,
    anulado_en DATETIME(3) NULL,
    anulado_por BIGINT UNSIGNED NULL,
    motivo_anulacion VARCHAR(300) NULL,
    KEY movimiento_jornada (jornada_id),
    CONSTRAINT movimiento_tipo CHECK (tipo IN ('RETIRO', 'GASTO')),
    CONSTRAINT movimiento_importe CHECK (importe_centavos > 0),
    CONSTRAINT movimiento_jornada FOREIGN KEY (jornada_id) REFERENCES jornada (id),
    CONSTRAINT movimiento_usuario FOREIGN KEY (usuario_id) REFERENCES usuario (id),
    CONSTRAINT movimiento_anulado_por FOREIGN KEY (anulado_por) REFERENCES usuario (id)
  )`,
  `CREATE TABLE arqueo_detalle (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    jornada_id BIGINT UNSIGNED NOT NULL,
    medio_pago_id BIGINT UNSIGNED NOT NULL,
    esperado_centavos BIGINT NOT NULL,
    contado_centavos BIGINT NOT NULL,
    diferencia_centavos BIGINT NOT NULL,
    UNIQUE KEY arqueo_jornada_medio (jornada_id, medio_pago_id),
    CONSTRAINT arqueo_jornada FOREIGN KEY (jornada_id) REFERENCES jornada (id),
    CONSTRAINT arqueo_medio FOREIGN KEY (medio_pago_id) REFERENCES medio_pago (id)
  )`,
];

export const migracionModelo: Migration = {
  async up(db: Kysely<any>) {
    for (const t of tablas) await sql.raw(t).execute(db);
    // Catálogo fijo de roles (05 §6.3) y filas únicas.
    await sql`INSERT INTO rol (codigo, nombre, orden) VALUES
      ('GERENTE', 'Gerente', 1), ('MOZO', 'Mozo', 2), ('BARMAN', 'Barman', 3), ('COCINERO', 'Cocinero', 4)`.execute(db);
    await sql`INSERT INTO carta_version (id, version) VALUES (1, 1)`.execute(db);
  },
};
