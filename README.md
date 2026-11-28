# Juan Griego Beer House

Sistema de atención, comandas, cobro y caja del local. La documentación está en [docs/](docs/00_indice.md). La arquitectura, en [05](docs/05_arquitectura.md), y las tareas del panel de Hostinger, en [06](docs/06_procedimientos_hosting.md).

## Estado

Esqueleto de la prueba técnica inicial (05 §11). Contiene:

- Express 5 y Kysely, con la marca de ambiente y las migraciones al arrancar;
- `/api/salud`, `/api/ambiente` y `/api/diagnostico`;
- la app React en `/app`;
- la carta QR en `/carta`;
- el cron de limpieza.

Todavía no tiene funcionalidades del negocio.

## Requisitos

- Node.js 24 (la versión que usa Hostinger, H-01).
- MySQL o MariaDB local, con el **mismo motor y versión** que el hosting (VP-03). Hasta conocerlos se usa MariaDB 10.11.

## Desarrollo

```sh
cp variables-entorno.ejemplo .env   # completar DB_PASSWORD
npm install                         # instala y compila (postinstall)
npm run dev                         # servidor en :3000 y Vite en :5173
```

Abrir `http://localhost:5173/app/`. La carta está en `http://localhost:5173/carta`.

La base de `DB_NAME` se migra sola al arrancar. Las pruebas usan otra base, `DB_NAME_TEST`, que **se borra y se vuelve a crear** en cada corrida.

## Scripts

| Script | Qué hace |
|--------|----------|
| `npm run dev` | Servidor con recarga + Vite |
| `npm run build` | Compila el servidor (`dist/server`), la app (`dist/web`) y escribe `dist/build-info.json` |
| `npm start` | Arranca lo compilado: `node dist/server/index.js` |
| `npm test` | Pruebas unitarias y de integración (Vitest, contra la base de prueba) |
| `npm run typecheck` | Verifica los tipos del servidor, las pruebas y la app |
| `npm run verificar` | **Antes de cada push a `testing`** (DA-21): clona el último commit en limpio y hace lo mismo que Hostinger (`npm install` con `NODE_ENV=production`, que compila por el `postinstall`), comprueba que exista el archivo de entrada y corre todas las pruebas |
| `npm run huella` | Huella del código. Se compara con la que muestra `/api/diagnostico` para saber qué versión quedó activa: Hostinger compila sin `.git` y no sabe el commit (OD-01) |

**Por qué hay un `postinstall`:** el panel de Hostinger no tiene un campo para el comando de build. Solo corre `npm install` y después arranca el archivo de entrada (OD-01). El `postinstall` compila al terminar la instalación, así `dist/server/index.js` existe cuando Hostinger lo busca.

## Ramas

| Rama | Para qué |
|------|----------|
| Ramas de trabajo | Desarrollo. |
| `testing` | Cada push despliega solo en el sitio de testing. |
| `produccion` | Recibe una versión **solo cuando el dueño va a publicarla** (05 §9.2). La publica el dueño con Redeploy (PRO-13). |

No abrir *pull requests* hasta completar VP-10 (DA-23). Los *commits* se hacen desde el equipo del dueño y quedan a su nombre: el mensaje indica quién hizo el cambio (QA-34).
