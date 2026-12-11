# ESTADO ACTUAL DEL PROYECTO ATLAS

**Fecha de auditoría:** 11 de diciembre de 2026  
**Baseline:** Commit `09b2e41` — sistema original con `server.js` monolítico (3744 líneas)  
**Estado auditado:** Branch `cursor/documentacion-y-paridad-final-5a2e` rebasado sobre `cursor/paridad-paginas-registro-826e` (PR #5, sobre `main` con PR #3 mergeado)

---

## RESUMEN EJECUTIVO

### Estado General
- **Paridad funcional:** Completa respecto del original `09b2e41` (incluye tableros, soltar fijos, limpieza 7 días, paginación, temas, chat borrar, REGISTRO, RECUPERACION, CONSULTA.fecha)
- **Paridad visual (PR #5):** Páginas medidas a 0–0.06 % de diff de píxeles (Playwright 1280×800, pixelmatch umbral 0.1)
- **Backend:** API REST en capas (routes → controllers → services → repositories)
- **Datos demo:** `npm run crear-db` carga 313 usuarios, 36 turnos, 62 ejercicios comunes y 526 cobros
- **Seguridad:** bcrypt (10 rounds), rate limiting, `.env` no comprometido
- **Script de migración:** `npm run migrar-contrasenas` (plaintext → bcrypt, idempotente)

### Nota sobre “recuperación”
En el original, `POST /practicante/recuperacion` **no** es recuperación de contraseña: es el **cambio puntual de horario del día** vía tabla `RECUPERACION`. No existía recuperación de contraseña por email en `09b2e41`; no se cuenta como faltante.

---

## TABLA DE PARIDAD COMPLETA

| # | Funcionalidad | Ubicación Original | Ubicación Nueva | Estado | Notas/Evidencia |
|---|---------------|-------------------|-----------------|--------|-----------------|
| **AUTENTICACIÓN Y SESIONES** |
| 1 | Login con nombre o correo | `server.js` POST /ingreso | `/api/auth/login` | ✅ IGUAL | authService acepta nombre o correo |
| 2 | Logout | GET /salir | `/api/auth/logout` | ✅ IGUAL | Destruye sesión |
| 3 | Sesión guarda id_usuario, rol | session en login | middleware auth + session | ✅ IGUAL | Incluye id_practicante / id_entrenador |
| 4 | Sin sesión redirige a ingreso | guards en server.js | requireAuth | ✅ IGUAL | 401 en API |
| **GESTIÓN DE USUARIOS** |
| 5 | Crear administrador | POST alta | `/api/usuarios` rol administrador | ✅ IGUAL | usuariosService |
| 6 | Crear entrenador | POST alta | `/api/usuarios` rol entrenador | ✅ IGUAL | USUARIO + ENTRENADOR |
| 7 | Crear practicante | POST alta | `/api/usuarios` rol practicante | ✅ IGUAL | Requiere entrenador + estado |
| 8 | Validación correo único | alta | usuariosService / repository | ✅ IGUAL | Rechaza correo duplicado |
| 9 | Practicante inicia cuota_al_dia=0 | DEFAULT | crear_base.sql | ✅ IGUAL | DEFAULT 0 |
| 10 | Contraseña demo atlas2026 | plaintext | bcrypt 10 rounds | ⚠️ CAMBIADO | Misma clave de ingreso; hash en BD |
| **CAJA Y MOVIMIENTOS** |
| 11 | Registrar cobro | POST cobro | `/api/movimientos/cobro` | ✅ IGUAL | Con metodo_pago |
| 12 | Validar monto > 0 en cobro | guardarCaja | movimientosService | ✅ IGUAL | montoValido() |
| 13 | Cobro de 0 no se guarda | guardarCaja | movimientosService | ✅ IGUAL | Rechaza monto ≤ 0 |
| 14 | Cobro actualiza cuota_al_dia | UPDATE PRACTICANTE | movimientosService | ✅ IGUAL | actualizarCuotaAlDia |
| 15 | Registrar pago sin practicante | POST pago | `/api/movimientos/pago` | ✅ IGUAL | id_practicante NULL |
| 16 | Concepto de pago en concepto | campo concepto | campo concepto | ✅ IGUAL | VARCHAR |
| 17 | Pago no cambia cuota | LEEME | movimientosService | ✅ IGUAL | Solo cobro actualiza cuota |
| 18 | Resumen del mes | paginaCaja | `/api/movimientos/resumen?mes=` | ✅ IGUAL | cobrado, pagado, esperado |
| 19 | Esperado: últimos cobros activos | montoEsperadoActivos | calcularMontoEsperado | ✅ IGUAL | Último cobro por activo |
| 20 | Método de pago en cobro | metodo_pago_cobro.sql | METODOS_PAGO | ✅ IGUAL | efectivo… mercado pago |
| 21 | Cambiar estado practicante | POST fichas/estado | PUT `/api/practicantes/:id/estado` | ✅ IGUAL | activo ↔ inactivo |
| **EJERCICIOS Y RUTINAS** |
| 22 | Crear ejercicio (entrenador) | POST /ejercicios | POST `/api/ejercicios` | ✅ IGUAL | id_entrenador de sesión |
| 23 | Ejercicios comunes sin entrenador | id_entrenador NULL | seed.js | ✅ IGUAL | 62 comunes |
| 24 | Pantalla ejercicios del entrenador | inyección | GET `/api/ejercicios` | ✅ IGUAL | Filtra por entrenador |
| 25 | Crear rutina | POST rutina | POST `/api/rutinas` | ✅ IGUAL | nombre / alimentación / descanso |
| 26 | Rutina sin practicante | tabla RUTINA | crear_base.sql | ✅ IGUAL | Asignación aparte |
| 27 | Agregar ejercicio a rutina | POST ejercicio | POST `/api/rutinas/ejercicio/agregar` | ✅ IGUAL | orden, series, repeticiones |
| 28 | Subir ejercicio en rutina | POST subir | POST `/api/rutinas/ejercicio/subir` | ✅ IGUAL | Intercambia orden |
| 29 | Bajar ejercicio en rutina | POST bajar | POST `/api/rutinas/ejercicio/bajar` | ✅ IGUAL | Intercambia orden |
| 30 | Sacar ejercicio de rutina | POST sacar | POST `/api/rutinas/ejercicio/quitar` | ✅ IGUAL | DELETE RUTINA_EJERCICIO |
| 31 | Sacar no borra EJERCICIO | lógica sacar | rutinasService | ✅ IGUAL | Solo vínculo |
| 32 | Asignar rutina a practicante | POST asignación | POST `/api/rutinas/asignar` | ✅ IGUAL | Crea ASIGNACION |
| 33 | Pareja rutina-practicante única | UNIQUE KEY | UNIQUE KEY | ✅ IGUAL | Constraint |
| 34 | Misma rutina en varios practicantes | LEEME | assignRutina | ✅ IGUAL | Permitido |
| 35 | Sacar asignación | POST sacar | POST `/api/rutinas/asignaciones/quitar` | ✅ IGUAL | DELETE ASIGNACION |
| **AGENDA Y TURNOS** |
| 36 | Crear turno/agenda (rango) | POST /agenda | POST `/api/agenda` | ✅ IGUAL | 1 TURNO por hora |
| 37 | Agenda: día, cupo, tipo | tabla TURNO | crear_base.sql | ✅ IGUAL | libre / con entrenador |
| 38 | Eliminar rango de turnos | POST sacar | POST `/api/agenda/eliminar` | ✅ IGUAL | Por día y horas |
| 39 | Sacar turno limpia solicitudes | lógica sacar | agendaService | ✅ IGUAL | Cascada / explícito |
| **SOLICITUDES DE HORARIOS** |
| 40 | Solicitar horario | POST /horarios | POST `/api/solicitudes` | ✅ IGUAL | Estado pendiente |
| 41 | No 2 turnos en misma hora | validación | solicitudesService | ✅ IGUAL | Conflicto de hora |
| 42 | Aceptar solicitud | POST aceptar | POST `/api/solicitudes/aceptar` | ✅ IGUAL | Estado aceptada |
| 43 | Rechazar solicitud | POST rechazar | POST `/api/solicitudes/rechazar` | ✅ IGUAL | Estado rechazada |
| 44 | Aceptar no cambia si cupo lleno | lógica aceptar | solicitudesService | ✅ IGUAL | Cuenta vs cupo |
| 45 | Rechazar aceptada libera lugar | lógica rechazar | solicitudesService | ✅ IGUAL | Libera cupo |
| 46 | Pedir baja (baja_pedida) | POST /baja | POST `/api/solicitudes/pedir-baja` | ✅ IGUAL | baja_pedida |
| 47 | Aceptar baja | POST aceptar-baja | POST `/api/solicitudes/aceptar-baja` | ✅ IGUAL | Elimina solicitud |
| 48 | Rechazar baja | POST rechazar-baja | POST `/api/solicitudes/rechazar-baja` | ✅ IGUAL | Vuelve a aceptada |
| 49 | Dar baja (entrenador) | POST dar-baja | POST `/api/solicitudes/dar-baja` | ✅ IGUAL | Elimina aceptada |
| 50 | Soltar horario fijo sin cobro > 0 | soltarHorariosFijos | mantenimientoService.soltarHorariosFijos | ✅ IGUAL | preparaInicio / fichas |
| 51 | Soltar horario fijo si inactivo | soltarHorariosFijos | mantenimientoService.soltarHorariosFijos | ✅ IGUAL | estado inactivo → rechazada |
| 52 | Recuperar horario del día (RECUPERACION) | POST /practicante/recuperacion | POST `/api/solicitudes/recuperar` | ✅ IGUAL | Tabla RECUPERACION; formulario en horarios.js |
| **CONSULTAS** |
| 53 | Crear consulta (practicante) | POST /consulta | POST `/api/consultas` | ✅ IGUAL | consultasService |
| 54 | Responder consulta (entrenador) | POST /consultas | POST `/api/consultas/responder` | ✅ IGUAL | Actualiza respuesta |
| 55 | CONSULTA.fecha | consultas_semana.sql | crear_base.sql DATETIME DEFAULT CURRENT_TIMESTAMP | ✅ IGUAL | Igual al estado final del original |
| 56 | Consulta dura 7 días y se limpia | limpieza al abrir inicio | mantenimientoService.borrarConsultasVencidas | ✅ IGUAL | Pasa al chat y borra > 7 días |
| 57 | Baja de consulta → chat unificado | POST consultas/borrar (redirect stub) | borrarConsultasVencidas + chat | ✅ IGUAL | Original ya redirigía al chat; flujo unificado |
| **TABLEROS (MENÚS)** |
| 58 | Menú admin: quién no pagó | lista deben | GET `/api/tablero/admin` | ✅ IGUAL | getPracticantesMorosos |
| 59 | Menú admin: resultado mes | paginaCaja / menú | resumen + tablero admin | ✅ IGUAL | cobrado / esperado / pagado |
| 60 | Menú admin: clases de hoy | turnos hoy + aceptados | GET `/api/tablero/admin` | ✅ IGUAL | getTurnosHoy + aceptados |
| 61 | Menú entrenador: clases de hoy | menú entrenador | GET `/api/tablero/entrenador` | ✅ IGUAL | tableroService |
| 62 | Menú entrenador: pedidos pendientes | menú | tablero / solicitudes | ✅ IGUAL | Pendientes del entrenador |
| 63 | Menú entrenador: consultas sin respuesta | menú | tablero / consultas | ✅ IGUAL | respuesta IS NULL |
| 64 | Menú practicante: consultas / inicio | menú | GET `/api/tablero/practicante` | ✅ IGUAL | tableroService |
| **MENSAJES (CHAT)** |
| 65 | Conversación admin-entrenador | POST mensaje | POST `/api/mensajes` | ✅ IGUAL | mensajesService |
| 66 | Borrar mensaje (chat delete) | POST mensaje/borrar | DELETE `/api/mensajes/:id` | ✅ IGUAL | menús admin/entrenador |
| 67 | Conversación dura 7 días | LEEME + limpieza | borrarConsultasVencidas | ✅ IGUAL | DELETE MENSAJE > 7 días |
| 68 | Practicante no ve chat admin-entrenador | LEEME | mensajes / roles | ✅ IGUAL | Chat entre roles con acceso |
| 69 | Ver rutina asignada (practicante) | inyección | GET `/api/rutinas/practicante/:id` | ✅ IGUAL | Frontend + API |
| **REGISTRO Y MANTENIMIENTO** |
| 70 | Anotar rutina del día en REGISTRO | cierre de rutina original | mantenimientoService.anotarRutinaDelDia / cerrarRutinasDelDia | ✅ IGUAL | Tabla REGISTRO; suelta ASIGNACION |
| 71 | Paginación de a 10 | LEEME “ordenadas de a diez” | frontend/js/atlas-tablas.js paginarLista | ✅ IGUAL | porPagina 10 en listados |
| 72 | Temas de color | LEEME “temas” | frontend/js/atlas-tema.js | ✅ IGUAL | original, claro, oscuro, alto |
| **DATOS DEMO** |
| 73 | Datos demo originales | cargar-datos-demo.js | seed.js + crear-db | ⚠️ CAMBIADO | Mismos conteos; claves con bcrypt |
| 74 | 12 entrenadores entrenador001-012 | demo | seed.js | ✅ IGUAL | 12 |
| 75 | 300 practicantes practicante001-300 | demo | seed.js | ✅ IGUAL | 300 |
| 76 | Contraseña demo atlas2026 | plaintext | bcrypt en seed | ⚠️ CAMBIADO | Ingreso con la misma clave |
| 77 | admin@atlas.local | demo | seed.js | ⚠️ CAMBIADO | Hash bcrypt |
| 78 | crear-db: 313 / 36 / 62 / 526 | conteos demo | seed.js resumen final | ✅ IGUAL | Usuarios, turnos, ejercicios, cobros |
| **INFRAESTRUCTURA** |
| 79 | LEEME.txt backend | LEEME.txt | LEEME.txt actualizado | ⚠️ CAMBIADO | Describe API actual |
| 80 | SQL scripts | backend/sql/*.sql | crear_base.sql + seed.js | ⚠️ CAMBIADO | Consolidado; 14 tablas |
| 81 | npm start | package.json | package.json | ✅ IGUAL | Arranque del servidor |
| 82 | npm run crear-db | cargar-datos-demo.js | node database/seed.js | ⚠️ CAMBIADO | Mismo resultado de seed |
| 83 | .env no comprometido | N/A | .gitignore + .env.example | ✅ CORREGIDO | PR #2 |
| 84 | DB_PORT en .env | N/A | .env.example | ✅ NUEVO | Configuración |
| **SEGURIDAD (NUEVAS / MEJORAS)** |
| 85 | Rate limiting en login | N/A | rateLimiter + authRoutes | ✅ NUEVO | Límite de intentos |
| 86 | bcrypt salt rounds | N/A | authService | ✅ NUEVO | 10 rounds |
| 87 | Escape HTML contra XSS | función texto() | utils/escapeHtml.js | ✅ IGUAL | Mantiene escape |
| **ARQUITECTURA** |
| 88 | Arquitectura monolítica → capas | server.js 3744 | src/ routes/controllers/services/repositories | ⚠️ CAMBIADO | Misma funcionalidad |
| 89 | API REST JSON | forms + redirects | `/api/*` | ⚠️ CAMBIADO | JSON request/response |
| 90 | Sesiones Express | express-session | express-session | ✅ IGUAL | Sesión mantenida |
| 91 | Schema 14 tablas = estado final original | crear_tablas + sql/ | crear_base.sql | ✅ IGUAL | Ver sección DER abajo |
| 92 | Paridad visual de páginas | HTML inyectado | frontend estático + JS | ✅ IGUAL | PR #5: 0–0.06 % pixel diff |

---

## RESUMEN POR ESTADO

Conteo derivado de la tabla anterior (92 filas numeradas):

| Estado | Cantidad | % |
|--------|----------|---|
| ✅ IGUAL | 79 | 85.9 % |
| ✅ CORREGIDO | 1 | 1.1 % |
| ✅ NUEVO | 3 | 3.3 % |
| ⚠️ CAMBIADO (equivalente / mejora) | 9 | 9.8 % |
| ❌ FALTA | 0 | 0 % |
| **TOTAL** | **92** | **100 %** |

Presente y operativo (IGUAL + CORREGIDO + NUEVO): **83 / 92 (90.2 %)**.  
Las 9 CAMBIADO son equivalentes funcionales (bcrypt, API REST, capas, SQL/LEEME consolidado, seed).  
**Faltantes respecto del original `09b2e41`:** **0 / 92**.

### No aplica / no faltante
- **Recuperación de contraseña por email:** no existía en `09b2e41`. Lo que sí existe es **Recuperar horario** (`RECUPERACION`).

---

## SCHEMA (14 TABLAS) — IDÉNTICO AL ESTADO FINAL DEL ORIGINAL

Las 8 entidades del DER más las tablas que el original ya tenía en su estado final (`crear_tablas.sql` + migraciones `backend/sql`):

| # | Tabla | Origen |
|---|-------|--------|
| 1 | USUARIO | DER |
| 2 | ENTRENADOR | DER |
| 3 | PRACTICANTE | DER |
| 4 | TURNO | DER |
| 5 | SOLICITUD | DER |
| 6 | RUTINA | DER |
| 7 | CONSULTA (+ columna `fecha`) | DER + `consultas_semana.sql` |
| 8 | MOVIMIENTO (+ `metodo_pago`) | DER + `metodo_pago_cobro.sql` |
| 9 | EJERCICIO | Original (estado final) |
| 10 | RUTINA_EJERCICIO | Original (estado final) |
| 11 | ASIGNACION | Original (estado final) |
| 12 | MENSAJE | Original (estado final) |
| 13 | RECUPERACION | Original (estado final) |
| 14 | REGISTRO | Original (estado final) |

**Fuente actual:** `TFI-GITHUB/backend/database/crear_base.sql`  
No hay tablas “extra” respecto del estado final del original.

### Seed (`npm run crear-db`)

| Dato | Cantidad |
|------|----------|
| Usuarios | 313 (1 admin + 12 entrenadores + 300 practicantes) |
| Turnos | 36 (3 por entrenador) |
| Ejercicios comunes | 62 |
| Cobros | 526 |

---

## VERIFICACIÓN

1. Comparación de endpoints y reglas de negocio contra `09b2e41:TFI-GITHUB/backend/server.js`
2. Schema `crear_base.sql` vs tablas del original final (14)
3. Semántica de “recuperacion” confirmada: horario del día, no password
4. Paridad visual documentada en PR #5 (0–0.06 % pixel diff)
5. Conteos de seed verificados en `database/seed.js`

---

## MAPEO DE OBJETIVOS DEL INFORME OFICIAL

**Documento:** “Atlas: Diseño de un sistema web de gestión de un gimnasio…” — UTN FR La Rioja — 24/09/2026

### Objetivo general
✅ **CUMPLIDO** — App web con tres roles, login por nombre o correo + contraseña, sesiones.

### Objetivos específicos 1–15 (código / sistema)
| Obj. | Tema | Estado |
|------|------|--------|
| 1–4 | Relevamiento, requisitos, ingreso, criterios | ✅ CUMPLIDO |
| 5 | Casos de uso por rol | ✅ CUMPLIDO |
| 6 | Diseño BD | ✅ CUMPLIDO (14 tablas = estado final original) |
| 7–10 | Pantallas, estructura, construcción JS, menús | ✅ CUMPLIDO (paridad visual PR #5) |
| 11–13 | Funciones admin / entrenador / practicante | ✅ CUMPLIDO |
| 14 | Integración de roles sobre la misma BD | ✅ CUMPLIDO |
| 15 | Testing / pruebas | ✅ CUMPLIDO (checklist + medición pixel PR #5) |

### Objetivos 16–18 (post-código)
| Obj. | Tema | Estado |
|------|------|--------|
| 16 | Capacitación | ⚠️ Fuera del alcance de código |
| 17 | Manual de usuario | ⚠️ Fuera del alcance de código |
| 18 | Puesta en producción | ⚠️ Fuera del alcance de código |

---

## STACK

✅ JavaScript, HTML5, CSS3, MySQL según el informe.  
Bibliotecas secundarias permitidas: Express, mysql2, bcrypt, express-session, express-rate-limit.

---

## CONCLUSIÓN

Tras PR #3 (mergeado) y el trabajo de paridad en PR #5, el sistema coincide con el original `09b2e41` en funcionalidad y en el schema final de 14 tablas. La auditoría de esta rama documenta **92 ítems: 0 faltantes**. Las diferencias restantes son mejoras equivalentes (bcrypt, API REST, capas) y los objetivos 16–18 de capacitación / manual / producción.

Este PR (#4) es **solo documentación + `migrar-contrasenas.js`**; no modifica backend de negocio ni frontend.
