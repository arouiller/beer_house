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
import { AvisoSinConexion } from './componentes/Operacion.js';
import { seleccionarNumerosAlTocar } from './componentes/seleccionarNumeros.js';
import { Carta } from './screens/admin/Carta.js';
import { CodigoQr } from './screens/admin/CodigoQr.js';
import { DatosPrueba } from './screens/admin/DatosPrueba.js';
import { Usuarios } from './screens/admin/Usuarios.js';
import { Disponibilidad } from './screens/disponibilidad/Disponibilidad.js';
import { Mostrador } from './screens/growlers/Mostrador.js';
import { Prestamos } from './screens/growlers/Prestamos.js';
import { ElegirContrasena } from './screens/ingreso/ElegirContrasena.js';
import { ElegirRol } from './screens/ingreso/ElegirRol.js';
import { Ingreso } from './screens/ingreso/Ingreso.js';
import { SesionCerrada } from './screens/ingreso/SesionCerrada.js';
import { Cierre } from './screens/operacion/Cierre.js';
import { CerrarCuenta } from './screens/operacion/CerrarCuenta.js';
import { Comandas } from './screens/operacion/Comandas.js';
import { Cuenta } from './screens/operacion/Cuenta.js';
import { Jornada } from './screens/operacion/Jornada.js';
import { Pedido } from './screens/operacion/Pedido.js';
import { Salon } from './screens/operacion/Salon.js';
import { ReporteAnulaciones } from './screens/reportes/Anulaciones.js';
import { ReporteGrowlers } from './screens/reportes/Growlers.js';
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
      <AvisoSinConexion />
      <OyenteSesion />
      <Routes>
        <Route path="/" element={<Inicio />} />
        <Route path="/ingresar" element={<Ingreso />} />
        <Route path="/contrasena" element={<ElegirContrasena />} />
        <Route path="/rol" element={<ElegirRol />} />
        <Route path="/sesion-cerrada" element={<SesionCerrada />} />

        <Route path="/jornada" element={<Guardia permiso="VER_JORNADA">{(s) => <Jornada sesion={s} />}</Guardia>} />
        <Route path="/mesas" element={<Guardia permiso="VER_CUENTA">{(s) => <Salon sesion={s} />}</Guardia>} />
        <Route path="/barra" element={<Navigate to="/mesas?ver=nombre" replace />} />
        <Route path="/comandas" element={<Navigate to="/comandas/cocina" replace />} />
        <Route path="/comandas/barra" element={<Navigate to="/mesas" replace />} />
        <Route path="/comandas/cocina" element={<Guardia permiso="VER_COMANDAS_COCINA">{(s) => <Comandas sesion={s} />}</Guardia>} />
        <Route path="/cuentas/:id" element={<Guardia permiso="VER_CUENTA">{(s) => <Cuenta sesion={s} />}</Guardia>} />
        <Route path="/cuentas/:id/pedido" element={<Guardia permiso="CARGAR_PEDIDO">{(s) => <Pedido sesion={s} />}</Guardia>} />
        <Route path="/cuentas/:id/cerrar" element={<Guardia permiso="COBRAR">{(s) => <CerrarCuenta sesion={s} />}</Guardia>} />
        <Route path="/mostrador" element={<Guardia permiso="VENDER_MOSTRADOR">{(s) => <Mostrador sesion={s} />}</Guardia>} />
        <Route path="/prestamos" element={<Guardia permiso="GESTIONAR_PRESTAMOS">{(s) => <Prestamos sesion={s} />}</Guardia>} />
        <Route path="/jornada/cierre" element={<Guardia permiso="ABRIR_CERRAR_JORNADA">{(s) => <Cierre sesion={s} />}</Guardia>} />
        <Route path="/admin" element={<Navigate to="/admin/usuarios" replace />} />
        <Route path="/admin/usuarios" element={<Guardia permiso="GESTIONAR_USUARIOS">{(s) => <Usuarios sesion={s} />}</Guardia>} />
        <Route path="/admin/carta" element={<Guardia permiso="GESTIONAR_CARTA">{(s) => <Carta sesion={s} />}</Guardia>} />
        <Route path="/admin/qr" element={<Guardia permiso="GESTIONAR_CARTA">{(s) => <CodigoQr sesion={s} />}</Guardia>} />
        <Route path="/admin/datos-prueba" element={<Guardia permiso="CONFIGURAR_SISTEMA">{(s) => <DatosPrueba sesion={s} />}</Guardia>} />
        <Route path="/reportes" element={<Navigate to="/reportes/anulaciones" replace />} />
        <Route path="/reportes/anulaciones" element={<Guardia permiso="VER_REPORTES">{(s) => <ReporteAnulaciones sesion={s} />}</Guardia>} />
        <Route path="/reportes/growlers" element={<Guardia permiso="VER_REPORTES">{(s) => <ReporteGrowlers sesion={s} />}</Guardia>} />
        <Route path="/disponibilidad" element={<Guardia permiso="CAMBIAR_DISPONIBILIDAD">{(s) => <Disponibilidad sesion={s} />}</Guardia>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}

const raiz = document.getElementById('raiz');
if (!raiz) throw new Error('Falta el elemento #raiz');
seleccionarNumerosAlTocar();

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
