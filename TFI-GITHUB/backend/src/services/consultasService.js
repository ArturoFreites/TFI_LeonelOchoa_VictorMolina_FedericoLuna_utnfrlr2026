/**
 * Servicio de consultas (preguntas/respuestas practicante-entrenador)
 * Nota: Las consultas también se manejan a través del chat unificado
 */
const consultasRepository = require('../repositories/consultasRepository');
const practicantesRepository = require('../repositories/practicantesRepository');
const entrenadoresRepository = require('../repositories/entrenadoresRepository');

/**
 * Crea una consulta (practicante)
 */
async function crearConsulta(idPracticante, pregunta) {
  if (!pregunta || pregunta.length > 255) {
    throw new Error('La pregunta debe contener entre 1 y 255 caracteres');
  }

  const practicante = await practicantesRepository.getPracticanteById(idPracticante);
  if (!practicante) {
    throw new Error('Practicante no encontrado');
  }

  const idConsulta = await consultasRepository.createConsulta(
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
  const entrenador = await entrenadoresRepository.getEntrenadorByUsuarioId(idUsuario);
  if (!entrenador) {
    throw new Error('Esta sesión no tiene entrenador');
  }
  return await consultasRepository.getConsultasByEntrenador(entrenador.id_entrenador);
}

/**
 * Lista consultas del practicante
 */
async function listarConsultasPracticante(idPracticante) {
  return await consultasRepository.getConsultasByPracticante(idPracticante);
}

/**
 * Responde una consulta (entrenador)
 */
async function responderConsulta(idConsulta, respuesta) {
  if (!respuesta || respuesta.length > 255) {
    throw new Error('La respuesta debe contener entre 1 y 255 caracteres');
  }

  await consultasRepository.updateRespuesta(idConsulta, respuesta.trim());
  return { success: true };
}

module.exports = {
  crearConsulta,
  listarConsultasEntrenador,
  listarConsultasPracticante,
  responderConsulta,
};
