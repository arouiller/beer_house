import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Route, Routes } from 'react-router';
import { useAmbiente } from './api/consultas.js';
import { Inicio } from './screens/inicio/Inicio.js';
import './theme/tema.css';

const clienteConsultas = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, staleTime: 0 },
  },
});

/** Franja fija en todo sitio que no es producción (DA-22). */
function FranjaAmbiente() {
  const { data } = useAmbiente();
  if (!data || data.ambiente === 'produccion') return null;
  return <div className="franja-ambiente">{data.ambiente.toUpperCase()}</div>;
}

function App() {
  return (
    <>
      <FranjaAmbiente />
      <Routes>
        <Route path="/" element={<Inicio />} />
        <Route path="*" element={<Inicio />} />
      </Routes>
    </>
  );
}

const raiz = document.getElementById('raiz');
if (!raiz) throw new Error('Falta el elemento #raiz');

createRoot(raiz).render(
  <StrictMode>
    <QueryClientProvider client={clienteConsultas}>
      <BrowserRouter basename="/app">
        <App />
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
);
