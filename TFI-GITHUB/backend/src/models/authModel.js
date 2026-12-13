/**
 * Modelo de autenticación: consultas de login y lógica de sesión.
 */
const db = require('../config/database');
const bcrypt = require('bcrypt');

const SALT_ROUNDS = 10;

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
    WHERE u.correo = ? OR u.nombre = ?`,
    [credential, credential]
  );
  return rows;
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

/**
 * Verifica las credenciales del usuario.
 * Si la contraseña es plaintext (migración), la hashea y actualiza.
 */
async function login(credential, password) {
  const filas = await findUserByCredential(credential);
  if (!filas || filas.length === 0) {
    return { success: false, message: 'Usuario o contraseña no coinciden.' };
  }
  if (filas.length > 1) {
    return { success: false, message: 'Ese nombre corresponde a más de una persona. Entrá con el correo.' };
  }
  const user = filas[0];

  const isHashed = user.contrasena.startsWith('$2b$') || user.contrasena.startsWith('$2a$');

  let passwordMatch = false;

  if (isHashed) {
    passwordMatch = await bcrypt.compare(password, user.contrasena);
  } else {
    passwordMatch = password === user.contrasena;

    if (passwordMatch) {
      const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);
      await updatePassword(user.id_usuario, hashedPassword);
    }
  }

  if (!passwordMatch) {
    return { success: false, message: 'Usuario o contraseña no coinciden.' };
  }

  return {
    success: true,
    user: {
      id_usuario: user.id_usuario,
      nombre: user.nombre,
      correo: user.correo,
      rol: user.rol,
      id_practicante: user.id_practicante || null,
      id_entrenador: user.id_entrenador || null,
    },
  };
}

/**
 * Hashea una contraseña con bcrypt
 */
async function hashPassword(password) {
  return await bcrypt.hash(password, SALT_ROUNDS);
}

/**
 * Obtiene el usuario actual por ID (para endpoint /api/yo)
 */
async function getCurrentUser(idUsuario) {
  return await findUserById(idUsuario);
}

module.exports = {
  findUserByCredential,
  findUserById,
  updatePassword,
  login,
  hashPassword,
  getCurrentUser,
};
