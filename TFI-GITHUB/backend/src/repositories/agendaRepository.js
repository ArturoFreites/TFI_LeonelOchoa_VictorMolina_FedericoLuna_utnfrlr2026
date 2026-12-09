/**
 * Repositorio de agenda (turnos del entrenador)
 */
const db = require('../config/database');

async function createTurno(idEntrenador, dia, hora, cupo, tipo) {
  const [result] = await db.query(
    'INSERT INTO TURNO (id_entrenador, dia, hora, cupo, tipo) VALUES (?, ?, ?, ?, ?)',
    [idEntrenador, dia, hora, cupo, tipo]
  );
  return result.insertId;
}

async function getTurnosByEntrenador(idEntrenador) {
  const [rows] = await db.query(
    'SELECT id_turno, dia, hora, cupo, tipo FROM TURNO WHERE id_entrenador = ? ORDER BY FIELD(dia, "lunes", "martes", "miercoles", "jueves", "viernes", "sabado", "domingo"), hora',
    [idEntrenador]
  );
  return rows;
}

async function getTurnosByDia(idEntrenador, dia) {
  const [rows] = await db.query(
    'SELECT id_turno, hora, cupo, tipo FROM TURNO WHERE id_entrenador = ? AND dia = ? ORDER BY hora',
    [idEntrenador, dia]
  );
  return rows;
}

async function getTurnoById(idTurno) {
  const [rows] = await db.query(
    'SELECT id_turno, id_entrenador, dia, hora, cupo, tipo FROM TURNO WHERE id_turno = ?',
    [idTurno]
  );
  return rows[0] || null;
}

async function deleteTurno(idTurno) {
  const [result] = await db.query('DELETE FROM TURNO WHERE id_turno = ?', [idTurno]);
  return result.affectedRows;
}

/**
 * Cuenta las solicitudes aceptadas o con baja_pedida en un turno (ocupación)
 */
async function getOcupacionTurno(idTurno) {
  const [rows] = await db.query(
    "SELECT COUNT(*) as ocupados FROM SOLICITUD WHERE id_turno = ? AND estado IN ('aceptada', 'baja_pedida')",
    [idTurno]
  );
  return rows[0].ocupados;
}

module.exports = {
  createTurno,
  getTurnosByEntrenador,
  getTurnosByDia,
  getTurnoById,
  deleteTurno,
  getOcupacionTurno,
};
