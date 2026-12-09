const ejerciciosService = require('../services/ejerciciosService');

async function create(req, res, next) {
  try {
    const { nombre, detalle } = req.body;
    const result = await ejerciciosService.crearEjercicio(req.session.id_usuario, nombre, detalle);
    res.status(201).json(result);
  } catch (error) {
    if (error.message.includes('obligatorio') || error.message.includes('no tiene entrenador')) {
      return res.status(400).json({ error: error.message });
    }
    next(error);
  }
}

async function list(req, res, next) {
  try {
    const ejercicios = await ejerciciosService.listarEjercicios(req.session.id_usuario);
    res.json({ ejercicios });
  } catch (error) {
    next(error);
  }
}

module.exports = { create, list };
