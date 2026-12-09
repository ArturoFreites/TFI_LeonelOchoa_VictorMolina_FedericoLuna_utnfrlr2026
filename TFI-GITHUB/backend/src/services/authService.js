/**
 * Servicio de autenticación con bcrypt
 */
const bcrypt = require('bcrypt');
const authRepository = require('../repositories/authRepository');

const SALT_ROUNDS = 10;

/**
 * Verifica las credenciales del usuario.
 * Si la contraseña es plaintext (migración), la hashea y actualiza.
 */
async function login(credential, password) {
  const filas = await authRepository.findUserByCredential(credential);
  if (!filas || filas.length === 0) {
    return { success: false, message: 'Usuario o contraseña no coinciden.' };
  }
  if (filas.length > 1) {
    return { success: false, message: 'Ese nombre corresponde a más de una persona. Entrá con el correo.' };
  }
  const user = filas[0];

  // Verificar si la contraseña está hasheada (empieza con $2b$ o $2a$ de bcrypt)
  const isHashed = user.contrasena.startsWith('$2b$') || user.contrasena.startsWith('$2a$');

  let passwordMatch = false;

  if (isHashed) {
    // Comparación con bcrypt
    passwordMatch = await bcrypt.compare(password, user.contrasena);
  } else {
    // Contraseña en texto plano (legado): comparación exacta sensible a mayúsculas
    passwordMatch = password === user.contrasena;

    // Si coincide, migrar a bcrypt
    if (passwordMatch) {
      const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);
      await authRepository.updatePassword(user.id_usuario, hashedPassword);
    }
  }

  if (!passwordMatch) {
    return { success: false, message: 'Usuario o contraseña no coinciden.' };
  }

  // Éxito: retornar datos del usuario sin la contraseña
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
  return await authRepository.findUserById(idUsuario);
}

module.exports = {
  login,
  hashPassword,
  getCurrentUser,
};
