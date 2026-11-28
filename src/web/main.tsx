import { QueryCache, QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import { StrictMode, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Navigate, Route, Routes, useNavigate } from 'react-router';
import { INICIO_ROL } from '../shared/permisos.js';
import { alTerminarSesion } from './api/cliente.js';
import { useAmbiente } from './api/consultas.js';
import { CLAVE_SESION, useSesion } from './api/sesion.js';
import { ProveedorAvisos } from './componentes/Aviso.js';
import { Guardia } from './componentes/Guardia.js';
import { Carta } from './screens/admin/Carta.js';
import { Usuarios } from './screens/admin/Usuarios.js';
import { Disponibilidad } from './screens/disponibilidad/Disponibilidad.js';
import { ElegirContrasena } from './screens/ingreso/ElegirContrasena.js';
import { ElegirRol } from './screens/ingreso/ElegirRol.js';
import { Ingreso } from './screens/ingreso/Ingreso.js';
import { SesionCerrada } from './screens/ingreso/SesionCerrada.js';
import { Proximamente } from './screens/inicio/Proximamente.js';
import './theme/tema.css';

const clienteConsultas = new QueryClient({
  queryCache: new QueryCache(),
  defaultOptions: {
    queries: { retry: 1, staleTime: 0, refetchOnWindowFocus: true },
    mutations: { retry: 0 },
  },
});

/** Franja fija en todo sitio que no es producción (DA-22). */
function FranjaAmbiente() {
  const { data } = useAmbiente();
  if (!data || data.ambiente === 'produccion') return null;
  return <div className="franja-ambiente">{data.ambiente.toUpperCase()}</div>;
}

/** Cuando el servidor dice que la sesión terminó (inactividad, usuario desactivado), vuelve al ingreso. */
function OyenteSesion() {
  const cliente = useQueryClient();
  const navegar = useNavigate();
  useEffect(
    () =>
      alTerminarSesion((e) => {
        cliente.setQueryData(CLAVE_SESION, null);
        if (e.codigo === 'SESION_VENCIDA') navegar('/sesion-cerrada', { replace: true, state: { vencida: true } });
        else navegar('/ingresar', { replace: true });
      }),
    [cliente, navegar],
  );
  return null;
}

/** La raíz lleva a la pantalla de inicio del rol activo (CU-01, paso 4). */
function Inicio() {
  const { data: sesion, isPending } = useSesion();
  if (isPending) return <p className="cargando">Cargando…</p>;
  if (!sesion) return <Navigate to="/ingresar" replace />;
  if (sesion.debeCambiarContrasena) return <Navigate to="/contrasena" replace />;
  if (!sesion.rolActivo) return <Navigate to="/rol" replace />;
  return <Navigate to={INICIO_ROL[sesion.rolActivo]} replace />;
}

function App() {
  return (
    <>
      <FranjaAmbiente />
      <OyenteSesion />
      <Routes>
        <Route path="/" element={<Inicio />} />
        <Route path="/ingresar" element={<Ingreso />} />
        <Route path="/contrasena" element={<ElegirContrasena />} />
        <Route path="/rol" element={<ElegirRol />} />
        <Route path="/sesion-cerrada" element={<SesionCerrada />} />

        <Route
          path="/jornada"
          element={
            <Guardia permiso="VER_JORNADA">
              {(s) => <Proximamente sesion={s} titulo="Jornada" etapa={3} detalle="Panel de la jornada: abrir la jornada, resumen de caja, movimientos y cierre." />}
            </Guardia>
          }
        />
        <Route
          path="/mesas"
          element={
            <Guardia permiso="ABRIR_CUENTA_MESA">
              {(s) => <Proximamente sesion={s} titulo="Mesas" etapa={3} detalle="Listado de mesas por sector, con la franja Para entregar." />}
            </Guardia>
          }
        />
        <Route
          path="/barra"
          element={
            <Guardia permiso="ABRIR_CUENTA_BARRA">
              {(s) => <Proximamente sesion={s} titulo="Barra" etapa={3} detalle="Comandas de barra y cuentas de barra." />}
            </Guardia>
          }
        />
        <Route
          path="/cocina"
          element={
            <Guardia permiso="VER_COMANDAS_COCINA">
              {(s) => <Proximamente sesion={s} titulo="Comandas de cocina" etapa={3} detalle="Comandas de cocina, con la pantalla siempre encendida." />}
            </Guardia>
          }
        />
        <Route path="/admin" element={<Navigate to="/admin/usuarios" replace />} />
        <Route path="/admin/usuarios" element={<Guardia permiso="GESTIONAR_USUARIOS">{(s) => <Usuarios sesion={s} />}</Guardia>} />
        <Route path="/admin/carta" element={<Guardia permiso="GESTIONAR_CARTA">{(s) => <Carta sesion={s} />}</Guardia>} />
        <Route path="/disponibilidad" element={<Guardia permiso="CAMBIAR_DISPONIBILIDAD">{(s) => <Disponibilidad sesion={s} />}</Guardia>} />
        <Route path="*" element={<Navigate to="/" replace />} />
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
        <ProveedorAvisos>
          <App />
        </ProveedorAvisos>
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
);
