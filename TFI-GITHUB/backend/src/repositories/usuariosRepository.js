/**
 * Repositorio de usuarios: altas y gestión de usuarios
 */
const db = require('../config/database');

/**
 * Crea un nuevo usuario
 */
async function createUsuario({ nombre, correo, contrasena, rol }) {
  const [result] = await db.query(
    'INSERT INTO USUARIO (nombre, correo, contrasena, rol) VALUES (?, ?, ?, ?)',
    [nombre, correo, contrasena, rol]
  );
  return result.insertId;
}

/**
 * Verifica si un correo ya existe
 */
async function existeCorreo(correo, exceptoId = null) {
  const params = [correo];
  let query = 'SELECT COUNT(*) as total FROM USUARIO WHERE correo = ?';
  if (exceptoId) {
    query += ' AND id_usuario <> ?';
    params.push(exceptoId);
  }
  const [rows] = await db.query(query, params);
  return rows[0].total > 0;
}

/**
 * Lista todos los usuarios (con paginación opcional)
 */
async function listarUsuarios(limit = 100, offset = 0) {
  const [rows] = await db.query(
    'SELECT id_usuario, nombre, correo, rol FROM USUARIO ORDER BY nombre LIMIT ? OFFSET ?',
    [limit, offset]
  );
  return rows;
}

/**
 * Busca usuarios por nombre (para autocompletar chat)
 */
async function buscarUsuariosPorNombre(nombre, idUsuarioActual, limit = 20) {
  const [rows] = await db.query(
    'SELECT id_usuario, nombre FROM USUARIO WHERE id_usuario <> ? AND nombre LIKE ? ORDER BY nombre LIMIT ?',
    [idUsuarioActual, '%' + nombre + '%', limit]
  );
  return rows;
}

module.exports = {
  createUsuario,
  existeCorreo,
  listarUsuarios,
  buscarUsuariosPorNombre,
};
