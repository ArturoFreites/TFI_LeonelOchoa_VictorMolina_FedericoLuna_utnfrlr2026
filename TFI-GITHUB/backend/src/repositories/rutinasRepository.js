/**
 * Repositorio de rutinas y asignaciones
 */
const db = require('../config/database');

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
};
