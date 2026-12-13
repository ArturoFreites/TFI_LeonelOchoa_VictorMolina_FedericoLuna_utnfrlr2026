/**
 * Modelo de usuarios: altas y gestión — acceso a datos y lógica de negocio.
 */
const db = require('../config/database');
const entrenadoresModel = require('./entrenadoresModel');
const authModel = require('./authModel');

/**
 * Inserta un usuario (capa de datos simple)
 */
async function insertUsuario({ nombre, correo, contrasena, rol }) {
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
async function listarTodosUsuarios(limit = 100, offset = 0) {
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

/**
 * Crea un usuario de cualquier rol (administrador, entrenador, practicante)
 */
async function createUsuario({ nombre, correo, contrasena, rol, idEntrenador, estado }) {
  if (!nombre || !correo || !contrasena) {
    throw new Error('Faltan nombre, correo o contraseña');
  }

  if (!['administrador', 'entrenador', 'practicante'].includes(rol)) {
    throw new Error('El rol no es válido');
  }

  if (rol === 'practicante' && !idEntrenador) {
    throw new Error('El practicante necesita un entrenador asignado');
  }

  const existe = await existeCorreo(correo);
  if (existe) {
    throw new Error('Ese correo ya está usado');
  }

  if (rol === 'practicante') {
    const entrenador = await entrenadoresModel.getEntrenadorById(idEntrenador);
    if (!entrenador) {
      throw new Error('Ese entrenador no está');
    }
  }

  const hashedPassword = await authModel.hashPassword(contrasena);

  const conexion = await db.getConnection();
  try {
    await conexion.beginTransaction();

    const [resultUsuario] = await conexion.query(
      'INSERT INTO USUARIO (nombre, correo, contrasena, rol) VALUES (?, ?, ?, ?)',
      [nombre, correo, hashedPassword, rol]
    );
    const idUsuario = resultUsuario.insertId;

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
  const usuarios = await listarTodosUsuarios();
  if (rol) {
    return usuarios.filter((u) => u.rol === rol);
  }
  return usuarios;
}

/**
 * Busca usuarios por nombre (para autocompletar)
 */
async function buscarPorNombre(nombre, idUsuarioActual) {
  return await buscarUsuariosPorNombre(nombre, idUsuarioActual);
}

module.exports = {
  insertUsuario,
  existeCorreo,
  listarTodosUsuarios,
  buscarUsuariosPorNombre,
  createUsuario,
  listarUsuarios,
  buscarPorNombre,
};
