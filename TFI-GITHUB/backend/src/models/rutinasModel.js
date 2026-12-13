/**
 * Modelo de rutinas y asignaciones — acceso a datos y lógica de negocio.
 */
const db = require('../config/database');
const practicantesModel = require('./practicantesModel');

async function createRutina(idEntrenador, nombre, alimentacion, descanso) {
  const [result] = await db.query(
    'INSERT INTO RUTINA (id_entrenador, nombre, alimentacion, descanso_cuidado) VALUES (?, ?, ?, ?)',
    [idEntrenador, nombre, alimentacion, descanso]
  );
  return result.insertId;
}

async function getRutinasByEntrenador(idEntrenador) {
  const [rows] = await db.query(
    'SELECT id_rutina, nombre, alimentacion, descanso_cuidado FROM RUTINA WHERE id_entrenador = ? ORDER BY nombre',
    [idEntrenador]
  );
  return rows;
}

async function getRutinaById(idRutina) {
  const [rows] = await db.query(
    'SELECT id_rutina, id_entrenador, nombre, alimentacion, descanso_cuidado FROM RUTINA WHERE id_rutina = ?',
    [idRutina]
  );
  return rows[0] || null;
}

async function getEjerciciosDeRutina(idRutina) {
  const [rows] = await db.query(
    `SELECT 
      re.id_ejercicio, 
      re.orden, 
      re.series, 
      re.repeticiones, 
      e.nombre, 
      e.detalle
    FROM RUTINA_EJERCICIO re
    JOIN EJERCICIO e ON e.id_ejercicio = re.id_ejercicio
    WHERE re.id_rutina = ?
    ORDER BY re.orden`,
    [idRutina]
  );
  return rows;
}

async function addEjercicioARutina(idRutina, idEjercicio, orden, series, repeticiones) {
  await db.query(
    'INSERT INTO RUTINA_EJERCICIO (id_rutina, id_ejercicio, orden, series, repeticiones) VALUES (?, ?, ?, ?, ?)',
    [idRutina, idEjercicio, orden, series, repeticiones]
  );
}

async function removeEjercicioDeRutina(idRutina, idEjercicio) {
  const [result] = await db.query(
    'DELETE FROM RUTINA_EJERCICIO WHERE id_rutina = ? AND id_ejercicio = ?',
    [idRutina, idEjercicio]
  );
  return result.affectedRows;
}

async function updateOrdenEjercicio(idRutina, idEjercicio, nuevoOrden) {
  await db.query('UPDATE RUTINA_EJERCICIO SET orden = ? WHERE id_rutina = ? AND id_ejercicio = ?', [
    nuevoOrden,
    idRutina,
    idEjercicio,
  ]);
}

async function createAsignacion(idRutina, idPracticante) {
  const [result] = await db.query(
    'INSERT INTO ASIGNACION (id_rutina, id_practicante) VALUES (?, ?)',
    [idRutina, idPracticante]
  );
  return result.insertId;
}

async function getAsignacionesByEntrenador(idEntrenador) {
  const [rows] = await db.query(
    `SELECT 
      a.id_asignacion,
      a.id_rutina,
      a.id_practicante,
      r.nombre as nombre_rutina,
      u.nombre as nombre_practicante
    FROM ASIGNACION a
    JOIN RUTINA r ON r.id_rutina = a.id_rutina
    JOIN PRACTICANTE p ON p.id_practicante = a.id_practicante
    JOIN USUARIO u ON u.id_usuario = p.id_usuario
    WHERE r.id_entrenador = ?
    ORDER BY u.nombre, r.nombre`,
    [idEntrenador]
  );
  return rows;
}

async function getAsignacionesByPracticante(idPracticante) {
  const [rows] = await db.query(
    `SELECT 
      a.id_asignacion,
      r.id_rutina,
      r.nombre,
      r.alimentacion,
      r.descanso_cuidado
    FROM ASIGNACION a
    JOIN RUTINA r ON r.id_rutina = a.id_rutina
    WHERE a.id_practicante = ?`,
    [idPracticante]
  );
  return rows;
}

async function deleteAsignacion(idAsignacion) {
  const [result] = await db.query('DELETE FROM ASIGNACION WHERE id_asignacion = ?', [
    idAsignacion,
  ]);
  return result.affectedRows;
}

/**
 * Crea una rutina
 */
