import { useEffect, useState, type ReactNode } from 'react';
import { ErrorDeApi } from '../api/cliente.js';
import { haceCuanto } from '../formato.js';

/** Reloj que se actualiza solo, para "Actualizado hace N s". */
export function useAhora(cadaMs = 5000): number {
  const [ahora, setAhora] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setAhora(Date.now()), cadaMs);
    return () => clearInterval(t);
  }, [cadaMs]);
  return ahora;
}

/**
 * Hora de la última actualización y botón "Actualizar" grande (RF-COM-06).
 * En las pantallas que se actualizan solas lo dice, discreto (prototipos 2,
 * Mesas), y avisa si la última consulta falló.
 */
export function Actualizacion({
  actualizadoEn,
  automatica,
  intervalo,
  falla,
  cargando,
  onActualizar,
}: {
  actualizadoEn: number;
  automatica: boolean;
  intervalo: number | undefined;
  falla: boolean;
  cargando: boolean;
  onActualizar: () => void;
}) {
  const ahora = useAhora();
  const texto = falla
    ? 'No se pudo actualizar. Revisá la conexión.'
    : `${actualizadoEn ? `Actualizado ${haceCuanto(actualizadoEn, ahora)}` : 'Cargando…'}${automatica ? (intervalo ? ` · se actualiza solo cada ${intervalo} s` : ' · actualización automática apagada') : ''}`;
  return (
    <div className="fila-cab">
      <span className={`vivo${falla ? ' falla' : automatica && !intervalo ? ' apagado' : ''}`} role="status">
        {automatica && <i aria-hidden="true" />}
        {texto}
      </span>
      <button type="button" className="btn-sec" onClick={onActualizar} disabled={cargando} style={{ minHeight: 44 }}>
        ↻ Actualizar
      </button>
    </div>
  );
}

/** RN-01: sin jornada abierta no se abren cuentas ni se cargan pedidos (prototipos 1, Estados). */
export function SinJornada({ onActualizar }: { onActualizar: () => void }) {
  return (
    <div className="card grupo" style={{ alignItems: 'flex-start' }}>
      <h2 className="titulo">Todavía no se abrió la jornada</h2>
      <p style={{ margin: 0, color: 'var(--texto-2)' }}>No se pueden abrir cuentas ni cargar pedidos. Pedile al gerente que la abra y tocá Actualizar.</p>
      <button type="button" className="btn-sec" onClick={onActualizar}>
        ↻ Actualizar
      </button>
    </div>
  );
}

/** Títulos del aviso de datos desactualizados (FA-DESACT, prototipos 1, Estados). */
const TITULOS: Record<string, string> = {
  MESA_OCUPADA: 'La mesa ya está ocupada',
  NOMBRE_REPETIDO: 'Ese nombre ya está en uso',
  CUENTA_CERRADA: 'La cuenta ya se cerró',
  CUENTA_ANULADA: 'La cuenta se anuló',
  ITEM_ANULADO: 'El ítem ya fue anulado',
  ITEM_CAMBIO: 'El ítem cambió',
  ITEM_NO_LISTO: 'Todavía no está listo',
  ITEM_YA_PREPARADO: 'Solo el gerente puede anularlo',
  PRODUCTO_NO_DISPONIBLE: 'Algo se agotó',
  SIN_JORNADA: 'No hay jornada abierta',
  SECTOR_AJENO: 'Es de otro sector',
  SIN_CONEXION: 'Sin conexión',
  CUENTA_CAMBIO: 'La cuenta cambió',
  CUENTA_VACIA: 'No hay nada para cobrar',
  CUENTA_CON_ITEMS: 'La cuenta tiene ítems',
  PAGOS_NO_SUMAN: 'Los pagos no suman el total',
  DESCUENTO_SUPERA_BASE: 'Un descuento supera su base',
  HAY_CUENTAS_ABIERTAS: 'Quedan cuentas abiertas',
  ARQUEO_CAMBIO: 'Lo esperado cambió',
  MOVIMIENTO_ANULADO: 'Ya estaba anulado',
  JORNADA_CAMBIO: 'La jornada cambió',
  ITEM_YA_ENTREGADO: 'Ya la entregaron',
  PAGO_CAMBIO: 'No se registró el pago',
  CREDITO_INSUFICIENTE: 'No alcanza el crédito',
  DESCUENTO_EXISTENTE: 'Ya tiene un descuento',
  DESCUENTO_PAGADO: 'Ya está pagado',
  ITEM_PAGADO: 'Ya está pagado',
  PAGO_SIN_IMPORTE: 'No hay nada para cobrar',
  CUENTA_CON_DINERO: 'La cuenta tiene dinero cobrado',
  HAY_SIN_ENTREGAR: 'Hay ítems sin entregar',
  PAGO_CON_MOVIMIENTOS: 'Este pago ya no se puede anular',
  PAGO_YA_ANULADO: 'El pago ya estaba anulado',
  PAGO_DE_CIERRE: 'Es el cobro del cierre',
  MEDIOS_IGUALES: 'No hay nada que corregir',
  CUENTA_NO_CERRADA: 'La cuenta no está cerrada',
  OTRA_JORNADA: 'Es de otra jornada',
  NOMBRE_EN_USO: 'Ese nombre ya está en uso',
  MISMA_MESA: 'Ya está en esa mesa',
  CLAVE_USADA: 'Ese cierre es de otra cuenta',
  PRESTAMO_CAMBIO: 'Ya lo registró otra persona',
  SOLO_GROWLERS: 'Solo growlers',
  CLIENTE_REQUERIDO: 'Falta el nombre',
  ENVASE_PREGUNTA: 'Falta el envase',
};

/**
 * Aviso cuando el servidor rechaza una operación porque algo cambió (RF-COM-09):
 * qué pasó y qué hicimos (la pantalla ya se actualizó). Las acciones extra
 * van como hijos (por ejemplo, "Ver la cuenta").
 */
export function AvisoConflicto({ error, onCerrar, children }: { error: Error; onCerrar: () => void; children?: ReactNode }) {
  const codigo = error instanceof ErrorDeApi ? error.codigo : 'ERROR';
  const sinConexion = codigo === 'SIN_CONEXION';
  return (
    <div className="dialogo-centro" style={{ zIndex: 55 }}>
      <div className="dialogo" role="alertdialog" aria-modal="true" aria-labelledby="conflicto-t">
        <h2 className="titulo" id="conflicto-t">
          {TITULOS[codigo] ?? 'No se pudo hacer'}
        </h2>
        <p style={{ margin: 0, color: 'var(--texto-2)' }}>
          {error.message}
          {!sinConexion && error instanceof ErrorDeApi && error.estado === 409 ? ' Actualizamos la pantalla para que veas lo último.' : ''}
        </p>
        {children}
        <button type="button" className="btn-gris" onClick={onCerrar}>
          Entendido
        </button>
      </div>
    </div>
  );
}

/** El navegador avisa si se pierde la conexión (RNF-02). */
export function useEnLinea(): boolean {
  const [enLinea, setEnLinea] = useState(typeof navigator === 'undefined' ? true : navigator.onLine);
  useEffect(() => {
    const on = () => setEnLinea(true);
    const off = () => setEnLinea(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);
  return enLinea;
}

/** Aviso permanente sin conexión: no se pueden hacer operaciones (RNF-02, 05 §7.3). */
export function AvisoSinConexion() {
  const enLinea = useEnLinea();
  if (enLinea) return null;
  return (
    <div className="sin-conexion" role="alert">
      Sin conexión. No se pueden hacer operaciones.
    </div>
  );
}
