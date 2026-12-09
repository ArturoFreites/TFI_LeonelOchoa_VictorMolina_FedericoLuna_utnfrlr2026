/**
 * Repositorio de practicantes
 */
const db = require('../config/database');

/**
 * Crea un nuevo practicante
 */
async function createPracticante(idUsuario, idEntrenador, estado = 'activo') {
  const [result] = await db.query(
    'INSERT INTO PRACTICANTE (id_usuario, id_entrenador, estado) VALUES (?, ?, ?)',
    [idUsuario, idEntrenador, estado]
  );
  return result.insertId;
}

/**
 * Lista todos los practicantes con su información
 */
async function listarPracticantes() {
  const [rows] = await db.query(`
    SELECT 
      p.id_practicante, 
      p.id_usuario, 
      p.id_entrenador, 
      p.estado, 
      p.cuota_al_dia,
      u.nombre, 
      u.correo,
      e_usuario.nombre as nombre_entrenador,
      (SELECT GROUP_CONCAT(CONCAT(t.dia, ' ', TIME_FORMAT(t.hora, '%H:%i')) ORDER BY t.dia, t.hora SEPARATOR ' · ')
        FROM SOLICITUD s JOIN TURNO t ON t.id_turno = s.id_turno
        WHERE s.id_practicante = p.id_practicante AND s.estado IN ('aceptada', 'baja_pedida')) AS turnos
    FROM PRACTICANTE p 
    JOIN USUARIO u ON u.id_usuario = p.id_usuario
    JOIN ENTRENADOR e ON e.id_entrenador = p.id_entrenador
    JOIN USUARIO e_usuario ON e_usuario.id_usuario = e.id_usuario
    ORDER BY u.nombre
  `);
  return rows;
}

/**
 * Obtiene un practicante por su ID
 */
async function getPracticanteById(idPracticante) {
  const [rows] = await db.query(
    `SELECT 
      p.id_practicante, 
      p.id_usuario, 
      p.id_entrenador, 
      p.estado, 
      p.cuota_al_dia,
      u.nombre, 
      u.correo
    FROM PRACTICANTE p 
    JOIN USUARIO u ON u.id_usuario = p.id_usuario 
    WHERE p.id_practicante = ?`,
    [idPracticante]
  );
  return rows[0] || null;
}

/**
 * Obtiene el practicante por id_usuario
 */
async function getPracticanteByUsuarioId(idUsuario) {
  const [rows] = await db.query(
    'SELECT id_practicante, id_entrenador, estado, cuota_al_dia FROM PRACTICANTE WHERE id_usuario = ?',
    [idUsuario]
  );
  return rows[0] || null;
}

/**
 * Actualiza el estado de un practicante
 */
async function updateEstado(idPracticante, estado) {
  const [result] = await db.query('UPDATE PRACTICANTE SET estado = ? WHERE id_practicante = ?', [
    estado,
    idPracticante,
  ]);
  return result.affectedRows;
}

/**
 * Actualiza la bandera de cuota_al_dia
 */
async function updateCuotaAlDia(idPracticante, cuotaAlDia) {
  await db.query('UPDATE PRACTICANTE SET cuota_al_dia = ? WHERE id_practicante = ?', [
    cuotaAlDia ? 1 : 0,
    idPracticante,
  ]);
}

/**
 * Obtiene los practicantes de un entrenador específico
 */
async function getPracticantesByEntrenador(idEntrenador) {
  const [rows] = await db.query(
    `SELECT 
      p.id_practicante, 
      p.estado, 
      p.cuota_al_dia,
      u.nombre, 
      u.correo
    FROM PRACTICANTE p 
    JOIN USUARIO u ON u.id_usuario = p.id_usuario 
    WHERE p.id_entrenador = ?
    ORDER BY u.nombre`,
    [idEntrenador]
  );
  return rows;
}

module.exports = {
  createPracticante,
  listarPracticantes,
  getPracticanteById,
  getPracticanteByUsuarioId,
  updateEstado,
  updateCuotaAlDia,
  getPracticantesByEntrenador,
};
