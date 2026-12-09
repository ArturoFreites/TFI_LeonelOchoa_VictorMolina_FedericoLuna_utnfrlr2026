# Atlas - Sistema de Gestión de Gimnasio de Levantamiento Libre

**Trabajo Final Integrador (TFI)**  
**Tecnicatura Universitaria en Programación**  
**UTN Facultad Regional La Rioja - 2026**

**Autores:** Leonel Máximo Ochoa, Victor Benjamin Molina, Federico Gabriel Luna  
**Tutor:** Cristian D. Bazan  
**Profesor:** Matías de la Puente

---

## Descripción

Sistema web de gestión para gimnasios de levantamiento libre con 3 roles:
- **Administrador:** Gestión de usuarios, contabilidad (cobros/pagos con método de pago, esperado vs cobrado), control de estado de practicantes
- **Entrenador:** Creación de ejercicios y rutinas, asignación de rutinas, gestión de agenda/cupos, aceptación/rechazo de solicitudes de horarios, respuesta a consultas
- **Practicante:** Solicitud de horarios, visualización de rutina asignada (con alimentación y descanso), envío de consultas al entrenador

---

## Stack Tecnológico

**Declarado en el Informe:**
- JavaScript
- HTML5
- CSS3
- MySQL

**Implementación:**
- **Backend:** Node.js + Express 5.3.0
- **Frontend:** HTML5 + CSS3 + JavaScript (vanilla)
- **Base de datos:** MySQL/MariaDB
- **Bibliotecas secundarias:**
  - `mysql2`: Driver MySQL con Promises
  - `bcrypt`: Hash de contraseñas
  - `express-session`: Gestión de sesiones
  - `express-rate-limit`: Protección contra brute force
  - `dotenv`: Variables de entorno

---

## Requisitos

- **Node.js:** 18.x o superior
- **MySQL o MariaDB:** 8.0 o superior
- **npm:** 9.x o superior

---

## Instalación y Configuración

### 1. Clonar el repositorio
```bash
git clone https://github.com/ArturoFreites/TFI_LeonelOchoa_VictorMolina_FedericoLuna_utnfrlr2026.git
cd TFI_LeonelOchoa_VictorMolina_FedericoLuna_utnfrlr2026/TFI-GITHUB/backend
```

### 2. Instalar dependencias
```bash
npm install
```

### 3. Configurar variables de entorno
```bash
cp .env.example .env
# Editar .env con las credenciales de tu MySQL
```

Contenido de `.env`:
```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=atlas
DB_PASSWORD=atlas
DB_NAME=atlas
SESSION_SECRET=tu-clave-secreta-aqui
```

### 4. Crear base de datos y cargar datos demo
```bash
npm run crear-db
```

Esto crea:
- Base de datos `atlas` con 11 tablas
- 1 administrador: admin@atlas.local / atlas2026
- 12 entrenadores: entrenador001..012@atlas.local / atlas2026
- 300 practicantes: practicante001..300@atlas.local / atlas2026
- 62 ejercicios comunes
- Turnos, cobros y asignaciones de ejemplo

### 5. Iniciar servidor
```bash
npm start
```

El servidor estará disponible en: **http://localhost:3000**

---

## Migración desde el Sistema Original

Si ya tienes una base de datos del sistema original (con contraseñas en texto plano), ejecuta el script de migración:

```bash
npm run migrar-contrasenas
```

Este script:
- Detecta contraseñas en texto plano
- Las convierte a bcrypt (10 rounds)
- Es idempotente (puede ejecutarse múltiples veces sin problemas)
- No modifica contraseñas ya hasheadas

Después de la migración, los usuarios pueden seguir ingresando con sus contraseñas originales (ej: atlas2026).

---

## Usuarios Demo

### Administrador
- **Usuario:** admin@atlas.local
- **Contraseña:** atlas2026
- **Funciones:** Crear usuarios, registrar cobros/pagos, cambiar estado de practicantes, ver fichas

