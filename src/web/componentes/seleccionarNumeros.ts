/**
 * Pedido de valores en 0 (exchanges/pedido_cero_por_defecto_beer_house.md
 * §4): al tocar un campo numérico se selecciona todo, así escribir reemplaza
 * el 0 o el importe cargado en lugar de dejar "0500". Vale para todo campo de
 * importe o porcentaje (`inputmode="decimal"`) y para los que llevan
 * `data-numero`. El PIN no entra: usa `inputmode="numeric"` sin la marca.
 *
 * Mientras no se escribió nada desde que el campo tomó el foco, cada toque
 * vuelve a seleccionar todo: así funciona también en un campo con foco
 * automático y en los celulares que mueven el cursor al soltar el dedo. Una
 * vez que se escribió, tocar ubica el cursor como siempre.
 */
const SELECTOR = 'input[inputmode="decimal"], input[data-numero]';

export function seleccionarNumerosAlTocar(doc: Document = document): () => void {
  const sinEditar = new WeakSet<HTMLInputElement>();
  const campo = (e: Event) => (e.target instanceof HTMLInputElement && e.target.matches(SELECTOR) ? e.target : null);
  const alEnfocar = (e: Event) => {
    const el = campo(e);
    if (!el) return;
    sinEditar.add(el);
    el.select();
  };
  const alTocar = (e: Event) => {
    const el = campo(e);
    if (el && sinEditar.has(el)) el.select();
  };
  const alEscribir = (e: Event) => {
    const el = campo(e);
    if (el) sinEditar.delete(el);
  };
  doc.addEventListener('focusin', alEnfocar);
  doc.addEventListener('click', alTocar);
  doc.addEventListener('input', alEscribir);
  return () => {
    doc.removeEventListener('focusin', alEnfocar);
    doc.removeEventListener('click', alTocar);
    doc.removeEventListener('input', alEscribir);
  };
}
