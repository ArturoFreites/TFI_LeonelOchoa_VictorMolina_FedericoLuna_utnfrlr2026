/**
 * Modelo de consultas (preguntas y respuestas) — acceso a datos y lógica de negocio.
 * Nota: en la nueva arquitectura, las consultas también se manejan a través del chat unificado (MENSAJE).
 */
const db = require('../config/database');
const practicantesModel = require('./practicantesModel');
const entrenadoresModel = require('./entrenadoresModel');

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

/**
 * Crea una consulta (practicante)
 */
async function crearConsulta(idPracticante, pregunta) {
  if (!pregunta || pregunta.length > 255) {
    throw new Error('La pregunta debe contener entre 1 y 255 caracteres');
  }

  const practicante = await practicantesModel.getPracticanteById(idPracticante);
  if (!practicante) {
    throw new Error('Practicante no encontrado');
  }

  const idConsulta = await createConsulta(
    idPracticante,
    practicante.id_entrenador,
    pregunta.trim()
  );
  return { idConsulta };
}

/**
 * Lista consultas del entrenador
 */
async function listarConsultasEntrenador(idUsuario) {
  const entrenador = await entrenadoresModel.getEntrenadorByUsuarioId(idUsuario);
  if (!entrenador) {
    throw new Error('Esta sesión no tiene entrenador');
  }
  return await getConsultasByEntrenador(entrenador.id_entrenador);
}

/**
 * Lista consultas del practicante
 */
async function listarConsultasPracticante(idPracticante) {
  return await getConsultasByPracticante(idPracticante);
}

/**
 * Responde una consulta (entrenador)
 */
async function responderConsulta(idConsulta, respuesta) {
  if (!respuesta || respuesta.length > 255) {
    throw new Error('La respuesta debe contener entre 1 y 255 caracteres');
  }

  await updateRespuesta(idConsulta, respuesta.trim());
  return { success: true };
}

module.exports = {
  createConsulta,
  getConsultasByEntrenador,
  getConsultasByPracticante,
  updateRespuesta,
  crearConsulta,
  listarConsultasEntrenador,
  listarConsultasPracticante,
  responderConsulta,
};
