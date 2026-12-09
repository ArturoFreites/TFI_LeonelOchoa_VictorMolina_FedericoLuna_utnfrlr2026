const agendaService = require('../services/agendaService');

async function create(req, res, next) {
  try {
    const { dia, horas, cupo, tipo } = req.body;
    const result = await agendaService.crearTurnos(req.session.id_usuario, dia, horas, Number(cupo), tipo);
    res.status(201).json(result);
  } catch (error) {
    if (error.message.includes('válido') || error.message.includes('Elegí') || error.message.includes('debe ser')) {
      return res.status(400).json({ error: error.message });
    }
    next(error);
  }
}

async function list(req, res, next) {
  try {
    const { dia } = req.query;
    const turnos = await agendaService.listarTurnos(req.session.id_usuario, dia);
    res.json({ turnos });
  } catch (error) {
    next(error);
  }
}

async function remove(req, res, next) {
  try {
    const { dia, horas } = req.body;
    const result = await agendaService.eliminarTurnos(req.session.id_usuario, dia, horas);
    res.json(result);
  } catch (error) {
    if (error.message.includes('válido') || error.message.includes('Elegí')) {
      return res.status(400).json({ error: error.message });
    }
    next(error);
  }
}

/**
 * GET /api/agenda/clases-hoy
 * Obtiene todos los turnos de hoy con sus practicantes aceptados (para tablero admin)
 */
async function clasesHoy(req, res, next) {
  try {
    const clases = await agendaService.getClasesDeHoy();
    res.json({ clases });
  } catch (error) {
    next(error);
  }
}

module.exports = { create, list, remove, clasesHoy };
