/**
 * Importes en centavos enteros (05 DA-11). Nunca se calcula con decimales de
 * punto flotante: el formato `$ 1.234,50` se aplica solo al mostrar (RNF-13).
 */

export type Centavos = number;

function esCentavosValidos(c: number): boolean {
  return Number.isSafeInteger(c);
}

/**
 * `$ 1.234` si no tiene centavos, `$ 1.234,50` si los tiene (QA-08, prototipo
 * de cobro: "con centavos solo cuando los tienen"). Los negativos llevan el
 * signo adelante: `−$ 500`.
 */
export function formatearImporte(centavos: Centavos, opciones: { siempreCentavos?: boolean } = {}): string {
  if (!esCentavosValidos(centavos)) throw new Error(`Importe inválido: ${centavos}`);
  const negativo = centavos < 0;
  const abs = Math.abs(centavos);
  const pesos = Math.trunc(abs / 100);
  const resto = abs % 100;
  const miles = String(pesos).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const conCentavos = resto !== 0 || opciones.siempreCentavos === true;
  const texto = `$ ${miles}${conCentavos ? `,${String(resto).padStart(2, '0')}` : ''}`;
  return negativo ? `−${texto}` : texto;
}

/**
 * Lee un precio escrito en pesos, como lo carga el gerente (RF-CAR-03, QA-08):
 * `4500`, `4.500`, `4500,50` o `4.500,5`. Devuelve centavos, o `null` si no es
 * un importe válido. No acepta negativos ni más de dos decimales.
 */
export function leerImporte(texto: string): Centavos | null {
  const t = texto.trim().replace(/^\$\s*/, '');
  if (!/^\d{1,3}(\.\d{3})*(,\d{1,2})?$|^\d+(,\d{1,2})?$/.test(t)) return null;
  const [entero, decimales = ''] = t.replace(/\./g, '').split(',');
  const pesos = Number(entero);
  const centavos = pesos * 100 + Number(decimales.padEnd(2, '0') || '0');
  return esCentavosValidos(centavos) ? centavos : null;
}

/** Para mostrar un importe en un campo editable: `4500` o `4500,50`. */
export function importeParaEditar(centavos: Centavos): string {
  const pesos = Math.trunc(centavos / 100);
  const resto = centavos % 100;
  return resto === 0 ? String(pesos) : `${pesos},${String(resto).padStart(2, '0')}`;
}

/** Porcentajes en centésimos de punto (05 §6.3): 1250 = 12,5 %. */
export type CentesimosDePunto = number;

export function formatearPorcentaje(valor: CentesimosDePunto): string {
  const entero = Math.trunc(valor / 100);
  const resto = valor % 100;
  if (resto === 0) return `${entero} %`;
  return `${entero},${String(resto).padStart(2, '0').replace(/0$/, '')} %`;
}

/** Lee `10`, `12,5` o `12,25` (por ciento). Devuelve centésimos de punto o `null`. */
export function leerPorcentaje(texto: string): CentesimosDePunto | null {
  const t = texto.trim().replace(/\s*%$/, '');
  if (!/^\d{1,3}(,\d{1,2})?$/.test(t)) return null;
  const [entero, decimales = ''] = t.split(',');
  const valor = Number(entero) * 100 + Number(decimales.padEnd(2, '0') || '0');
  return valor <= 10000 ? valor : null;
}
