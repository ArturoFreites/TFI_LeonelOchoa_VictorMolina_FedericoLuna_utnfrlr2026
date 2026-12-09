-- Script completo de creación de base de datos Atlas
-- Ejecutar: mysql -u root -p < backend/database/crear_base.sql
-- O bien: npm run crear-db

-- Eliminar y recrear base de datos
DROP DATABASE IF EXISTS atlas;
CREATE DATABASE atlas CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish_ci;
USE atlas;

-- Tabla de usuarios (todos los roles)
CREATE TABLE USUARIO (
  id_usuario INT NOT NULL AUTO_INCREMENT,
  nombre VARCHAR(80) NOT NULL,
  correo VARCHAR(120) NOT NULL,
  contrasena VARCHAR(80) NOT NULL,
  rol ENUM('administrador', 'entrenador', 'practicante') NOT NULL,
  PRIMARY KEY (id_usuario),
  UNIQUE KEY correo_unico (correo)
);

-- Entrenadores (extiende USUARIO)
CREATE TABLE ENTRENADOR (
  id_entrenador INT NOT NULL AUTO_INCREMENT,
  id_usuario INT NOT NULL,
  PRIMARY KEY (id_entrenador),
  UNIQUE KEY usuario_entrenador (id_usuario),
  CONSTRAINT fk_entrenador_usuario
    FOREIGN KEY (id_usuario) REFERENCES USUARIO (id_usuario)
);

-- Practicantes (extiende USUARIO, asignado a un entrenador)
CREATE TABLE PRACTICANTE (
  id_practicante INT NOT NULL AUTO_INCREMENT,
  id_usuario INT NOT NULL,
  id_entrenador INT NOT NULL,
  estado ENUM('activo', 'inactivo') NOT NULL,
  cuota_al_dia TINYINT(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (id_practicante),
  UNIQUE KEY usuario_practicante (id_usuario),
  CONSTRAINT fk_practicante_usuario
    FOREIGN KEY (id_usuario) REFERENCES USUARIO (id_usuario),
  CONSTRAINT fk_practicante_entrenador
    FOREIGN KEY (id_entrenador) REFERENCES ENTRENADOR (id_entrenador)
);

-- Agenda del entrenador (turnos/horarios)
CREATE TABLE TURNO (
  id_turno INT NOT NULL AUTO_INCREMENT,
  id_entrenador INT NOT NULL,
  dia VARCHAR(12) NOT NULL,
  hora TIME NOT NULL,
  cupo INT NOT NULL,
  tipo ENUM('libre', 'con entrenador') NOT NULL,
  PRIMARY KEY (id_turno),
  CONSTRAINT fk_turno_entrenador
    FOREIGN KEY (id_entrenador) REFERENCES ENTRENADOR (id_entrenador)
);

-- Solicitudes de horarios (pendiente, aceptada, rechazada, baja_pedida)
CREATE TABLE SOLICITUD (
  id_solicitud INT NOT NULL AUTO_INCREMENT,
  id_practicante INT NOT NULL,
  id_turno INT NOT NULL,
  estado ENUM('pendiente', 'aceptada', 'rechazada', 'baja_pedida') NOT NULL DEFAULT 'pendiente',
  PRIMARY KEY (id_solicitud),
  CONSTRAINT fk_solicitud_practicante
    FOREIGN KEY (id_practicante) REFERENCES PRACTICANTE (id_practicante),
  CONSTRAINT fk_solicitud_turno
    FOREIGN KEY (id_turno) REFERENCES TURNO (id_turno)
);

-- Ejercicios (creados por entrenador o comunes con id_entrenador NULL)
CREATE TABLE EJERCICIO (
  id_ejercicio INT NOT NULL AUTO_INCREMENT,
  id_entrenador INT NULL,
  nombre VARCHAR(80) NOT NULL,
  detalle VARCHAR(255) NOT NULL,
  PRIMARY KEY (id_ejercicio),
  CONSTRAINT fk_ejercicio_entrenador
    FOREIGN KEY (id_entrenador) REFERENCES ENTRENADOR (id_entrenador)
);

-- Rutinas del entrenador
CREATE TABLE RUTINA (
  id_rutina INT NOT NULL AUTO_INCREMENT,
  id_entrenador INT NOT NULL,
  nombre VARCHAR(80) NOT NULL,
  alimentacion VARCHAR(255) NOT NULL,
  descanso_cuidado VARCHAR(255) NOT NULL,
  PRIMARY KEY (id_rutina),
  CONSTRAINT fk_rutina_entrenador
    FOREIGN KEY (id_entrenador) REFERENCES ENTRENADOR (id_entrenador)
);

-- Ejercicios de una rutina (con orden, series y repeticiones)
CREATE TABLE RUTINA_EJERCICIO (
  id_rutina INT NOT NULL,
  id_ejercicio INT NOT NULL,
  orden INT NOT NULL,
  series INT NOT NULL,
  repeticiones INT NOT NULL,
  PRIMARY KEY (id_rutina, id_ejercicio),
  CONSTRAINT fk_rutina_ejercicio_rutina
    FOREIGN KEY (id_rutina) REFERENCES RUTINA (id_rutina),
  CONSTRAINT fk_rutina_ejercicio_ejercicio
    FOREIGN KEY (id_ejercicio) REFERENCES EJERCICIO (id_ejercicio)
);

-- Asignación de rutinas a practicantes
CREATE TABLE ASIGNACION (
  id_asignacion INT NOT NULL AUTO_INCREMENT,
  id_rutina INT NOT NULL,
  id_practicante INT NOT NULL,
  PRIMARY KEY (id_asignacion),
  UNIQUE KEY rutina_practicante (id_rutina, id_practicante),
  CONSTRAINT fk_asignacion_rutina
    FOREIGN KEY (id_rutina) REFERENCES RUTINA (id_rutina),
  CONSTRAINT fk_asignacion_practicante
    FOREIGN KEY (id_practicante) REFERENCES PRACTICANTE (id_practicante)
);

-- Consultas (preguntas y respuestas practicante-entrenador)
CREATE TABLE CONSULTA (
  id_consulta INT NOT NULL AUTO_INCREMENT,
  id_practicante INT NOT NULL,
  id_entrenador INT NOT NULL,
  pregunta VARCHAR(255) NOT NULL,
  respuesta VARCHAR(255) NULL,
  fecha DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id_consulta),
  CONSTRAINT fk_consulta_practicante
    FOREIGN KEY (id_practicante) REFERENCES PRACTICANTE (id_practicante),
  CONSTRAINT fk_consulta_entrenador
    FOREIGN KEY (id_entrenador) REFERENCES ENTRENADOR (id_entrenador)
);

