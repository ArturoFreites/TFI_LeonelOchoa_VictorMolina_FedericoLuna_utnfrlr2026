/**
 * Servicio de ejercicios
 */
const ejerciciosRepository = require('../repositories/ejerciciosRepository');
const entrenadoresRepository = require('../repositories/entrenadoresRepository');

/**
 * Crea un ejercicio
 */
async function crearEjercicio(idEntrenador, nombre, detalle) {
  const nombreLimpio = String(nombre || '').trim();
  const detalleLimpio = String(detalle || '').trim();
  if (nombreLimpio === '' || nombreLimpio.length > 80 || detalleLimpio === '' || detalleLimpio.length > 255) {
    throw new Error('Faltan nombre o detalle.');
  }

  if (!idEntrenador) {
    throw new Error('Esta sesión no tiene entrenador.');
  }

  const idEjercicio = await ejerciciosRepository.createEjercicio(
    idEntrenador,
    nombreLimpio,
    detalleLimpio
  );
  return { idEjercicio };
}

/**
 * Lista ejercicios del entrenador (incluye comunes)
 */
async function listarEjercicios(idEntrenador, comunes) {
  if (!idEntrenador) {
    throw new Error('Esta sesión no tiene entrenador.');
  }
  return await ejerciciosRepository.getEjerciciosByEntrenador(idEntrenador, comunes);
}

module.exports = {
  crearEjercicio,
  listarEjercicios,
};
