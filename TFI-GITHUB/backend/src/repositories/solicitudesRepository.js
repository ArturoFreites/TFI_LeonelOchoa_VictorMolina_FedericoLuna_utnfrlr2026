/**
 * Repositorio de solicitudes de horarios
 */
const db = require('../config/database');

async function createSolicitud(idPracticante, idTurno, estado = 'pendiente') {
  const [result] = await db.query(
    'INSERT INTO SOLICITUD (id_practicante, id_turno, estado) VALUES (?, ?, ?)',
    [idPracticante, idTurno, estado]
  );
  return result.insertId;
}

async function getSolicitudById(idSolicitud) {
  const [rows] = await db.query(
    `SELECT 
      s.id_solicitud,
      s.id_practicante,
      s.id_turno,
      s.estado,
      t.id_entrenador,
      t.dia,
      t.hora
    FROM SOLICITUD s
    JOIN TURNO t ON t.id_turno = s.id_turno
    WHERE s.id_solicitud = ?`,
    [idSolicitud]
  );
  return rows[0] || null;
}

async function getSolicitudesByEntrenador(idEntrenador, estado = null) {
  let query = `
    SELECT 
      s.id_solicitud,
      s.id_practicante,
      s.id_turno,
      s.estado,
      t.dia,
      TIME_FORMAT(t.hora, '%H:%i') AS hora,
      t.tipo,
      u.nombre as nombre,
      u.nombre as nombre_practicante
    FROM SOLICITUD s
    JOIN TURNO t ON t.id_turno = s.id_turno
    JOIN PRACTICANTE p ON p.id_practicante = s.id_practicante
    JOIN USUARIO u ON u.id_usuario = p.id_usuario
    WHERE t.id_entrenador = ?
  `;
  const params = [idEntrenador];
  if (estado) {
    query += ' AND s.estado = ?';
    params.push(estado);
  }
  query += ' ORDER BY s.id_solicitud DESC';
  const [rows] = await db.query(query, params);
  return rows;
}

async function getSolicitudesByPracticante(idPracticante, estado = null) {
  let query = `
    SELECT 
      s.id_solicitud,
      s.id_turno,
      s.estado,
      t.dia,
      TIME_FORMAT(t.hora, '%H:%i') AS hora,
      t.tipo,
      u.nombre AS entrenador
    FROM SOLICITUD s
    JOIN TURNO t ON t.id_turno = s.id_turno
    JOIN ENTRENADOR e ON e.id_entrenador = t.id_entrenador
    JOIN USUARIO u ON u.id_usuario = e.id_usuario
    WHERE s.id_practicante = ?
  `;
  const params = [idPracticante];
  if (estado) {
    query += ' AND s.estado = ?';
    params.push(estado);
  }
  query += ' ORDER BY s.id_solicitud DESC';
  const [rows] = await db.query(query, params);
  return rows;
}

async function updateEstadoSolicitud(idSolicitud, estado) {
  const [result] = await db.query('UPDATE SOLICITUD SET estado = ? WHERE id_solicitud = ?', [
    estado,
    idSolicitud,
  ]);
  return result.affectedRows;
}

async function deleteSolicitud(idSolicitud) {
  const [result] = await db.query('DELETE FROM SOLICITUD WHERE id_solicitud = ?', [idSolicitud]);
  return result.affectedRows;
}

/**
 * Verifica si un practicante ya tiene una solicitud pendiente o aceptada en un turno
 */
async function tieneSolicitudEnTurno(idPracticante, idTurno) {
  const [rows] = await db.query(
    "SELECT COUNT(*) as total FROM SOLICITUD WHERE id_practicante = ? AND id_turno = ? AND estado IN ('pendiente', 'aceptada')",
    [idPracticante, idTurno]
  );
  return rows[0].total > 0;
}

module.exports = {
  createSolicitud,
  getSolicitudById,
  getSolicitudesByEntrenador,
  getSolicitudesByPracticante,
  updateEstadoSolicitud,
  deleteSolicitud,
  tieneSolicitudEnTurno,
};
