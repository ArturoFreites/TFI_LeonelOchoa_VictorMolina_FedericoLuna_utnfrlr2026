-- La conversación queda entre dos usuarios, sin importar el rol.
-- No es la consulta del practicante: esa sigue en CONSULTA.
-- Este script se corre una vez. Si la tabla ya tiene el par de usuarios, no hay que volver a correrlo.
-- Solo ejecutar si se migra desde una versión anterior con estructura vieja.

USE atlas;

-- Saca las claves viejas solo si existen. El mensaje pasa a unir dos filas de USUARIO.
SET @fk1_exists = (SELECT COUNT(*) FROM information_schema.TABLE_CONSTRAINTS 
  WHERE TABLE_SCHEMA = 'atlas' AND TABLE_NAME = 'MENSAJE' AND CONSTRAINT_NAME = 'fk_mensaje_administrador');
SET @fk2_exists = (SELECT COUNT(*) FROM information_schema.TABLE_CONSTRAINTS 
  WHERE TABLE_SCHEMA = 'atlas' AND TABLE_NAME = 'MENSAJE' AND CONSTRAINT_NAME = 'fk_mensaje_entrenador');

SET @drop_fk1 = IF(@fk1_exists > 0, 'ALTER TABLE MENSAJE DROP FOREIGN KEY fk_mensaje_administrador', 'SELECT 1');
SET @drop_fk2 = IF(@fk2_exists > 0, 'ALTER TABLE MENSAJE DROP FOREIGN KEY fk_mensaje_entrenador', 'SELECT 1');

PREPARE stmt1 FROM @drop_fk1;
EXECUTE stmt1;
DEALLOCATE PREPARE stmt1;

PREPARE stmt2 FROM @drop_fk2;
EXECUTE stmt2;
DEALLOCATE PREPARE stmt2;

-- Agregar columnas solo si no existen
SET @col_a_exists = (SELECT COUNT(*) FROM information_schema.COLUMNS 
  WHERE TABLE_SCHEMA = 'atlas' AND TABLE_NAME = 'MENSAJE' AND COLUMN_NAME = 'id_usuario_a');
SET @col_b_exists = (SELECT COUNT(*) FROM information_schema.COLUMNS 
  WHERE TABLE_SCHEMA = 'atlas' AND TABLE_NAME = 'MENSAJE' AND COLUMN_NAME = 'id_usuario_b');

SET @add_cols = IF(@col_a_exists = 0, 
  'ALTER TABLE MENSAJE ADD COLUMN id_usuario_a INT NULL AFTER id_mensaje, ADD COLUMN id_usuario_b INT NULL AFTER id_usuario_a', 
  'SELECT 1');

PREPARE stmt FROM @add_cols;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Pasa los mensajes ya guardados: el administrador y el usuario del entrenador.
UPDATE MENSAJE m
JOIN ENTRENADOR e ON e.id_entrenador = m.id_entrenador
SET
  m.id_usuario_a = LEAST(m.id_administrador, e.id_usuario),
  m.id_usuario_b = GREATEST(m.id_administrador, e.id_usuario);

ALTER TABLE MENSAJE
  DROP COLUMN id_administrador,
  DROP COLUMN id_entrenador;

ALTER TABLE MENSAJE
  MODIFY id_usuario_a INT NOT NULL,
  MODIFY id_usuario_b INT NOT NULL;

ALTER TABLE MENSAJE
  ADD CONSTRAINT fk_mensaje_usuario_a
    FOREIGN KEY (id_usuario_a) REFERENCES USUARIO (id_usuario),
  ADD CONSTRAINT fk_mensaje_usuario_b
    FOREIGN KEY (id_usuario_b) REFERENCES USUARIO (id_usuario),
  ADD CONSTRAINT mensaje_par_distinto CHECK (id_usuario_a < id_usuario_b);
