# Atlas - Gimnasio de Levantamiento Libre

Sistema de gestión para gimnasios con arquitectura en capas, API REST y seguridad reforzada.

**Proyecto Final** - UTN FRLP 2026

**Autores:**
- Leonel Ochoa
- Víctor Molina
- Federico Luna

## Stack Tecnológico

- **Backend**: Node.js 18+ con Express 5, arquitectura en capas
- **Base de datos**: MySQL 8.0 / MariaDB 10.5+
- **Seguridad**: bcrypt (contraseñas), express-rate-limit (anti-brute-force), express-session
- **Frontend**: HTML5, CSS3, JavaScript vanilla (sin frameworks)
- **API**: REST con JSON, 50+ endpoints

## Requisitos

- Node.js 18 o superior
- MySQL 8.0+ o MariaDB 10.5+
- npm 8+

## Instalación Rápida

```bash
# 1. Clonar el repositorio
git clone <url-del-repo>
cd TFI-GITHUB

# 2. Instalar dependencias
cd backend
npm install

# 3. Configurar variables de entorno
cp .env.example .env
# Editar .env con tus credenciales de MySQL

# 4. Crear base de datos y datos demo
npm run crear-db

# 5. Iniciar servidor
npm start
```

La aplicación estará en: http://localhost:3000

### Configuración del .env

Editar `backend/.env` con tus credenciales:

```env
PORT=3000
NODE_ENV=development

DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=tu_password
DB_NAME=atlas

SESSION_SECRET=cambiar-por-string-aleatorio-largo-en-produccion
```

**Nota**: `DB_PORT` es opcional, por defecto usa 3306.

### Script de Creación de Base de Datos

`npm run crear-db` ejecuta `backend/database/seed.js` que:

1. **Elimina y recrea** la base de datos `atlas` desde cero (⚠️ destruye todos los datos existentes)
2. Crea todas las tablas con la estructura completa
3. Inserta datos demo originales:
   - **1 administrador**: Administrador / admin@atlas.local
   - **12 entrenadores**: Prof. + nombre / entrenador001..012@atlas.local (cada uno con 3 turnos de mañana)
   - **300 practicantes**: nombre / practicante001..300@atlas.local (asignados round-robin a entrenadores)
   - **62 ejercicios comunes** (disponibles para todos los entrenadores)
   - **Cobros**: Todos los practicantes tienen cobro del mes anterior; los activos donde i%5≠0 tienen cobro de este mes
4. Todas las contraseñas están hasheadas con bcrypt

**Nota**: Los scripts en `backend/sql/` son obsoletos. Usar `npm run crear-db`.

## Usuarios Demo

Tras ejecutar `npm run crear-db`, la base de datos contiene:

| Rol | Email | Nombre | Contraseña |
|-----|-------|--------|------------|
| **Administrador** | admin@atlas.local | Administrador | atlas2026 |
| **Entrenadores (12)** | entrenador001..012@atlas.local | Prof. + nombre | atlas2026 |
| **Practicantes (300)** | practicante001..300@atlas.local | nombre + apellido | atlas2026 |

**Notas**: 
- Todos los usuarios tienen la misma contraseña: `atlas2026`
- Puedes ingresar usando el **correo** (ej: `admin@atlas.local`) o el **nombre** (ej: `Administrador`)
- Cada entrenador tiene 3 turnos de mañana (8-10h, lunes a sábado rotando)
- Aproximadamente 1 de cada 17 practicantes está inactivo
- 240 practicantes (80%) tienen la cuota al día; 60 (20%) están morosos

## Arquitectura

### Backend - Arquitectura en capas

```
backend/
├── server.js                   # Punto de entrada, configuración de Express
├── .env                        # Variables de entorno (no commiteado)
├── .env.example                # Plantilla de variables de entorno
└── src/
    ├── config/
    │   ├── env.js              # Carga y exporta variables de entorno
    │   └── database.js         # Pool de conexiones MySQL
    ├── middlewares/
    │   ├── auth.js             # Verifica sesión activa
    │   ├── roleCheck.js        # Verifica rol del usuario
    │   ├── errorHandler.js     # Manejo global de errores
    │   └── rateLimiter.js      # Rate limiting (login y API)
    ├── repositories/           # Capa de acceso a datos (SQL)
    │   ├── authRepository.js
    │   ├── usuariosRepository.js
    │   ├── entrenadoresRepository.js
    │   ├── practicantesRepository.js
    │   ├── mensajesRepository.js
    │   ├── movimientosRepository.js
    │   ├── ejerciciosRepository.js
    │   ├── rutinasRepository.js
    │   ├── agendaRepository.js
    │   ├── solicitudesRepository.js
    │   └── consultasRepository.js
    ├── services/               # Lógica de negocio
    │   ├── authService.js      # Login con bcrypt, migración automática
    │   ├── usuariosService.js
    │   ├── practicantesService.js
    │   ├── movimientosService.js
    │   └── mensajesService.js
    ├── controllers/            # Manejo de peticiones HTTP (JSON)
    │   ├── authController.js
    │   ├── usuariosController.js
    │   ├── practicantesController.js
    │   ├── movimientosController.js
    │   └── mensajesController.js
    ├── routes/                 # Definición de endpoints
    │   ├── index.js            # Enrutador principal
    │   ├── authRoutes.js
    │   ├── yoRoutes.js
    │   ├── usuariosRoutes.js
    │   ├── practicantesRoutes.js
    │   ├── movimientosRoutes.js
    │   └── mensajesRoutes.js
    └── utils/
        ├── escapeHtml.js       # Escape de HTML
        ├── validators.js       # Validaciones comunes
        └── dateHelpers.js      # Helpers de fechas
```