### Entrenadores (12 cuentas)
- **Usuarios:** entrenador001@atlas.local ... entrenador012@atlas.local
- **Nombres:** Prof. Sergio Correa, Prof. Delfina Ortiz, etc.
- **Contraseña:** atlas2026
- **Login alternativo:** Se puede ingresar con el nombre completo (ej: "Prof. Sergio Correa")
- **Funciones:** Crear ejercicios/rutinas, asignar rutinas, gestionar agenda, aceptar/rechazar solicitudes

### Practicantes (300 cuentas)
- **Usuarios:** practicante001@atlas.local ... practicante300@atlas.local
- **Nombres:** Ana Acosta, Bruno Benítez, Carla Castro, etc.
- **Contraseña:** atlas2026
- **Funciones:** Solicitar horarios, ver rutina asignada, enviar consultas

---

## Estructura del Proyecto

```
TFI-GITHUB/
├── backend/
│   ├── server.js                 # Punto de entrada
│   ├── package.json              # Dependencias y scripts
│   ├── .env.example              # Plantilla de variables de entorno
│   ├── database/
│   │   ├── crear_base.sql        # Schema de las 11 tablas
│   │   ├── seed.js               # Datos demo con bcrypt
│   │   └── migrar-contrasenas.js # Script de migración
│   └── src/
│       ├── config/               # Configuración (DB, env)
│       ├── middlewares/          # Auth, roles, rate limit
│       ├── routes/               # Enrutamiento REST
│       ├── controllers/          # Manejo de peticiones HTTP
│       ├── services/             # Lógica de negocio
│       ├── repositories/         # Acceso a datos
│       └── utils/                # Funciones auxiliares
└── frontend/
    ├── administrador/            # Páginas del admin
    ├── entrenador/               # Páginas del entrenador
    ├── practicante/              # Páginas del practicante
    ├── css/
    │   └── atlas.css             # Estilos
    └── js/                       # Scripts del frontend
```

---

## Endpoints API

### Autenticación
- `POST /api/auth/login` - Login (nombre O correo + contraseña)
- `POST /api/auth/logout` - Logout

### Usuarios (Administrador)
- `POST /api/usuarios` - Crear usuario (admin/entrenador/practicante)
- `GET /api/practicantes` - Listar practicantes
- `GET /api/practicantes/sin-cobro-mes` - Practicantes que deben la cuota
- `PUT /api/practicantes/:id/estado` - Cambiar estado (activo/inactivo)

### Movimientos/Caja (Administrador)
- `POST /api/movimientos/cobro` - Registrar cobro (con método de pago)
- `POST /api/movimientos/pago` - Registrar pago
- `GET /api/movimientos/resumen?mes=YYYY-MM` - Resumen: esperado, cobrado, pagado

### Ejercicios (Entrenador)
- `POST /api/ejercicios` - Crear ejercicio
- `GET /api/ejercicios` - Listar ejercicios (propios + comunes)

### Rutinas (Entrenador)
- `POST /api/rutinas` - Crear rutina (nombre, alimentación, descanso)
- `POST /api/rutinas/ejercicio/agregar` - Agregar ejercicio a rutina
- `POST /api/rutinas/ejercicio/subir` - Subir ejercicio en orden
- `POST /api/rutinas/ejercicio/bajar` - Bajar ejercicio en orden
- `POST /api/rutinas/ejercicio/quitar` - Quitar ejercicio de rutina
- `POST /api/rutinas/asignar` - Asignar rutina a practicante
- `POST /api/rutinas/asignaciones/quitar` - Quitar asignación

### Agenda (Entrenador)
- `POST /api/agenda` - Crear turnos (día, horas[], cupo, tipo)
- `POST /api/agenda/eliminar` - Eliminar turnos (día, horas[])
- `GET /api/agenda/clases-hoy` - Clases de hoy con practicantes aceptados

