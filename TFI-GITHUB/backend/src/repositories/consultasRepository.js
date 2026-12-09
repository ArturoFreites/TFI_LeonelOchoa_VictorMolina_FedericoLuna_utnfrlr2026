/**
 * Repositorio de consultas (preguntas y respuestas)
 * Nota: en la nueva arquitectura, las consultas se manejarán a través del chat unificado (MENSAJE)
 * Este repo mantiene la tabla CONSULTA por compatibilidad, pero se recomienda usar mensajesRepository
 */
const db = require('../config/database');

async function createConsulta(idPracticante, idEntrenador, pregunta) {
  const [result] = await db.query(
    'INSERT INTO CONSULTA (id_practicante, id_entrenador, pregunta) VALUES (?, ?, ?)',
    [idPracticante, idEntrenador, pregunta]
  );
  return result.insertId;
}

async function getConsultasByEntrenador(idEntrenador) {
  const [rows] = await db.query(
    `SELECT 
      c.id_consulta,
      c.id_practicante,
      c.pregunta,
      c.respuesta,
      u.nombre as nombre_practicante
    FROM CONSULTA c
    JOIN PRACTICANTE p ON p.id_practicante = c.id_practicante
    JOIN USUARIO u ON u.id_usuario = p.id_usuario
    WHERE c.id_entrenador = ?
    ORDER BY c.id_consulta DESC`,
    [idEntrenador]
  );
  return rows;
}

async function getConsultasByPracticante(idPracticante) {
  const [rows] = await db.query(
    'SELECT id_consulta, pregunta, respuesta FROM CONSULTA WHERE id_practicante = ? ORDER BY id_consulta DESC',
    [idPracticante]
  );
  return rows;
}

async function updateRespuesta(idConsulta, respuesta) {
  const [result] = await db.query('UPDATE CONSULTA SET respuesta = ? WHERE id_consulta = ?', [
    respuesta,
    idConsulta,
  ]);
  return result.affectedRows;
}

module.exports = {
  createConsulta,
  getConsultasByEntrenador,
  getConsultasByPracticante,
  updateRespuesta,
};
