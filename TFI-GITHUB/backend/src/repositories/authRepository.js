/**
 * Repositorio de autenticación: consultas relacionadas con usuarios y login
 */
const db = require('../config/database');

/**
 * Busca un usuario por correo o nombre de usuario, con id_practicante o id_entrenador si aplica
 */
async function findUserByCredential(credential) {
  const [rows] = await db.query(
    `SELECT 
      u.id_usuario, 
      u.nombre, 
      u.correo, 
      u.contrasena, 
      u.rol,
      p.id_practicante,
      e.id_entrenador
    FROM USUARIO u
    LEFT JOIN PRACTICANTE p ON u.id_usuario = p.id_usuario
    LEFT JOIN ENTRENADOR e ON u.id_usuario = e.id_usuario
    WHERE u.correo = ? OR u.nombre = ? 
    LIMIT 1`,
    [credential, credential]
  );
  return rows[0] || null;
}

/**
 * Busca un usuario por su ID, con id_practicante o id_entrenador si aplica
 */
async function findUserById(idUsuario) {
  const [rows] = await db.query(
    `SELECT 
      u.id_usuario, 
      u.nombre, 
      u.correo, 
      u.rol,
      p.id_practicante,
      e.id_entrenador
    FROM USUARIO u
    LEFT JOIN PRACTICANTE p ON u.id_usuario = p.id_usuario
    LEFT JOIN ENTRENADOR e ON u.id_usuario = e.id_usuario
    WHERE u.id_usuario = ?`,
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
