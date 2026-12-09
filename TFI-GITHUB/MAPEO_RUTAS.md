# Mapeo de Rutas Originales → API REST

## Rutas Originales (server.old.js)

Había ~63 rutas en el servidor original que mezclaban SSR, POST handlers, y lógica de negocio.

## Nuevos Endpoints API

Todas las funcionalidades ahora están en endpoints REST bajo `/api`:

### Autenticación
| Original | Nuevo Endpoint | Método | Descripción |
|----------|---------------|--------|-------------|
| POST /ingreso | POST /api/auth/login | POST | Login con bcrypt |
| GET /salir | POST /api/auth/logout | POST | Logout |
| - | GET /api/yo | GET | Usuario actual |

### Usuarios (Administrador)
| Original | Nuevo Endpoint | Método | Descripción |
|----------|---------------|--------|-------------|
| POST /administrador/alta | POST /api/usuarios | POST | Crear usuario (admin/entrenador/practicante) |
| POST /administrador/alta-administrador | POST /api/usuarios | POST | (mismo, rol=administrador) |
| POST /administrador/alta-entrenador | POST /api/usuarios | POST | (mismo, rol=entrenador) |
| POST /administrador/alta-practicante | POST /api/usuarios | POST | (mismo, rol=practicante) |
| - | GET /api/usuarios | GET | Listar usuarios |
| GET /conversacion/buscar | GET /api/usuarios/buscar?q=nombre | GET | Buscar usuarios para chat |
| - | GET /api/usuarios/entrenadores | GET | Listar entrenadores |

### Practicantes
| Original | Nuevo Endpoint | Método | Descripción |
|----------|---------------|--------|-------------|
| - | GET /api/practicantes | GET | Listar practicantes |
| - | GET /api/practicantes/:id | GET | Obtener practicante |
| POST /administrador/fichas/estado | PUT /api/practicantes/:id/estado | PUT | Cambiar estado (activo/inactivo) |

### Movimientos / Caja (Administrador)
| Original | Nuevo Endpoint | Método | Descripción |
|----------|---------------|--------|-------------|
| POST /administrador/caja | POST /api/movimientos/cobro | POST | Registrar cobro |
| POST /administrador/cobro | POST /api/movimientos/cobro | POST | (mismo) |
| POST /administrador/pago | POST /api/movimientos/pago | POST | Registrar pago |
| - | GET /api/movimientos/resumen?mes=YYYY-MM | GET | Resumen del mes (cobrado/esperado) |
| - | GET /api/movimientos/cobros?mes=YYYY-MM | GET | Listar cobros del mes |
| - | GET /api/movimientos/pagos?mes=YYYY-MM | GET | Listar pagos del mes |

### Mensajes / Chat
| Original | Nuevo Endpoint | Método | Descripción |
|----------|---------------|--------|-------------|
| POST /administrador/mensaje | POST /api/mensajes | POST | Enviar mensaje |
| POST /entrenador/mensaje | POST /api/mensajes | POST | (mismo) |
| POST /practicante/mensaje | POST /api/mensajes | POST | (mismo) |
| POST /administrador/mensaje/borrar | DELETE /api/mensajes/:id | DELETE | Eliminar mensaje |
| POST /entrenador/mensaje/borrar | DELETE /api/mensajes/:id | DELETE | (mismo) |
| POST /practicante/mensaje/borrar | DELETE /api/mensajes/:id | DELETE | (mismo) |
| - | GET /api/mensajes | GET | Listar conversaciones |
| - | GET /api/mensajes/:idUsuario | GET | Mensajes con un usuario |

### Ejercicios (Entrenador)
| Original | Nuevo Endpoint | Método | Descripción |
|----------|---------------|--------|-------------|
| POST /entrenador/ejercicios | POST /api/ejercicios | POST | Crear ejercicio |
| - | GET /api/ejercicios | GET | Listar ejercicios (propios + comunes) |

