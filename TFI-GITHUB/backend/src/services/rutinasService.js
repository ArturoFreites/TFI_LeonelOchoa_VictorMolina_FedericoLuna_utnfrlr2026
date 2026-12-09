/**
 * Servicio de rutinas y asignaciones
 */
const rutinasRepository = require('../repositories/rutinasRepository');
const entrenadoresRepository = require('../repositories/entrenadoresRepository');
const practicantesRepository = require('../repositories/practicantesRepository');

/**
 * Crea una rutina
 */
async function crearRutina(idUsuario, nombre, alimentacion, descanso) {
  if (!nombre || nombre.length > 80) {
    throw new Error('El nombre es obligatorio y no puede superar 80 caracteres');
  }

  const entrenador = await entrenadoresRepository.getEntrenadorByUsuarioId(idUsuario);
  if (!entrenador) {
    throw new Error('Esta sesión no tiene entrenador');
  }

  const idRutina = await rutinasRepository.createRutina(
    entrenador.id_entrenador,
    nombre.trim(),
    (alimentacion || '').trim(),
    (descanso || '').trim()
  );
  return { idRutina };
}

/**
 * Lista rutinas del entrenador
 */
async function listarRutinas(idUsuario) {
  const entrenador = await entrenadoresRepository.getEntrenadorByUsuarioId(idUsuario);
  if (!entrenador) {
    throw new Error('Esta sesión no tiene entrenador');
  }
  return await rutinasRepository.getRutinasByEntrenador(entrenador.id_entrenador);
}

/**
 * Obtiene una rutina con sus ejercicios
 */
async function getRutina(idRutina) {
  const rutina = await rutinasRepository.getRutinaById(idRutina);
  if (!rutina) {
    throw new Error('Rutina no encontrada');
  }
  const ejercicios = await rutinasRepository.getEjerciciosDeRutina(idRutina);
  return { ...rutina, ejercicios };
}

/**
 * Agrega un ejercicio a una rutina
 */
async function agregarEjercicio(idRutina, idEjercicio, series, repeticiones) {
  if (!series || series <= 0) {
    throw new Error('Las series deben ser mayores a 0');
  }
  if (!repeticiones || repeticiones <= 0) {
    throw new Error('Las repeticiones deben ser mayores a 0');
  }

  // Obtener el orden máximo actual
  const ejercicios = await rutinasRepository.getEjerciciosDeRutina(idRutina);
  const maxOrden = ejercicios.length > 0 ? Math.max(...ejercicios.map((e) => e.orden)) : 0;

  await rutinasRepository.addEjercicioARutina(idRutina, idEjercicio, maxOrden + 1, series, repeticiones);
  return { success: true };
}

/**
 * Elimina un ejercicio de una rutina
 */
async function quitarEjercicio(idRutina, idEjercicio) {
  await rutinasRepository.removeEjercicioDeRutina(idRutina, idEjercicio);
  return { success: true };
}

/**
 * Sube un ejercicio en el orden
 */
async function subirEjercicio(idRutina, idEjercicio) {
  const ejercicios = await rutinasRepository.getEjerciciosDeRutina(idRutina);
  const idx = ejercicios.findIndex((e) => e.id_ejercicio === idEjercicio);
  if (idx <= 0) {
    throw new Error('Ya está primero');
  }

  // Intercambiar orden
  const actual = ejercicios[idx];
  const anterior = ejercicios[idx - 1];
  await rutinasRepository.updateOrdenEjercicio(idRutina, actual.id_ejercicio, anterior.orden);
  await rutinasRepository.updateOrdenEjercicio(idRutina, anterior.id_ejercicio, actual.orden);
  return { success: true };
}

/**
 * Baja un ejercicio en el orden
 */
async function bajarEjercicio(idRutina, idEjercicio) {
  const ejercicios = await rutinasRepository.getEjerciciosDeRutina(idRutina);
  const idx = ejercicios.findIndex((e) => e.id_ejercicio === idEjercicio);
  if (idx === -1 || idx === ejercicios.length - 1) {
    throw new Error('Ya está último');
  }

  // Intercambiar orden
  const actual = ejercicios[idx];
  const siguiente = ejercicios[idx + 1];
  await rutinasRepository.updateOrdenEjercicio(idRutina, actual.id_ejercicio, siguiente.orden);
  await rutinasRepository.updateOrdenEjercicio(idRutina, siguiente.id_ejercicio, actual.orden);
  return { success: true };
}

/**
 * Asigna una rutina a un practicante
 */
async function asignarRutina(idRutina, idPracticante) {
  const rutina = await rutinasRepository.getRutinaById(idRutina);
  if (!rutina) {
    throw new Error('Rutina no encontrada');
  }

  const practicante = await practicantesRepository.getPracticanteById(idPracticante);
  if (!practicante) {
    throw new Error('Practicante no encontrado');
  }

  const idAsignacion = await rutinasRepository.createAsignacion(idRutina, idPracticante);
  return { idAsignacion };
}

/**
 * Lista asignaciones del entrenador
 */
async function listarAsignaciones(idUsuario) {
  const entrenador = await entrenadoresRepository.getEntrenadorByUsuarioId(idUsuario);
  if (!entrenador) {
    throw new Error('Esta sesión no tiene entrenador');
  }
  return await rutinasRepository.getAsignacionesByEntrenador(entrenador.id_entrenador);
}

/**
 * Lista rutinas asignadas a un practicante
 */
async function listarRutinasDePracticante(idPracticante) {
  const asignaciones = await rutinasRepository.getAsignacionesByPracticante(idPracticante);
  const rutinasConEjercicios = [];

  for (const asig of asignaciones) {
    const ejercicios = await rutinasRepository.getEjerciciosDeRutina(asig.id_rutina);
    rutinasConEjercicios.push({ ...asig, ejercicios });
  }

  return rutinasConEjercicios;
}

/**
 * Elimina una asignación
 */
async function quitarAsignacion(idAsignacion) {
  await rutinasRepository.deleteAsignacion(idAsignacion);
  return { success: true };
}

module.exports = {
  crearRutina,
  listarRutinas,
  getRutina,
  agregarEjercicio,
  quitarEjercicio,
  subirEjercicio,
  bajarEjercicio,
  asignarRutina,
  listarAsignaciones,
  listarRutinasDePracticante,
  quitarAsignacion,
};
