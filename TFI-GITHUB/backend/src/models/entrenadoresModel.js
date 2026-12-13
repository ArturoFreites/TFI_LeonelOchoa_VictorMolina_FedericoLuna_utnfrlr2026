/**
 * Modelo de entrenadores — acceso a datos.
 */
const db = require('../config/database');

/**
 * Crea un nuevo entrenador (asume que el usuario ya existe)
 */
async function createEntrenador(idUsuario) {
  const [result] = await db.query('INSERT INTO ENTRENADOR (id_usuario) VALUES (?)', [idUsuario]);
  return result.insertId;
}

/**
 * Lista todos los entrenadores con su información de usuario
 */
async function listarEntrenadores() {
  const [rows] = await db.query(
    'SELECT e.id_entrenador, e.id_usuario, u.nombre, u.correo FROM ENTRENADOR e JOIN USUARIO u ON u.id_usuario = e.id_usuario ORDER BY u.nombre'
  );
  return rows;
}

/**
 * Obtiene un entrenador por su ID
 */
async function getEntrenadorById(idEntrenador) {
  const [rows] = await db.query(
    'SELECT e.id_entrenador, e.id_usuario, u.nombre, u.correo FROM ENTRENADOR e JOIN USUARIO u ON u.id_usuario = e.id_usuario WHERE e.id_entrenador = ?',
    [idEntrenador]
  );
  return rows[0] || null;
}

/**
 * Obtiene el id_entrenador a partir del id_usuario
 */
async function getEntrenadorByUsuarioId(idUsuario) {
  const [rows] = await db.query('SELECT id_entrenador FROM ENTRENADOR WHERE id_usuario = ?', [
    idUsuario,
  ]);
  return rows[0] || null;
}

module.exports = {
  createEntrenador,
  listarEntrenadores,
  getEntrenadorById,
  getEntrenadorByUsuarioId,
};
