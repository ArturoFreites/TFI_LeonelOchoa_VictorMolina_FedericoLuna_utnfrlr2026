/**
 * Servicio de ejercicios
 */
const ejerciciosRepository = require('../repositories/ejerciciosRepository');
const entrenadoresRepository = require('../repositories/entrenadoresRepository');

/**
 * Crea un ejercicio
 */
async function crearEjercicio(idUsuario, nombre, detalle) {
  if (!nombre || nombre.length > 80) {
    throw new Error('El nombre es obligatorio y no puede superar 80 caracteres');
  }
  if (!detalle || detalle.length > 255) {
    throw new Error('El detalle es obligatorio y no puede superar 255 caracteres');
  }

  const entrenador = await entrenadoresRepository.getEntrenadorByUsuarioId(idUsuario);
  if (!entrenador) {
    throw new Error('Esta sesión no tiene entrenador');
  }

  const idEjercicio = await ejerciciosRepository.createEjercicio(
    entrenador.id_entrenador,
    nombre.trim(),
    detalle.trim()
  );
  return { idEjercicio };
}

/**
 * Lista ejercicios del entrenador (incluye comunes)
 */
async function listarEjercicios(idUsuario) {
  const entrenador = await entrenadoresRepository.getEntrenadorByUsuarioId(idUsuario);
  if (!entrenador) {
    throw new Error('Esta sesión no tiene entrenador');
  }
  return await ejerciciosRepository.getEjerciciosByEntrenador(entrenador.id_entrenador);
}

module.exports = {
  crearEjercicio,
  listarEjercicios,
};
