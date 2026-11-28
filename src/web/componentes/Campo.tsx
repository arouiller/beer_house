import { useId, type InputHTMLAttributes } from 'react';

/**
 * Campo de texto con etiqueta, ayuda y error (prototipos 2: los errores van
 * junto a cada campo). El error queda fuera de la etiqueta y se asocia con
 * `aria-describedby`, así el nombre del campo para un lector de pantalla
 * sigue siendo solo la etiqueta.
 */
export function Campo({
  etiqueta,
  ayuda,
  error,
  ...input
}: { etiqueta: string; ayuda?: string; error?: string | undefined } & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  const idAyuda = `${id}-ayuda`;
  const idError = `${id}-error`;
  const describe = [ayuda ? idAyuda : null, error ? idError : null].filter(Boolean).join(' ') || undefined;
  return (
    <div className="campo">
      <label htmlFor={id}>{etiqueta}</label>
      {ayuda && (
        <span className="ayuda" id={idAyuda}>
          {ayuda}
        </span>
      )}
      <input id={id} className={`input${error ? ' error' : ''}`} aria-invalid={error ? true : undefined} aria-describedby={describe} {...input} />
      {error && (
        <span className="error-msj" id={idError}>
          {error}
        </span>
      )}
    </div>
  );
}
