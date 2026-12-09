/**
 * Controlador de practicantes
 */
const practicantesService = require('../services/practicantesService');

/**
 * GET /api/practicantes
 */
async function list(req, res, next) {
  try {
    const mantenimientoService = require('../services/mantenimientoService');
    await mantenimientoService.soltarHorariosFijos();
    const practicantes = await practicantesService.listarPracticantes();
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
    const practicante = await practicantesService.getPracticante(idPracticante);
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

    await practicantesService.cambiarEstado(idPracticante, estado);
    res.json({ success: true });
  } catch (error) {
    if (error.message.includes('no encontrado') || error.message.includes('inválido')) {
      return res.status(400).json({ error: error.message });
    }
    next(error);
  }
}

/**
 * Lista practicantes sin cobro en el mes actual (para tablero admin)
 */
async function listarSinCobroMes(req, res, next) {
  try {
    const practicantes = await practicantesService.listarSinCobroMes();
    res.json(practicantes);
  } catch (error) {
    next(error);
  }
}

module.exports = {
  list,
  getOne,
  updateEstado,
  listarSinCobroMes,
};
