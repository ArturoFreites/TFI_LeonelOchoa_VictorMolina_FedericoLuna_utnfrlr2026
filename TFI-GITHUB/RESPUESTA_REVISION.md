# RESPUESTA A REVISIÓN DEL REPOSITORIO ORIGINAL

**Fecha:** 11 de diciembre de 2026 (re-auditoría post PR #3 mergeado y PR #5)  
**Reviewer:** Propietario del repositorio original  
**Documento:** Contestación punto por punto a las 5 objeciones

---

## CONTEXTO

El propietario del repositorio original revisó el fork y planteó 5 objeciones. Este documento responde cada una con evidencia del código actual (rama de documentación rebasada sobre `cursor/paridad-paginas-registro-826e`).

---

## OBJECIÓN 1: Reportes contradictorios

### Planteamiento
> Los reportes se contradicen entre sí… Los usuarios demo difieren entre reportes.

### RESPUESTA

✅ **RESUELTA.** Los reportes contradictorios fueron eliminados. Queda un único documento: **`ESTADO.md`**.

| Fuente | Estado |
|--------|--------|
| `TESTING_REPORT.md` / `REPORTE_FINAL.md` | Eliminados |
| `TFI-GITHUB/ESTADO.md` | Auditoría única, conteos derivados de la tabla |

**Usuarios demo (`npm run crear-db`):**
- 313 usuarios (1 admin + 12 entrenadores + 300 practicantes)
- 36 turnos, 62 ejercicios comunes, 526 cobros
- Clave de ingreso: `atlas2026` (almacenada con bcrypt)

**Conteos de paridad (tabla de ESTADO.md):** 92 ítems, **0 faltantes** (79 IGUAL + 1 CORREGIDO + 3 NUEVO + 9 CAMBIADO).

---

## OBJECIÓN 2: Funcionalidades que podían haberse perdido

### Planteamiento
> Caja solo cobros, “esperado”, método de pago, temas, paginación, recuperación, baja, datos demo, LEEME, etc.

### RESPUESTA

✅ **VERIFICADO EN CÓDIGO ACTUAL** (post PR #3 y PR #5):

| Tema | Estado | Evidencia |
|------|--------|-----------|
| Caja (cobros y pagos) | ✅ | `/api/movimientos/cobro`, `/pago`, `/resumen` |
| Esperado | ✅ | `calcularMontoEsperado` + tablero admin |
| Método de pago | ✅ | ENUM + validación en movimientosService |
| Temas | ✅ | `frontend/js/atlas-tema.js` (original, claro, oscuro, alto) |
| Paginación de a 10 | ✅ | `frontend/js/atlas-tablas.js` `paginarLista` |
| Baja (estado / horarios) | ✅ | PUT practicantes estado; solicitudes dar-baja / pedir-baja |
| Datos demo | ✅ | seed: 313 / 36 / 62 / 526 |
| LEEME | ✅ | Actualizado a la API en capas |
| Soltar horarios fijos | ✅ | `mantenimientoService.soltarHorariosFijos` |
| Limpieza > 7 días | ✅ | `borrarConsultasVencidas` al abrir inicio |
| Chat borrar mensaje | ✅ | `DELETE /api/mensajes/:id` |
| Tablero admin (morosos + clases hoy) | ✅ | `GET /api/tablero/admin` |
| REGISTRO (rutina del día) | ✅ | `anotarRutinaDelDia` / `cerrarRutinasDelDia` |
| CONSULTA.fecha | ✅ | DATETIME DEFAULT CURRENT_TIMESTAMP |
| Recuperar horario (RECUPERACION) | ✅ | `POST /api/solicitudes/recuperar` |

### Aclaración crítica: “recuperación”

En `09b2e41`, `POST /practicante/recuperacion` **no** es recuperación de contraseña: guarda un **cambio de horario del día** en la tabla `RECUPERACION`.  
**No existía recuperación de contraseña por email** en el original; no se cuenta como faltante.

---

## OBJECIÓN 3: Informe y bitácora describen el sistema viejo

### RESPUESTA

✅ **ATENDIDA.** La arquitectura interna pasó de monolito a capas + API REST, pero:
- El stack declarado (JS / HTML / CSS / MySQL) se mantiene
- El schema final tiene **14 tablas**, idénticas al estado final del original (DER + EJERCICIO, RUTINA_EJERCICIO, ASIGNACION, MENSAJE, RECUPERACION, REGISTRO)
- La paridad visual de páginas está medida en PR #5 (0–0.06 % pixel diff)

Texto útil para el informe: “Implementación en Express con módulos por capa; mismo modelo de datos y mismas reglas de negocio que el prototipo monolítico.”

---

## OBJECIÓN 4: `.env` comprometido

### RESPUESTA

✅ **RESUELTA** (PR #2): `.env` fuera del repo, `.gitignore` + `.env.example`.

---

## OBJECIÓN 5: bcrypt rompe el flujo con claves plaintext

### RESPUESTA

✅ **RESUELTA.**
- Seed nuevo: contraseñas ya hasheadas; ingreso sigue siendo `atlas2026`
- Bases viejas con plaintext: `npm run migrar-contrasenas` (`database/migrar-contrasenas.js`), idempotente (detecta hashes `$2a$` / `$2b$` / `$2y$`)

---

## SCHEMA Y SEED

**14 tablas** en `crear_base.sql` = estado final del original.

| Dato tras `crear-db` | Valor |
|----------------------|-------|
| Usuarios | 313 |
| Turnos | 36 |
| Ejercicios comunes | 62 |
| Cobros | 526 |

---

## OBJETIVOS DEL INFORME (1–18)

| Rango | Estado |
|-------|--------|
| Objetivos 1–15 (código / sistema / pruebas) | ✅ CUMPLIDOS |
| Objetivos 16–18 (capacitación, manual, producción) | ⚠️ Post-código; fuera de este PR |

---

## CONCLUSIÓN

Las 5 objeciones quedan respondidas con evidencia. La re-auditoría sobre el código de PR #5 muestra **paridad funcional completa** respecto de `09b2e41` (0 faltantes en la tabla de 92 ítems). Este PR (#4) aporta únicamente documentación consolidada y el script de migración de contraseñas.
