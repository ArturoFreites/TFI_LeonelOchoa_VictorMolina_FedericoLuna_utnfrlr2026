# Atlas — Gimnasio de levantamiento libre

Sistema web con **MVC servidor (SSR)** y JavaScript cliente organizado en views / services / controllers. Referencia funcional y visual: commit Leonel **aa8d4f4**.

**TFI** — UTN FRLP 2026 · Leonel Ochoa, Víctor Molina, Federico Luna

## Stack

- Node.js 18+, Express 5, express-session
- MySQL 8 / MariaDB 10.5+
- HTML/CSS/JS vanilla (sin frameworks en el front)

## Instalación

```bash
cd backend
npm install
cp .env.example .env   # DB_HOST, DB_USER, DB_PASSWORD, DB_NAME=atlas
npm run crear-db
node preparar-datos-prueba.js   # 7 usuarios demo (paridad y E2E)
npm start                       # http://localhost:3000
```

Contraseñas demo en texto plano (`atlas2026`), compatible con aa8d4f4.

## Estructura

```
TFI-GITHUB/
├── backend/
│   ├── server.js
│   ├── preparar-datos-prueba.js
│   ├── database/crear_base.sql, seed.js
│   └── src/
│       ├── routes/web/index.js      # montaje de rutas
│       ├── controllers/             # HTTP: sesión, caja, chat, altas, …
│       ├── models/                  # SQL (caja, ejercicios, agenda, mantenimiento)
│       ├── views/                   # HTML generado en servidor
│       ├── middlewares/webSession.js
│       ├── config/, utils/
├── frontend/
│   ├── *.html, css/, img/, fonts/
│   └── js/
│       ├── compartido/{views,services,controllers}
│       ├── administrador/controllers/
│       └── practicante/controllers/
└── scripts/                         # en la raíz del repo
    ├── verificar-paridad.js
    └── e2e-flujos.js
```

**Una sola vía por función:** formularios POST y páginas `.html` del SSR; no hay `/api` ni `src/paginas` paralelo.

## JavaScript cliente

| Módulo | Rol |
|--------|-----|
| `compartido/views/tablas.view.js` | Etiquetas de tablas, paginación (10), selects |
| `compartido/services/chat.service.js` | `GET /conversacion/buscar` |
| `compartido/controllers/tablas.controller.js` | Chat, scroll, pago simulado |
| `compartido/{services,views,controllers}/tema.*` | Tema en `localStorage` |
| `compartido/controllers/ingreso.controller.js` | Animación de ingreso |
| `administrador/controllers/alta.controller.js` | Aviso de alta |
| `practicante/controllers/cuota.controller.js` | Aviso de cuota |
| `practicante/controllers/entreno.controller.js` | Serie local en rutina |

## Verificación

**Paridad** (MVC `:3000` vs legacy aa8d4f4 `:3001`, bases `atlas` / `atlas_legacy` con el mismo `preparar-datos-prueba.js`):

```bash
node scripts/verificar-paridad.js
```

**E2E** (aceptación manual de pedidos: `ATLAS_ACEPTACION_MANUAL=1` en el servidor):

```bash
ATLAS_ACEPTACION_MANUAL=1 node scripts/e2e-flujos.js
```

## Usuarios demo (`preparar-datos-prueba.js`)

| Rol | Correo | Clave |
|-----|--------|-------|
| Administrador | admin@atlas.local | atlas2026 |
| Entrenadora | ana.entrenadora@atlas.local | atlas2026 |
| Entrenador | bruno.entrenador@atlas.local | atlas2026 |
| Practicante | lucia.practicante@atlas.local | atlas2026 |

(Otros: admin.sala, mateo, libre.practicante — misma clave.)

## Modelos activos

`cajaModel`, `ejerciciosModel`, `agendaTurnosModel`, `mantenimientoModel` — el resto del código REST antiguo fue eliminado.