#### Diagrama de arquitectura

```mermaid
graph TB
    Cliente[Cliente Web]
    
    subgraph "Backend - Express"
        Server[server.js]
        
        subgraph "Middlewares"
            Auth[auth.js]
            Role[roleCheck.js]
            RateLimit[rateLimiter.js]
            ErrorH[errorHandler.js]
        end
        
        subgraph "Routes"
            Routes[routes/index.js]
        end
        
        subgraph "Controllers"
            AuthC[authController]
            UsuariosC[usuariosController]
            PracticantesC[practicantesController]
            MovimientosC[movimientosController]
            MensajesC[mensajesController]
        end
        
        subgraph "Services"
            AuthS[authService]
            UsuariosS[usuariosService]
            PracticantesS[practicantesService]
            MovimientosS[movimientosService]
            MensajesS[mensajesService]
        end
        
        subgraph "Repositories"
            AuthR[authRepository]
            UsuariosR[usuariosRepository]
            PracticantesR[practicantesRepository]
            MovimientosR[movimientosRepository]
            MensajesR[mensajesRepository]
        end
        
        subgraph "Config"
            DB[(database.js)]
        end
    end
    
    MySQL[(MySQL/MariaDB)]
    
    Cliente -->|HTTP| Server
    Server --> Auth
    Auth --> RateLimit
    RateLimit --> Routes
    Routes --> Role
    Role --> AuthC
    Role --> UsuariosC
    Role --> PracticantesC
    Role --> MovimientosC
    Role --> MensajesC
    
    AuthC --> AuthS
    UsuariosC --> UsuariosS
    PracticantesC --> PracticantesS
    MovimientosC --> MovimientosS
    MensajesC --> MensajesS
    
    AuthS --> AuthR
    UsuariosS --> UsuariosR
    PracticantesS --> PracticantesR
    MovimientosS --> MovimientosR
    MensajesS --> MensajesR
    
    AuthR --> DB
    UsuariosR --> DB
    PracticantesR --> DB
    MovimientosR --> DB
    MensajesR --> DB
    
    DB -->|mysql2/promise| MySQL
    
    ErrorH -.->|catch errors| AuthC
    ErrorH -.->|catch errors| UsuariosC
```

### Frontend - Arquitectura

El frontend sirve archivos estáticos con JavaScript vanilla que consume la API REST:

```
frontend/
├── ingreso.html              # Página de login
├── css/
│   └── atlas.css             # Estilos globales
├── js/
│   ├── api.js                # Helper de fetch (manejo de JSON, 401, errores)
│   ├── app-common.js         # Lógica común (cargar usuario, verificar rol)
│   ├── atlas-ingreso.js      # Login
│   └── atlas-tema.js         # Selector de tema
├── administrador/
│   ├── menu.html
│   ├── alta.html
│   ├── fichas.html
│   ├── caja.html
│   └── ...
├── entrenador/
│   ├── menu.html
│   ├── ejercicios.html
│   ├── rutina.html
│   ├── asignacion.html
│   ├── agenda.html
│   ├── solicitudes.html
│   └── ...
└── practicante/
    ├── menu.html
    ├── horarios.html
    ├── rutina.html
    └── consulta.html
```

Cada página HTML:
1. Carga `api.js` y `app-common.js`
2. Verifica sesión con `app.init(rol)`
3. Hace fetch a endpoints `/api/...`
4. Renderiza con JavaScript (textContent/innerHTML escapado)
5. Maneja submit de formularios con `api.post()` sin recargar página

## Endpoints API

### Autenticación

- `POST /api/auth/login` - Iniciar sesión
- `POST /api/auth/logout` - Cerrar sesión
- `GET /api/yo` - Usuario actual

### Usuarios

- `POST /api/usuarios` - Crear usuario (admin)
- `GET /api/usuarios` - Listar usuarios
- `GET /api/usuarios/buscar?q=nombre` - Buscar usuarios
- `GET /api/usuarios/entrenadores` - Listar entrenadores

### Practicantes

