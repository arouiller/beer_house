# Juan Griego Beer House — Resultados de la prueba técnica inicial

## Control de versiones

| Versión | Fecha      | Autor                  | Cambio |
|---------|------------|------------------------|--------|
| 1.0.0   | 2026-11-28 | Claude (desarrollador) | Primer despliegue exitoso en testing (`0e04e34`). Resultados de VP-03, VP-04 y VP-08 (en parte) y VP-07 (dominio temporal). |

---

Registro de las verificaciones de [05 §11](../docs/05_arquitectura.md). Una fila por verificación. Si alguna falla, se pasa como consulta al arquitecto.

**Sitio de testing:** `https://celestial-mediumaquamarine-crab-91.hostingersite.com`. El sitio de producción todavía no existe: el dueño lo crea después de un despliegue exitoso en testing.

## 1. Estado

| VP | Estado | Resultado | Criterio de 05 §11 |
|----|--------|-----------|--------------------|
| VP-01 Límites del plan | Pendiente | El panel muestra "Recursos 57%" (observaciones de despliegue). Faltan las capturas de PRO-04. | — |
| VP-02 Arranque en frío | Pendiente | El primer arranque, con migración incluida, tardó unos 2 s (arranque 17:34:54.9, base lista 17:34:56.4 UTC). Falta medir el arranque después de la inactividad. | — |
| VP-03 Motor de la base | **Cumple** | **MariaDB 11.8.9** (`11.8.9-MariaDB-log`), con zona horaria `+00:00` en la sesión. Las 47 pruebas pasan contra MariaDB 11.8.9 local: columnas generadas `STORED` con `UNIQUE`, `CHECK`, `JSON` y `SELECT … FOR UPDATE`. Faltan los permisos por tabla (captura del dueño). | Cumple: MariaDB 10.6 o superior (O-2) |
| VP-04 App y API en el mismo sitio | **Cumple, con un cambio** | `/app/`, `/app/mesas`, `/api/salud`, `/api/ambiente`, `/carta` y `/api/diagnostico` responden 200 desde el mismo dominio, en unos 0,3 s. **Hostinger no tiene un comando de build** (OD-01): se compila en el `postinstall`. | Cumple |
| VP-05 Carga | Pendiente | — | — |
| VP-06 Cron | Pendiente | Falta que el dueño programe la tarea (PRO-05). | — |
| VP-07 HTTPS | **Cumple en el dominio temporal** | HTTPS válido, con `Strict-Transport-Security`. Falta verificarlo en Chrome Android y Safari iOS, y después en el dominio propio. | Cumple en parte |
| VP-08 Migraciones y marca de ambiente | **Cumple en parte** | La migración `0001_base` corrió al arrancar y la marca quedó en `testing`. Falta la prueba de cambiar `AMBIENTE` a propósito. | Cumple en parte |
| VP-09 Tablets | Pendiente | Fecha a definir por el dueño. | — |
| VP-10 Vistas previas de *pull requests* | Pendiente | El asistente encontró dónde se apagan (OD-06). | — |
| VP-11 Despliegue automático de producción | Pendiente | El asistente encontró dónde se apaga, por sitio (OD-05). Falta probarlo en producción. | — |

## 2. Otros datos del primer despliegue

| Tema | Dato | Consecuencia |
|------|------|--------------|
| Commit en el diagnóstico | Hostinger **sí** tiene `.git` en el build: el diagnóstico muestra el commit `0e04e34` (`origen_commit: git`). | La huella del código queda como control adicional. |
| Node.js | `v24.22.3`, la misma que uso en mi máquina. | — |
| Proceso | 11 hilos y 97 MB de memoria (RSS) al arrancar. | Con dos sitios, unos 22 de los 120 hilos del plan (H-04). Se vuelve a medir en VP-05. |
| Proxy | La app ve el protocolo `https` y la IP real del cliente (comprobada contra la IP pública del técnico), con `trust proxy` en 1. | El límite de intentos de ingreso por IP (05 §8) puede usar `req.ip`. |
| CDN de Hostinger (`Server: hcdn`) | Convierte el ETag de la carta en débil (`W/"…"`). | Corregido: la carta compara sin `W/`, así el 304 funciona detrás de la CDN. |
| Política de seguridad | Hostinger agrega su propio `Content-Security-Policy: upgrade-insecure-requests`, además del de la app. | No molesta: el navegador aplica las dos. |

## 3. Para el arquitecto

- **VP-03:** el motor es MariaDB 11.8.9. Conviene registrarlo en 05 (§2.2, VP-03 y §9.2, donde dice "MySQL o MariaDB local"). Mi base local y las pruebas ya usan MariaDB 11.8.9.
- **VP-04 y H-07:** no hay comando de build en el panel (OD-01 y OD-04). La solución es el `postinstall` ([respuestas_despliegue_ronda1_beer_house.md](respuestas_despliegue_ronda1_beer_house.md)).
