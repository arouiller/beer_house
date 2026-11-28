/**
 * Limpia un mensaje de error antes de guardarlo en `error_servidor`, que se ve
 * en la página de diagnóstico. El diagnóstico no muestra datos del negocio
 * (DA-19, aprobado en QA-22), así que se quitan:
 * - los textos entre comillas, donde suelen ir valores cargados por usuarios;
 * - los números de 3 cifras o más (importes, documentos, teléfonos);
 * - las direcciones de correo.
 * Los nombres de tablas, columnas y códigos de error quedan, que es lo que
 * sirve para diagnosticar.
 */
export function sanearMensaje(texto: string, maximo = 500): string {
  const limpio = texto
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '<correo>')
    .replace(/'[^']*'/g, "'…'")
    .replace(/"[^"]*"/g, '"…"')
    .replace(/`[^`]*`/g, (m) => (/^`[\w.]+`$/.test(m) ? m : '`…`'))
    .replace(/\d{3,}/g, '#');
  return limpio.length > maximo ? `${limpio.slice(0, maximo - 1)}…` : limpio;
}

/** La traza solo conserva las líneas "at …" (archivo y línea), sin el mensaje. */
export function sanearTraza(traza: string | undefined, maximoLineas = 15): string | null {
  if (!traza) return null;
  const lineas = traza
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.startsWith('at '))
    .slice(0, maximoLineas);
  return lineas.length > 0 ? lineas.join('\n') : null;
}