-- Movimientos (cobros y pagos)
CREATE TABLE MOVIMIENTO (
  id_movimiento INT NOT NULL AUTO_INCREMENT,
  id_usuario INT NOT NULL,
  id_practicante INT NULL,
  fecha DATE NOT NULL,
  concepto VARCHAR(160) NOT NULL,
  monto DECIMAL(10, 2) NOT NULL,
  metodo_pago ENUM('efectivo', 'transferencia', 'debito', 'credito', 'mercado pago') NULL,
  tipo ENUM('cobro', 'pago') NOT NULL,
  PRIMARY KEY (id_movimiento),
  CONSTRAINT fk_movimiento_usuario
    FOREIGN KEY (id_usuario) REFERENCES USUARIO (id_usuario),
  CONSTRAINT fk_movimiento_practicante
    FOREIGN KEY (id_practicante) REFERENCES PRACTICANTE (id_practicante),
  CONSTRAINT cobro_con_practicante CHECK (
    tipo = 'pago' OR id_practicante IS NOT NULL
  )
);

-- Mensajes (chat entre dos usuarios, sin importar rol)
CREATE TABLE MENSAJE (
  id_mensaje INT NOT NULL AUTO_INCREMENT,
  id_usuario_a INT NOT NULL,
  id_usuario_b INT NOT NULL,
  id_autor INT NOT NULL,
  texto VARCHAR(255) NOT NULL,
  fecha DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id_mensaje),
  CONSTRAINT fk_mensaje_usuario_a
    FOREIGN KEY (id_usuario_a) REFERENCES USUARIO (id_usuario),
  CONSTRAINT fk_mensaje_usuario_b
    FOREIGN KEY (id_usuario_b) REFERENCES USUARIO (id_usuario),
  CONSTRAINT fk_mensaje_autor
    FOREIGN KEY (id_autor) REFERENCES USUARIO (id_usuario),
  CONSTRAINT mensaje_par_distinto CHECK (id_usuario_a < id_usuario_b)
);

-- Recuperación de días (opcional, para cambios de horario)
CREATE TABLE IF NOT EXISTS RECUPERACION (
  id_recuperacion INT NOT NULL AUTO_INCREMENT,
  id_practicante INT NOT NULL,
  id_turno INT NOT NULL,
  id_turno_recuperacion INT NOT NULL,
  fecha DATE NOT NULL,
  motivo VARCHAR(255) NOT NULL,
  PRIMARY KEY (id_recuperacion),
  UNIQUE KEY un_dia (id_practicante, id_turno, fecha),
  CONSTRAINT fk_recuperacion_practicante
    FOREIGN KEY (id_practicante) REFERENCES PRACTICANTE (id_practicante),
  CONSTRAINT fk_recuperacion_turno
    FOREIGN KEY (id_turno) REFERENCES TURNO (id_turno),
  CONSTRAINT fk_recuperacion_nueva
    FOREIGN KEY (id_turno_recuperacion) REFERENCES TURNO (id_turno)
);

-- Registro de entrenamiento (opcional)
CREATE TABLE IF NOT EXISTS REGISTRO (
  id_registro INT NOT NULL AUTO_INCREMENT,
  id_practicante INT NOT NULL,
  fecha DATE NOT NULL,
  rutina VARCHAR(80) NOT NULL,
  ejercicio VARCHAR(80) NOT NULL,
  orden INT NOT NULL,
  series INT NOT NULL,
  repeticiones INT NOT NULL,
  PRIMARY KEY (id_registro),
  CONSTRAINT fk_registro_practicante
    FOREIGN KEY (id_practicante) REFERENCES PRACTICANTE (id_practicante)
);

-- Nota: Las contraseñas se insertan ya hasheadas mediante el script de Node
-- Ver backend/database/seed.js y ejecutar: npm run crear-db
