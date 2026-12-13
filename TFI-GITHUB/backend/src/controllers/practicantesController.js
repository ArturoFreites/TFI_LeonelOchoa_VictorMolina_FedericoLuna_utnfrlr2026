/**
 * Controlador de practicantes
 */
const practicantesModel = require('../models/practicantesModel');

/**
 * GET /api/practicantes
 */
async function list(req, res, next) {
  try {
    const practicantes = await practicantesModel.listarPracticantes();
    res.json({ practicantes });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/practicantes/:id
 */
async function getOne(req, res, next) {
  try {
    const idPracticante = Number(req.params.id);
    const practicante = await practicantesModel.getPracticante(idPracticante);
    if (!practicante) {
      return res.status(404).json({ error: 'Practicante no encontrado' });
    }
    res.json({ practicante });
  } catch (error) {
    next(error);
  }
}

/**
 * PUT /api/practicantes/:id/estado
 * Cambia el estado de un practicante (activo/inactivo)
 */
async function updateEstado(req, res, next) {
  try {
    const idPracticante = Number(req.params.id);
    const { estado } = req.body;

    await practicantesModel.cambiarEstado(idPracticante, estado);
    res.json({ success: true });
  } catch (error) {
    if (error.message.includes('no encontrado') || error.message.includes('inválido')) {
      return res.status(400).json({ error: error.message });
    }
    next(error);
  }
}

module.exports = {
  list,
  getOne,
  updateEstado,
};
