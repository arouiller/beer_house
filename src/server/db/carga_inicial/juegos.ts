/**
 * Juegos de datos de la carga inicial (04 §5). Lo común a todos los
 * ambientes, y el gerente de cada uno.
 */
export type JuegoDatos = {
  gerente: { nombre: string; nombreUsuario: string; contrasenaHash: string };
  mediosPago: { nombre: string; esEfectivo: boolean }[];
  sectores: { nombre: string; mesas: string[] }[];
  configuracion: { inactividadMinutos: number; intervaloSegundos: number };
};

const mesas = (desde: number, hasta: number) => Array.from({ length: hasta - desde + 1 }, (_, i) => String(desde + i));

/** 04 §5: medios de pago, sectores, 12 mesas (1 a 6 en Interior, 7 a 12 en Exterior) y configuración. */
export const DATOS_COMUNES: Omit<JuegoDatos, 'gerente'> = {
  mediosPago: [
    { nombre: 'Efectivo', esEfectivo: true },
    { nombre: 'Débito', esEfectivo: false },
    { nombre: 'QR', esEfectivo: false },
    { nombre: 'Mercado Pago', esEfectivo: false },
    { nombre: 'Transferencia', esEfectivo: false },
  ],
  sectores: [
    { nombre: 'Interior', mesas: mesas(1, 6) },
    { nombre: 'Exterior', mesas: mesas(7, 12) },
  ],
  configuracion: { inactividadMinutos: 360, intervaloSegundos: 30 },
};

/**
 * Gerente del sitio de testing (DV-03). La contraseña la generó el técnico y
 * se la pasó al dueño por mensaje directo: acá queda solo el hash (05 DA-18).
 * Es temporal: se cambia en el primer ingreso (RF-ACC-09).
 */
export const GERENTE_TESTING: JuegoDatos['gerente'] = {
  nombre: 'Gerente de testing',
  nombreUsuario: 'gerente',
  contrasenaHash: 'scrypt$16384$8$1$pTRO0GaLd3kvoH06gstGXA==$mMeySdXmP14Vfr3uYA9qlTyM+vlHTxWzbb7YH//Gn/o=',
};
