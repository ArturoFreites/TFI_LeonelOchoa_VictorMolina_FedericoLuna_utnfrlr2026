/**
 * Modelo de ejercicios — acceso a datos y lógica de negocio.
 */
const db = require('../config/database');

async function createEjercicio(idEntrenador, nombre, detalle) {
  const [result] = await db.query(
    'INSERT INTO EJERCICIO (id_entrenador, nombre, detalle) VALUES (?, ?, ?)',
    [idEntrenador, nombre, detalle]
  );
  return result.insertId;
}

async function getEjerciciosByEntrenador(idEntrenador) {
  // Incluye ejercicios del entrenador y ejercicios comunes (id_entrenador IS NULL)
  const [rows] = await db.query(
    'SELECT id_ejercicio, nombre, detalle FROM EJERCICIO WHERE id_entrenador = ? OR id_entrenador IS NULL ORDER BY nombre',
    [idEntrenador]
  );
  return rows;
}

async function getEjerciciosComunes() {
  const [rows] = await db.query(
    'SELECT id_ejercicio, nombre, detalle FROM EJERCICIO WHERE id_entrenador IS NULL ORDER BY nombre'
  );
  return rows;
}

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

  const idEjercicio = await createEjercicio(idEntrenador, nombre.trim(), detalle.trim());
  return { idEjercicio };
}

/**
 * Lista ejercicios del entrenador (incluye comunes)
 */
async function listarEjercicios(idEntrenador) {
  if (!idEntrenador) {
    throw new Error('Esta sesión no tiene entrenador');
  }
  return await getEjerciciosByEntrenador(idEntrenador);
}

/** SSR: solo ejercicios del entrenador (sin comunes). */
async function listarPorEntrenador(idEntrenador) {
  const [ejercicios] = await db.query(
    'SELECT nombre, detalle FROM EJERCICIO WHERE id_entrenador = ? ORDER BY nombre',
    [idEntrenador]
  );
  return ejercicios;
}

async function insertarEjercicioSsr({ idEntrenador, nombre, detalle }) {
  await db.query('INSERT INTO EJERCICIO (id_entrenador, nombre, detalle) VALUES (?, ?, ?)', [
    idEntrenador,
    nombre,
    detalle,
  ]);
}

const { entrenadorDeSesion } = require('../utils/entrenador');

async function ejerciciosDelUsuario(idUsuario) {
  const idEntrenador = await entrenadorDeSesion(idUsuario);
  return listarPorEntrenador(idEntrenador);
}

async function prepararAltaEjercicio(idUsuario, datos) {
  const nombre = String(datos.nombre || '').trim();
  const detalle = String(datos.detalle || '').trim();
  if (nombre === '' || nombre.length > 80 || detalle === '' || detalle.length > 255) {
    return { aviso: 'Faltan nombre o detalle.' };
  }
  const idEntrenador = await entrenadorDeSesion(idUsuario);
  if (idEntrenador === null) return { aviso: 'Esta sesión no tiene entrenador.' };
  return { ejercicio: { idEntrenador, nombre, detalle } };
}

module.exports = {
  createEjercicio,
  getEjerciciosByEntrenador,
  getEjerciciosComunes,
  crearEjercicio,
  listarEjercicios,
  listarPorEntrenador,
  insertarEjercicioSsr,
  ejerciciosDelUsuario,
  prepararAltaEjercicio,
};
