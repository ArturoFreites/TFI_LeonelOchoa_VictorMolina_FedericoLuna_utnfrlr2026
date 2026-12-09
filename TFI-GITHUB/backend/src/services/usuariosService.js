/**
 * Servicio de gestión de usuarios (altas)
 */
const usuariosRepository = require('../repositories/usuariosRepository');
const entrenadoresRepository = require('../repositories/entrenadoresRepository');
const practicantesRepository = require('../repositories/practicantesRepository');
const authService = require('./authService');
const db = require('../config/database');

/**
 * Crea un usuario de cualquier rol (administrador, entrenador, practicante)
 */
async function createUsuario({ nombre, correo, contrasena, rol, idEntrenador, estado }) {
  // Validaciones
  if (!nombre || !correo || !contrasena) {
    throw new Error('Faltan nombre, correo o contraseña.');
  }

  if (!['administrador', 'entrenador', 'practicante'].includes(rol)) {
    throw new Error('Elegí el tipo.');
  }

  if (rol === 'practicante' && (estado !== 'activo' && estado !== 'inactivo')) {
    throw new Error('El estado tiene que ser activo o inactivo.');
  }

  if (rol === 'practicante' && !idEntrenador) {
    throw new Error('Elegí un entrenador.');
  }

  const existe = await usuariosRepository.existeCorreo(correo);
  if (existe) {
    throw new Error('Ese correo ya está usado.');
  }

  // Si es practicante, verificar que el entrenador exista
  if (rol === 'practicante') {
    const entrenador = await entrenadoresRepository.getEntrenadorById(idEntrenador);
    if (!entrenador) {
      throw new Error('Ese entrenador no está.');
    }
  }

  // Hashear contraseña
  const hashedPassword = await authService.hashPassword(contrasena);

  // Usar transacción para crear usuario + entrenador/practicante
  const conexion = await db.getConnection();
  try {
    await conexion.beginTransaction();

    // Crear usuario
    const [resultUsuario] = await conexion.query(
      'INSERT INTO USUARIO (nombre, correo, contrasena, rol) VALUES (?, ?, ?, ?)',
      [nombre, correo, hashedPassword, rol]
    );
    const idUsuario = resultUsuario.insertId;

    // Si es entrenador o practicante, crear la fila correspondiente
    if (rol === 'entrenador') {
      await conexion.query('INSERT INTO ENTRENADOR (id_usuario) VALUES (?)', [idUsuario]);
    } else if (rol === 'practicante') {
      await conexion.query(
        'INSERT INTO PRACTICANTE (id_usuario, id_entrenador, estado) VALUES (?, ?, ?)',
        [idUsuario, idEntrenador, estado || 'activo']
      );
    }

    await conexion.commit();
    return { idUsuario };
  } catch (error) {
    await conexion.rollback();
    throw error;
  } finally {
    conexion.release();
  }
}

/**
 * Lista todos los usuarios (filtrable por rol)
 */
async function listarUsuarios(rol = null) {
  const usuarios = await usuariosRepository.listarUsuarios();
  if (rol) {
    return usuarios.filter((u) => u.rol === rol);
  }
  return usuarios;
}

/**
 * Busca usuarios por nombre (para autocompletar)
 */
async function buscarPorNombre(nombre, idUsuarioActual) {
  return await usuariosRepository.buscarUsuariosPorNombre(nombre, idUsuarioActual);
}

module.exports = {
  createUsuario,
  listarUsuarios,
  buscarPorNombre,
};
