// Cron de limpieza (05 §10.3). En Hostinger: Avanzado → Cron Jobs, tipo Node.js,
// script `cl.js`, todos los días a las 12:00 UTC (06 PRO-05).
//
// Está en la raíz y con un nombre tan corto porque el panel arma el comando con
// la ruta completa del sitio, dos veces, y el comando no puede superar 255
// caracteres: para el nombre del script quedan 9 (OD-07). No moverlo ni
// renombrarlo sin cargar de nuevo la tarea en los dos sitios.
import './dist/server/cron/limpieza.js';