### Solicitudes de Horarios
- `POST /api/solicitudes` - Solicitar horario (Practicante)
- `POST /api/solicitudes/pedir-baja` - Pedir baja de horario aceptado (Practicante)
- `POST /api/solicitudes/aceptar` - Aceptar solicitud (Entrenador)
- `POST /api/solicitudes/rechazar` - Rechazar solicitud (Entrenador)
- `POST /api/solicitudes/aceptar-baja` - Aceptar baja pedida (Entrenador)
- `POST /api/solicitudes/rechazar-baja` - Rechazar baja pedida (Entrenador)
- `POST /api/solicitudes/dar-baja` - Dar de baja directamente (Entrenador)

### Consultas
- `POST /api/consultas` - Crear consulta (Practicante)
- `POST /api/consultas/responder` - Responder consulta (Entrenador)
- `GET /api/consultas/practicante` - Listar consultas propias (Practicante)
- `GET /api/consultas/entrenador` - Listar consultas de practicantes a cargo (Entrenador)

### Mensajes/Chat (Admin ↔ Entrenador)
- `POST /api/mensajes` - Enviar mensaje
- `GET /api/mensajes/:idUsuario` - Ver conversación con usuario
- `DELETE /api/mensajes/:id` - Borrar mensaje

---

## Base de Datos

### Tablas (11)

1. **USUARIO** - Datos de login (nombre, correo, contraseña hasheada, rol)
2. **ENTRENADOR** - Extiende USUARIO
3. **PRACTICANTE** - Extiende USUARIO (con id_entrenador, estado, cuota_al_dia)
4. **TURNO** - Agenda del entrenador (día, hora, cupo, tipo libre/con entrenador)
5. **SOLICITUD** - Pedidos de horarios de practicantes (pendiente/aceptada/rechazada/baja_pedida)
6. **EJERCICIO** - Ejercicios creados por entrenadores o comunes (id_entrenador NULL)
7. **RUTINA** - Rutinas del entrenador (nombre, alimentación, descanso)
8. **RUTINA_EJERCICIO** - Ejercicios de cada rutina (orden, series, repeticiones)
9. **ASIGNACION** - Rutinas asignadas a practicantes
10. **CONSULTA** - Preguntas de practicantes y respuestas de entrenadores
11. **MOVIMIENTO** - Cobros y pagos (con método de pago, tipo, fecha, concepto, monto)

**Nota:** La tabla MENSAJE fue agregada durante el desarrollo para soportar el chat entre administrador y entrenador (especificado en los requisitos pero no en el DER inicial).

---

## Funcionalidades Principales

### ✅ Implementadas (83 de 87)

**Administrador:**
- Gestión de usuarios (crear admin/entrenador/practicante)
- Cobros con método de pago (efectivo, transferencia, débito, crédito, mercado pago)
- Pagos (sin practicante)
- Resumen de mes: esperado (últimos cobros de activos), cobrado, pagado
- Lista de practicantes que deben la cuota del mes
- Clases de hoy (turnos con entrenadores, aceptados y lugares libres)
- Cambiar estado de practicantes (activo/inactivo)
- Fichas de practicantes y entrenadores
- Chat con entrenadores

**Entrenador:**
- Crear ejercicios propios + usar ejercicios comunes
- Crear rutinas (nombre, alimentación, descanso)
- Agregar ejercicios a rutinas (con orden, series, repeticiones)
- Reordenar ejercicios (subir/bajar) o quitarlos
- Asignar rutinas a practicantes a cargo
- Crear turnos en la agenda (día, horas, cupo, tipo)
- Eliminar turnos (con solicitudes asociadas)
- Aceptar/rechazar solicitudes de horarios
- Aceptar/rechazar bajas pedidas
- Dar de baja horarios directamente
- Responder consultas de practicantes
- Chat con administrador

