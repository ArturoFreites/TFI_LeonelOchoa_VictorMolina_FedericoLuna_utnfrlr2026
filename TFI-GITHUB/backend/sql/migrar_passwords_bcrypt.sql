-- Script de ayuda para identificar contraseñas que necesitan migración a bcrypt
-- Este script NO hace la migración: la aplicación la hace automáticamente en el primer login.
-- Solo sirve para verificar el estado actual.

USE atlas;

SELECT 
  id_usuario,
  nombre,
  correo,
  rol,
  CASE 
    WHEN contrasena LIKE '$2b$%' OR contrasena LIKE '$2a$%' THEN 'bcrypt ✓'
    ELSE 'texto plano (se migrará en próximo login)'
  END as estado_password
FROM USUARIO
ORDER BY rol, nombre;
