/**
 * Controlador de usuarios (altas)
 */
const usuariosService = require('../services/usuariosService');
const entrenadoresRepository = require('../repositories/entrenadoresRepository');

/**
 * POST /api/usuarios
 * Crea un nuevo usuario (administrador, entrenador o practicante)
 */
async function create(req, res, next) {
  try {
    const { nombre, correo, contrasena, rol, id_entrenador, estado } = req.body;

    const result = await usuariosService.createUsuario({
      nombre,
      correo,
      contrasena,
      rol,
      idEntrenador: id_entrenador,
      estado,
    });

    res.status(201).json({ success: true, idUsuario: result.idUsuario });
  } catch (error) {
    // Errores de validación se devuelven con 400
    if (
      error.message.includes('Faltan') ||
      error.message.includes('Elegí') ||
      error.message.includes('estado') ||
      error.message.includes('ya está usado') ||
      error.message.includes('no está')
    ) {
      return res.status(400).json({ error: error.message });
    }
    next(error);
  }
}

/**
 * GET /api/usuarios
 * Lista todos los usuarios (opcional: filtrar por rol)
 */
async function list(req, res, next) {
  try {
    const { rol } = req.query;
    const usuarios = await usuariosService.listarUsuarios(rol);
    res.json({ usuarios });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/usuarios/buscar?q=nombre
 * Busca usuarios por nombre (para autocompletar chat)
 */
async function search(req, res, next) {
  try {
    const { q } = req.query;
    if (!q || q.trim() === '') {
      return res.json({ personas: [] });
    }
    const personas = await usuariosService.buscarPorNombre(q.trim(), req.session.id_usuario);
    res.json({ personas });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/entrenadores
 * Lista todos los entrenadores
 */
async function turnosEntrenador(req, res, next) {
  try {
    const turnos = await entrenadoresRepository.getTurnosDeEntrenador(Number(req.params.id));
    res.json({ turnos });
  } catch (error) {
    next(error);
  }
}

async function listEntrenadores(req, res, next) {
  try {
    const entrenadores = await entrenadoresRepository.listarEntrenadores();
    res.json({ entrenadores });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  create,
  list,
  search,
  listEntrenadores,
  turnosEntrenador,
};