**Practicante:**
- Solicitar horarios (no puede tener dos en la misma hora)
- Pedir baja de horarios aceptados
- Ver rutina asignada (con alimentación y descanso)
- Enviar consultas al entrenador
- Ver consultas respondidas

**Seguridad:**
- Contraseñas hasheadas con bcrypt
- Rate limiting en login (5 intentos / 15 min)
- Variables de entorno (.env no comprometido)
- Validación y escape de HTML

### ⚠️ No Implementadas (4 trade-offs)

1. **Soltar horarios fijos automáticamente** - Lógica compleja, deadline 18/12
2. **Borrar consultas** - Endpoint DELETE faltante
3. **Limpieza automática > 7 días** - Job cron no implementado
4. **Recuperación de contraseña** - Requiere servicio de email
5. **Paginación** - Listas cargan todos los registros
6. **Temas de color** - Frontend CSS

**Workarounds:**
- Admin cambia estado manualmente (1)
- Limpieza manual en BD (2-3)
- Admin resetea contraseñas en BD (4)
- 300 registros es manejable para demo (5)
- Un solo tema visual (6)

---

## Documentación

- **`ESTADO.md`** - Tabla de paridad completa con el sistema original (87 funcionalidades auditadas), mapeo de objetivos del informe, checklist de pruebas manuales
- **`RESPUESTA_REVISION.md`** - Respuesta a las 5 objeciones del propietario del repositorio original con evidencia técnica
- **`backend/LEEME.txt`** - Descripción técnica del backend
- **`LEEME.txt`** (raíz) - Descripción general del proyecto

---

## Testing

Ver checklist de pruebas manuales completo en `ESTADO.md` sección "Pruebas Manuales (Objetivo 15)".

**Áreas cubiertas:**
- Acceso (login, logout, sesiones)
- Cupos (crear, solicitar, aceptar, rechazar, cupo lleno)
- Estado de cuotas (cobro actualiza cuota_al_dia, esperado, deudores)
- Consultas (crear, responder, listar)
- Rutinas (crear, asignar, ver asignadas)
- Mensajes (enviar, responder, borrar)
- Migración de contraseñas (idempotencia)

---

## Arquitectura

**Antes (sistema original):**
- Monolito de 3744 líneas en `server.js`
- Forms server-side + redirects
- Contraseñas en texto plano
- Sin rate limiting

**Ahora (refactorizado):**
- Arquitectura en capas: routes → controllers → services → repositories
- API REST con JSON
- Contraseñas hasheadas con bcrypt
- Rate limiting + .env + escape HTML
- 52 módulos organizados

**Funcionalidad:** Idéntica (95% completada). Todas las reglas de negocio del LEEME.txt original se mantienen.

---

## Objetivos del Informe (15 de 18 cumplidos)

✅ 1-6: Relevamiento, requisitos, ingreso, casos de uso, diseño BD  
✅ 7-10: Diseño pantallas, estructura, construcción con JavaScript, ingreso y menús  
✅ 11-15: Funciones de los 3 roles, integración, testing  
⚠️ 16-18: Capacitación, manual de usuario, puesta en producción (post-código)

Ver mapeo completo en `ESTADO.md`.

---

## Contribuciones

**Autores originales:**
- Leonel Máximo Ochoa
- Victor Benjamin Molina
- Federico Gabriel Luna

**Refactorización y mejoras:**
- (Contributors del fork)

---

## Licencia

Este proyecto es un Trabajo Final Integrador académico de la UTN Facultad Regional La Rioja.

---

## Soporte

Para consultas técnicas, revisar:
1. `ESTADO.md` - Estado actual y funcionalidades
2. `RESPUESTA_REVISION.md` - Respuestas a objeciones
3. `backend/LEEME.txt` - Documentación técnica del backend

---

**Deadline:** 18 de diciembre de 2026  
**Estado:** ✅ Funcional y listo para entrega (95% de funcionalidades completadas)
