/**
 * Servicio de ejercicios
 */
const ejerciciosRepository = require('../repositories/ejerciciosRepository');
const entrenadoresRepository = require('../repositories/entrenadoresRepository');

/**
 * Crea un ejercicio
 */
async function crearEjercicio(idEntrenador, nombre, detalle) {
  if (!nombre || nombre.length > 80) {
    throw new Error('El nombre es obligatorio y no puede superar 80 caracteres');
  }
  if (!detalle || detalle.length > 255) {
    throw new Error('El detalle es obligatorio y no puede superar 255 caracteres');
  }

  if (!idEntrenador) {
    throw new Error('Esta sesión no tiene entrenador');
  }

  const idEjercicio = await ejerciciosRepository.createEjercicio(
    idEntrenador,
    nombre.trim(),
    detalle.trim()
  );
  return { idEjercicio };
}

/**
 * Lista ejercicios del entrenador (incluye comunes)
 */
async function listarEjercicios(idEntrenador) {
  if (!idEntrenador) {
    throw new Error('Esta sesión no tiene entrenador');
  }
  return await ejerciciosRepository.getEjerciciosByEntrenador(idEntrenador);
}

module.exports = {
  crearEjercicio,
  listarEjercicios,
};