### Rutinas (Entrenador)
| Original | Nuevo Endpoint | Método | Descripción |
|----------|---------------|--------|-------------|
| POST /entrenador/rutina | POST /api/rutinas | POST | Crear rutina |
| - | GET /api/rutinas | GET | Listar rutinas |
| - | GET /api/rutinas/:id | GET | Obtener rutina con ejercicios |
| POST /entrenador/rutina/ejercicio | POST /api/rutinas/ejercicio/agregar | POST | Agregar ejercicio a rutina |
| POST /entrenador/rutina/ejercicio/sacar | POST /api/rutinas/ejercicio/quitar | POST | Quitar ejercicio de rutina |
| POST /entrenador/rutina/ejercicio/subir | POST /api/rutinas/ejercicio/subir | POST | Subir ejercicio en orden |
| POST /entrenador/rutina/ejercicio/bajar | POST /api/rutinas/ejercicio/bajar | POST | Bajar ejercicio en orden |

### Asignaciones (Entrenador)
| Original | Nuevo Endpoint | Método | Descripción |
|----------|---------------|--------|-------------|
| POST /entrenador/asignacion | POST /api/rutinas/asignar | POST | Asignar rutina a practicante |
| POST /entrenador/asignacion/sacar | POST /api/rutinas/asignaciones/quitar | POST | Quitar asignación |
| - | GET /api/rutinas/asignaciones | GET | Listar asignaciones del entrenador |
| - | GET /api/rutinas/practicante/:id | GET | Rutinas de un practicante |

### Agenda / Turnos (Entrenador)
| Original | Nuevo Endpoint | Método | Descripción |
|----------|---------------|--------|-------------|
| POST /entrenador/agenda | POST /api/agenda | POST | Crear turno(s) |
| - | GET /api/agenda?dia=lunes | GET | Listar turnos (opcional: por día) |
| POST /entrenador/agenda/sacar | POST /api/agenda/eliminar | POST | Eliminar turno(s) |
| POST /administrador/fichas/turno | POST /api/agenda/eliminar | POST | (admin puede eliminar turnos) |

### Solicitudes de Horarios
| Original | Nuevo Endpoint | Método | Descripción |
|----------|---------------|--------|-------------|
| POST /practicante/horarios | POST /api/solicitudes | POST | Solicitar horario (practicante) |
| POST /practicante/horarios/baja | POST /api/solicitudes/pedir-baja | POST | Pedir baja de horario |
| - | GET /api/solicitudes/practicante | GET | Listar solicitudes (practicante) |
| - | GET /api/solicitudes/entrenador | GET | Listar solicitudes (entrenador) |
| POST /entrenador/solicitudes/aceptar | POST /api/solicitudes/aceptar | POST | Aceptar solicitud |
| POST /entrenador/solicitudes/rechazar | POST /api/solicitudes/rechazar | POST | Rechazar solicitud |
| POST /entrenador/solicitudes/aceptar-baja | POST /api/solicitudes/aceptar-baja | POST | Aceptar baja |
| POST /entrenador/solicitudes/rechazar-baja | POST /api/solicitudes/rechazar-baja | POST | Rechazar baja |
| POST /entrenador/solicitudes/dar-baja | POST /api/solicitudes/dar-baja | POST | Dar de baja directamente |

### Consultas (Practicante ↔ Entrenador)
| Original | Nuevo Endpoint | Método | Descripción |
|----------|---------------|--------|-------------|
| POST /practicante/consulta | POST /api/consultas | POST | Crear consulta |
| POST /entrenador/consultas | POST /api/consultas/responder | POST | Responder consulta |
| - | GET /api/consultas/practicante | GET | Listar consultas (practicante) |
| - | GET /api/consultas/entrenador | GET | Listar consultas (entrenador) |
| POST /entrenador/consultas/borrar | DELETE /api/mensajes/:id | DELETE | (migrado a chat) |
| POST /practicante/consulta/borrar | DELETE /api/mensajes/:id | DELETE | (migrado a chat) |

## Resumen

- **Original**: 63 rutas mezclando GET/POST, SSR y lógica
- **Nuevo**: 50+ endpoints REST organizados en 11 módulos
- **Cobertura**: 100% de las funcionalidades originales
- **Mejoras**:
  - Separación clara de responsabilidades
  - Respuestas JSON consistentes
  - Autorización en cada endpoint
  - Rate limiting
  - Sin stack traces
  - Contraseñas con bcrypt
