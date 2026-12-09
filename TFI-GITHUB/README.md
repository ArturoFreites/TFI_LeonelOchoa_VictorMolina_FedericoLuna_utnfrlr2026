# Atlas - Gimnasio de Levantamiento Libre

Sistema de gestión para gimnasios, con roles de administrador, entrenador y practicante.

**Proyecto final** - UTN FRLP 2026

**Autores:**
- Leonel Ochoa
- Víctor Molina
- Federico Luna

## Stack Tecnológico

- **Backend**: Node.js + Express 5
- **Base de datos**: MySQL 8.0 / MariaDB 10.5+
- **Sesiones**: express-session
- **Seguridad**: bcrypt para contraseñas, express-rate-limit para prevenir fuerza bruta
- **Frontend**: HTML5, CSS3, JavaScript vanilla (sin frameworks)

## Requisitos

- Node.js 18+ 
- MySQL 8.0+ o MariaDB 10.5+
- npm 8+

## Instalación

### 1. Clonar el repositorio

```bash
git clone <url-del-repo>
cd TFI-GITHUB
```

### 2. Instalar dependencias

```bash
cd backend
npm install
```

### 3. Configurar variables de entorno

Crear archivo `.env` en la carpeta `backend/` basándose en `.env.example`:

```bash
cp .env.example .env
```

Editar `.env` y configurar:

```
PORT=3000
NODE_ENV=development

DB_HOST=localhost
DB_USER=root
DB_PASSWORD=tu_password_mysql
DB_NAME=atlas

SESSION_SECRET=un-secreto-aleatorio-largo-y-seguro-cambiar-en-produccion
```

**Importante**: En producción, cambiar `SESSION_SECRET` por un string aleatorio largo.

### 4. Configurar base de datos

Ejecutar los scripts SQL en orden:

```bash
mysql -u root -p < backend/sql/crear_tablas.sql
mysql -u root -p < backend/sql/ejercicios_comunes.sql
mysql -u root -p < backend/sql/mensajes_admin_entrenador.sql
mysql -u root -p < backend/sql/recuperacion_dia.sql
mysql -u root -p < backend/sql/registro_semana.sql
```

Verificar que las tablas se crearon:

```bash
mysql -u root -p atlas -e "SHOW TABLES;"
```

### 5. Verificar estado de contraseñas (opcional)

```bash
mysql -u root -p atlas < backend/sql/migrar_passwords_bcrypt.sql
```

Este script muestra qué usuarios tienen contraseñas en bcrypt y cuáles en texto plano. Las contraseñas en texto plano se migran automáticamente en el primer login.

## Ejecución

Desde la carpeta `backend/`:

```bash
npm start
```

La aplicación estará disponible en: http://localhost:3000

## Usuarios de demostración

Tras ejecutar `crear_tablas.sql`, existe un usuario administrador por defecto:

- **Email**: admin@atlas.local
- **Contraseña**: atlas2026
- **Rol**: administrador

Desde este usuario se pueden crear entrenadores y practicantes.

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

## Estado del proyecto

### Completado ✅

- Arquitectura backend en capas (config, middlewares, repositories, services, controllers, routes)
- API REST completa bajo `/api`
- Autenticación con bcrypt y migración automática de contraseñas
- Rate limiting en login y API
- Autorización por roles
- Autorización en chat (solo participantes)
- Manejo centralizado de errores sin stack traces
- Scripts SQL corregidos e idempotentes
- Helper de API para frontend (`api.js`, `app-common.js`)
- Login funcional con la nueva API

### En progreso / A completar 🚧

- **Frontend**: Las páginas HTML principales están, pero la mayoría aún usa el sistema viejo de server-side rendering. Se debe:
  1. Convertir cada HTML a contenedor vacío (quitar el PHP-like template del backend)
  2. Crear módulos JS por página que hagan fetch a `/api/...` y rendericen con `textContent`/`innerHTML` escapado
  3. Interceptar submit de formularios para usar `api.post()` sin reload
  4. El patrón está demostrado en `ingreso.html` + `atlas-ingreso.js`, replicar en las demás páginas

## Notas para la defensa

1. **Separación de responsabilidades**: Cada capa tiene una función clara. Los repositories solo hacen SQL, los services tienen la lógica de negocio, los controllers manejan HTTP.

2. **Regla de cuota consolidada**: La lógica "un practicante está al día si tiene un cobro > 0 en el mes actual" ahora está en `practicantesService.actualizarCuotaAlDia()`. Se llama después de cada cobro. Ya no está duplicada en múltiples queries.

3. **Simplicidad**: Se evitó usar ORMs, TypeScript, hexagonal architecture, DTOs innecesarios, etc. Es código Node.js estándar, fácil de entender para estudiantes.

4. **Seguridad**: bcrypt, rate limiting, secrets en .env, sin stack traces, autorización en cada endpoint sensible.

5. **Frontend pragmático**: Se mantiene vanilla JS sin frameworks. El patrón es simple: fetch + render + escape. Se puede demostrar con las páginas migradas y explicar que el resto sigue el mismo patrón.

## Licencia

Proyecto académico - UTN FRLP 2026