async function crearRutina(idEntrenador, nombre, alimentacion, descanso) {
  if (!nombre || nombre.length > 80) {
    throw new Error('El nombre es obligatorio y no puede superar 80 caracteres');
  }

  if (!idEntrenador) {
    throw new Error('Esta sesión no tiene entrenador');
  }

  const idRutina = await createRutina(
    idEntrenador,
    nombre.trim(),
    (alimentacion || '').trim(),
    (descanso || '').trim()
  );
  return { idRutina };
}

/**
 * Lista rutinas del entrenador
 */
async function listarRutinas(idEntrenador) {
  if (!idEntrenador) {
    throw new Error('Esta sesión no tiene entrenador');
  }
  return await getRutinasByEntrenador(idEntrenador);
}

/**
 * Obtiene una rutina con sus ejercicios
 */
async function getRutina(idRutina) {
  const rutina = await getRutinaById(idRutina);
  if (!rutina) {
    throw new Error('Rutina no encontrada');
  }
  const ejercicios = await getEjerciciosDeRutina(idRutina);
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

  const ejercicios = await getEjerciciosDeRutina(idRutina);
  const maxOrden = ejercicios.length > 0 ? Math.max(...ejercicios.map((e) => e.orden)) : 0;

  await addEjercicioARutina(idRutina, idEjercicio, maxOrden + 1, series, repeticiones);
  return { success: true };
}

/**
 * Elimina un ejercicio de una rutina
 */
async function quitarEjercicio(idRutina, idEjercicio) {
  await removeEjercicioDeRutina(idRutina, idEjercicio);
  return { success: true };
}

/**
 * Sube un ejercicio en el orden
 */
async function subirEjercicio(idRutina, idEjercicio) {
  const ejercicios = await getEjerciciosDeRutina(idRutina);
  const idx = ejercicios.findIndex((e) => e.id_ejercicio === idEjercicio);
  if (idx <= 0) {
    throw new Error('Ya está primero');
  }

  const actual = ejercicios[idx];
  const anterior = ejercicios[idx - 1];
  await updateOrdenEjercicio(idRutina, actual.id_ejercicio, anterior.orden);
  await updateOrdenEjercicio(idRutina, anterior.id_ejercicio, actual.orden);
  return { success: true };
}

/**
 * Baja un ejercicio en el orden
 */
async function bajarEjercicio(idRutina, idEjercicio) {
  const ejercicios = await getEjerciciosDeRutina(idRutina);
  const idx = ejercicios.findIndex((e) => e.id_ejercicio === idEjercicio);
  if (idx === -1 || idx === ejercicios.length - 1) {
    throw new Error('Ya está último');
  }

  const actual = ejercicios[idx];
  const siguiente = ejercicios[idx + 1];
  await updateOrdenEjercicio(idRutina, actual.id_ejercicio, siguiente.orden);
  await updateOrdenEjercicio(idRutina, siguiente.id_ejercicio, actual.orden);
  return { success: true };
}

/**
 * Asigna una rutina a un practicante
 */
async function asignarRutina(idRutina, idPracticante) {
  const rutina = await getRutinaById(idRutina);
  if (!rutina) {
    throw new Error('Rutina no encontrada');
  }

  const practicante = await practicantesModel.getPracticanteById(idPracticante);
  if (!practicante) {
    throw new Error('Practicante no encontrado');
  }

  const idAsignacion = await createAsignacion(idRutina, idPracticante);
  return { idAsignacion };
}

/**
 * Lista asignaciones del entrenador
 */
async function listarAsignaciones(idEntrenador) {
  if (!idEntrenador) {
    throw new Error('Esta sesión no tiene entrenador');
  }
  return await getAsignacionesByEntrenador(idEntrenador);
}

/**
 * Lista rutinas asignadas a un practicante
 */
async function listarRutinasDePracticante(idPracticante) {
  const asignaciones = await getAsignacionesByPracticante(idPracticante);
  const rutinasConEjercicios = [];

  for (const asig of asignaciones) {
    const ejercicios = await getEjerciciosDeRutina(asig.id_rutina);
    rutinasConEjercicios.push({ ...asig, ejercicios });
  }

  return rutinasConEjercicios;
}

/**
 * Elimina una asignación
 */
async function quitarAsignacion(idAsignacion) {
  await deleteAsignacion(idAsignacion);
  return { success: true };
}

module.exports = {
  createRutina,
  getRutinasByEntrenador,
  getRutinaById,
  getEjerciciosDeRutina,
  addEjercicioARutina,
  removeEjercicioDeRutina,
  updateOrdenEjercicio,
  createAsignacion,
  getAsignacionesByEntrenador,
  getAsignacionesByPracticante,
  deleteAsignacion,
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
