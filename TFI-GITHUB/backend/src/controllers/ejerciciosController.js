const ejerciciosService = require('../services/ejerciciosService');

async function create(req, res, next) {
  try {
    const { nombre, detalle } = req.body;
    const idEntrenador = req.session.id_entrenador;
    const result = await ejerciciosService.crearEjercicio(idEntrenador, nombre, detalle);
    res.status(201).json(result);
  } catch (error) {
    if (error.message.includes('Faltan') || error.message.includes('no tiene entrenador')) {
      return res.status(400).json({ error: error.message });
    }
    next(error);
  }
}

async function list(req, res, next) {
  try {
    const idEntrenador = req.session.id_entrenador;
    const ejercicios = await ejerciciosService.listarEjercicios(idEntrenador, req.query.comunes === '1');
    res.json({ ejercicios });
  } catch (error) {
    next(error);
  }
}

module.exports = { create, list };