- `GET /api/practicantes` - Listar practicantes
- `GET /api/practicantes/:id` - Obtener practicante
- `PUT /api/practicantes/:id/estado` - Cambiar estado (activo/inactivo)

### Movimientos (Caja)

- `POST /api/movimientos/cobro` - Registrar cobro
- `POST /api/movimientos/pago` - Registrar pago
- `GET /api/movimientos/resumen?mes=YYYY-MM` - Resumen del mes
- `GET /api/movimientos/cobros?mes=YYYY-MM` - Listar cobros
- `GET /api/movimientos/pagos?mes=YYYY-MM` - Listar pagos

### Mensajes (Chat)

- `POST /api/mensajes` - Enviar mensaje
- `GET /api/mensajes` - Listar conversaciones
- `GET /api/mensajes/:idUsuario` - Mensajes con un usuario
- `DELETE /api/mensajes/:id` - Eliminar mensaje

## Cambios de seguridad implementados

### 1. Contraseñas con bcrypt

- Todas las contraseñas nuevas se hashean con bcrypt (10 rounds)
- Las contraseñas antiguas (texto plano) se migran automáticamente en el primer login
- La comparación es case-sensitive y exacta (ya no se usa collation de MySQL)

### 2. Session secret desde .env

- El secreto de sesión ahora se configura desde variables de entorno
- Debe ser un string aleatorio largo en producción

### 3. Rate limiting

- Login: máximo 5 intentos cada 15 minutos por IP
- API general: 100 requests por minuto por IP

### 4. Autorización en chat

- Los mensajes solo se pueden leer si el usuario es participante
- Los mensajes solo se pueden eliminar por el autor
- Se verifica en cada endpoint

### 5. Sin stack traces en producción

- Los errores del servidor devuelven mensajes genéricos
- Los stack traces solo se muestran en `NODE_ENV=development`

### 6. Sin DB writes en GET

- Todos los endpoints GET son read-only
- Las operaciones de escritura están en POST/PUT/DELETE

## Scripts SQL corregidos

- **metodo_pago_cobro.sql**: Eliminado (redundante, `crear_tablas.sql` ya incluye la columna)
- **mensajes_entre_usuarios.sql**: Ahora es idempotente (verifica existencia de constraints y columnas)
- **mensajes_admin_entrenador.sql**: Usa `CREATE TABLE IF NOT EXISTS`

## Testing

Para probar la aplicación:

1. **Login**: Ir a http://localhost:3000 y probar con `admin@atlas.local` / `atlas2026`
2. **Crear entrenador**: Desde el menú de administrador, ir a "Alta" y crear un entrenador
3. **Crear practicante**: Crear un practicante asignado al entrenador
4. **Registrar cobro**: Ir a "Caja" y registrar el primer cobro del mes para el practicante
5. **Verificar cuota**: El practicante debería tener `cuota_al_dia = 1`
6. **Chat**: Enviar mensajes entre usuarios
7. **Rate limiting**: Intentar hacer login 6 veces con contraseña incorrecta y verificar el bloqueo

## Verificación Manual

1. **Crear base de datos**: `npm run crear-db`
2. **Iniciar servidor**: `npm start`
3. **Abrir navegador**: http://localhost:3000
4. **Login**: Usar admin@atlas.local / atlas2026
5. **Probar funcionalidades**:
   - Alta de usuarios (crear entrenador/practicante)
   - Registrar cobro en Caja
   - Ver resumen del mes
   - Chat entre usuarios
6. **Verificar seguridad**:
   - Intentar login con contraseña incorrecta 6 veces (debe bloquear)
   - Intentar acceder a /api/usuarios sin sesión (debe redirigir)
   - Verificar que contraseñas estén hasheadas: `SELECT LEFT(contrasena, 10) FROM atlas.USUARIO;` (debe mostrar `$2b$10$...`)

## Mapeo de Funcionalidades

Ver `MAPEO_RUTAS.md` para el mapeo completo de las 63 rutas originales a los 50+ endpoints REST.

## Notas para la Defensa

1. **Arquitectura en capas simple**: 
   - Repositories = SQL
   - Services = lógica de negocio
   - Controllers = HTTP/JSON
   - Routes = definición de endpoints

2. **Lógica consolidada**: La regla "cuota al día = tiene cobro en mes actual" antes estaba duplicada en 10+ lugares. Ahora en un solo service.

3. **Seguridad práctica**: bcrypt (hash + salt), rate limiting (5 login/15min), session secret en .env, autorización por endpoint, sin stack traces.

4. **Sin frameworks complejos**: Node.js vanilla, MySQL sin ORM, JavaScript sin React/Vue/Angular. Fácil de entender y explicar.

5. **API REST completa**: Todas las 63 rutas originales cubiertas, ver MAPEO_RUTAS.md

## Proyecto Académico

UTN Facultad Regional La Plata - 2026
