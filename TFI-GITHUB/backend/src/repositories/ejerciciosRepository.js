/**
 * Repositorio de ejercicios
 */
const db = require('../config/database');

async function createEjercicio(idEntrenador, nombre, detalle) {
  const [result] = await db.query(
    'INSERT INTO EJERCICIO (id_entrenador, nombre, detalle) VALUES (?, ?, ?)',
    [idEntrenador, nombre, detalle]
  );
  return result.insertId;
}

async function getEjerciciosByEntrenador(idEntrenador, comunes) {
  const filtro = comunes
    ? 'id_entrenador = ? OR id_entrenador IS NULL'
    : 'id_entrenador = ?';
  const [rows] = await db.query(
    'SELECT id_ejercicio, nombre, detalle FROM EJERCICIO WHERE ' + filtro + ' ORDER BY nombre',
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

module.exports = {
  createEjercicio,
  getEjerciciosByEntrenador,
  getEjerciciosComunes,
};
