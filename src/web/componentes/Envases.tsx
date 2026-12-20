/** "1 prestado · 1 del cliente" (decisión 56). */
export function resumenEnvases(n: number, k: number): string {
  if (k === 0) return n === 1 ? 'Envase del cliente' : 'Todos los envases son del cliente';
  if (k === n) return n === 1 ? 'Envase prestado por el local' : 'Todos prestados por el local';
  return `${k} ${k === 1 ? 'prestado' : 'prestados'} · ${n - k} del cliente`;
}

/**
 * Envases de los growlers (decisión 56), igual en el mostrador y al confirmar
 * un pedido: por cada línea, cuántos presta el local, y un solo nombre.
 */
export function BloqueEnvases({
  lineas,
  prestados,
  onPrestados,
  cliente,
  onCliente,
  errorCliente,
  placeholder,
  nota,
}: {
  lineas: { id: number; nombre: string; cantidad: number }[];
  prestados: Record<number, number>;
  onPrestados: (id: number, k: number) => void;
  cliente: string;
  onCliente: (v: string) => void;
  errorCliente: string;
  placeholder: string;
  nota?: string;
}) {
  const total = lineas.reduce((s, l) => s + Math.min(prestados[l.id] ?? 0, l.cantidad), 0);
  return (
    <>
      {lineas.map((l) => {
        const k = Math.min(prestados[l.id] ?? 0, l.cantidad);
        return (
          <div key={l.id} className="envase-g">
            <div className="fila-e">
              <span className="crece" style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <span style={{ fontWeight: 700 }}>
                  {l.cantidad} × {l.nombre}
                </span>
                <span className="suave chico">{resumenEnvases(l.cantidad, k)}</span>
              </span>
              <span className="paso" role="group" aria-label={`Envases prestados de ${l.nombre}`}>
                <button type="button" aria-label="Un prestado menos" disabled={k === 0} onClick={() => onPrestados(l.id, k - 1)}>
                  −
                </button>
                <b aria-live="polite">{k}</b>
                <button type="button" aria-label="Un prestado más" disabled={k >= l.cantidad} onClick={() => onPrestados(l.id, k + 1)}>
                  +
                </button>
              </span>
            </div>
            <span className="suave chico">
              Prestados por el local, de {l.cantidad}
              {nota ?? ''}
            </span>
          </div>
        );
      })}
      {total > 0 && (
        <label className="campo">
          Nombre y apellido de quien se lleva {total === 1 ? 'el envase' : `los ${total} envases`}
          <input
            className={`input${errorCliente ? ' error' : ''}`}
            type="text"
            value={cliente}
            maxLength={80}
            onChange={(e) => onCliente(e.target.value)}
            placeholder={placeholder}
            autoComplete="off"
            autoCapitalize="words"
          />
          {errorCliente && <span className="error-msj">{errorCliente}</span>}
          <span className="ayuda">Con este nombre se lo busca cuando lo devuelva, aunque lo traiga otra persona.</span>
        </label>
      )}
    </>
  );
}
