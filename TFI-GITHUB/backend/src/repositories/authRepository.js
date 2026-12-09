/**
 * Repositorio de autenticación: consultas relacionadas con usuarios y login
 */
const db = require('../config/database');

/**
 * Busca un usuario por correo o nombre de usuario
 */
async function findUserByCredential(credential) {
  const [rows] = await db.query(
    'SELECT id_usuario, nombre, correo, contrasena, rol FROM USUARIO WHERE correo = ? OR nombre = ? LIMIT 1',
    [credential, credential]
  );
  return rows[0] || null;
}

/**
 * Busca un usuario por su ID
 */
async function findUserById(idUsuario) {
  const [rows] = await db.query(
    'SELECT id_usuario, nombre, correo, rol FROM USUARIO WHERE id_usuario = ?',
    [idUsuario]
  );
  return rows[0] || null;
}

/**
 * Actualiza la contraseña de un usuario (para migración bcrypt)
 */
async function updatePassword(idUsuario, hashedPassword) {
  await db.query('UPDATE USUARIO SET contrasena = ? WHERE id_usuario = ?', [
    hashedPassword,
    idUsuario,
  ]);
}

module.exports = {
  findUserByCredential,
  findUserById,
  updatePassword,
};
