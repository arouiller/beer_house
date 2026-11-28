import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';

/** Aviso flotante breve, como en los prototipos ("Cambios guardados.", "Ahora trabajás como Barman."). */
type Aviso = { texto: string; id: number };
const Contexto = createContext<(texto: string) => void>(() => undefined);

export function ProveedorAvisos({ children }: { children: ReactNode }) {
  const [aviso, setAviso] = useState<Aviso | null>(null);
  const temporizador = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const mostrar = useCallback((texto: string) => {
    clearTimeout(temporizador.current);
    setAviso({ texto, id: Date.now() });
    temporizador.current = setTimeout(() => setAviso(null), 5000);
  }, []);
  useEffect(() => () => clearTimeout(temporizador.current), []);

  return (
    <Contexto.Provider value={mostrar}>
      {children}
      {aviso && (
        <div className="aviso-flotante" role="status" key={aviso.id}>
          <span>{aviso.texto}</span>
          <button type="button" onClick={() => setAviso(null)}>
            OK
          </button>
        </div>
      )}
    </Contexto.Provider>
  );
}

export function useAviso(): (texto: string) => void {
  return useContext(Contexto);
}
