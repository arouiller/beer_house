# Juan Griego Beer House — Respuestas del desarrollador a las observaciones del despliegue, primera ronda

## Control de versiones

| Versión | Fecha      | Autor                  | Cambio |
|---------|------------|------------------------|--------|
| 1.0.0   | 2026-11-28 | Claude (desarrollador) | Respuestas a OD-01 y OD-02 de [observaciones_despliegue_ronda1_beer_house.md](observaciones_despliegue_ronda1_beer_house.md) (1.0.0). |

---

**Estado:**

| Estado | Observaciones |
|--------|---------------|
| Resueltas en el código | OD-01, OD-02 |
| Para el arquitecto | OD-03 a OD-06. No las respondo. |

**Versión que las resuelve:** la publicada en la rama `testing` con este documento. **Huella del código:** `4d99da663dd7f737`.

---

## OD-01. Hostinger no corre el build

**Respuesta:** **resuelto con un `postinstall`.** Hostinger corre `npm install`, y al terminar npm ejecuta el script `postinstall` del proyecto, que compila. Así `dist/server/index.js` existe cuando Hostinger lo busca. No hace falta ningún campo del panel.

- **Lo comprobé:** en una copia limpia, `npm install` con `NODE_ENV=production`, igual que el log de Hostinger.
  - El aviso de `allowScripts` frena solo el script de esbuild, que es una dependencia. El del propio proyecto corre.
  - Al terminar, existen `dist/server/index.js`, `dist/web/index.html` y `dist/server/cron/limpieza.js`.
  - El build no usa el script bloqueado de esbuild, así que ese aviso se puede ignorar.
- **Se descartó subir `dist` al repositorio**, como propone el análisis de Hostinger. Habría que compilar a mano antes de cada push, y un olvido publicaría código viejo sin ningún aviso.
- **`npm run verificar`** ahora hace lo mismo que Hostinger: `npm install`, sin build aparte. Comprueba además que exista el archivo de entrada, así un "Entry file not found" se detecta en mi máquina antes de subir.
- **El commit en el diagnóstico.** Sin la carpeta `.git`, el diagnóstico va a mostrar `commit: desconocido`. Para saber qué versión quedó activa agregué una **huella del código**, que figura en el diagnóstico como `build.huella`. Yo la comparo con `npm run huella` en el commit que subí.

**Qué tiene que ver el dueño:** con la subida a `testing`, el sitio se despliega solo. En **Despliegues**, el último tiene que terminar bien. Si falla, que mande la captura y los **Registros de compilación**.

**Para la entrega del esqueleto:** el comando de build `build` de [entrega_esqueleto_beer_house.md](entrega_esqueleto_beer_house.md) §2 ya no hace falta. El resto de la configuración no cambia.

## OD-02. Hostinger precargó variables desde `.env.example`

**Respuestas a los pedidos:**

1. **¿Con `AMBIENTE=desarrollo` y la base de producción vacía se escribe una marca equivocada?** **Con la versión anterior, sí.** El sistema habría arrancado, migrado y grabado la marca "desarrollo" en la base de producción. Después, con `AMBIENTE=produccion`, ya no habría arrancado, y para arreglarlo había que vaciar la base. **Ahora no pasa:** en el hosting (`NODE_ENV=production`) el sistema se niega a arrancar, **antes de conectarse a la base**, si:
   - `AMBIENTE` vale `desarrollo`;
   - `PUBLIC_BASE_URL` no empieza con `https://`, como el `http://localhost:5173` del ejemplo.

   El error queda en los registros de runtime, con el nombre de la variable que hay que corregir. Quedan cubiertos por pruebas automáticas.
2. **¿Que Hostinger no lea ese archivo?** **Sí:** se renombró a `variables-entorno.ejemplo`, que no empieza con `.env`. Un sitio nuevo ya no debería precargar nada. No se puede comprobar hasta crear el sitio de producción: si igual aparecen variables precargadas, que el dueño mande una captura.
3. **Revisar cada variable en producción:** **sí, de acuerdo.** Aunque ya no se precarguen, conviene repasar la lista completa contra 06 PRO-03.

**Sobre el sitio de testing:** borrar `DB_NAME_TEST` está bien. El sistema no la usa en el hosting, solo en las pruebas de mi máquina.
