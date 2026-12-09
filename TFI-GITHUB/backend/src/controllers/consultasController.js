const consultasService = require('../services/consultasService');
const practicantesRepository = require('../repositories/practicantesRepository');

async function create(req, res, next) {
  try {
    const { pregunta } = req.body;
    const practicante = await practicantesRepository.getPracticanteByUsuarioId(req.session.id_usuario);
    if (!practicante) {
      return res.status(400).json({ error: 'Esta sesión no tiene practicante' });
    }

    const result = await consultasService.crearConsulta(practicante.id_practicante, pregunta);
    res.status(201).json(result);
  } catch (error) {
    if (error.message.includes('caracteres')) {
      return res.status(400).json({ error: error.message });
    }
    next(error);
  }
}

async function listEntrenador(req, res, next) {
  try {
    const consultas = await consultasService.listarConsultasEntrenador(req.session.id_usuario);
    res.json({ consultas });
  } catch (error) {
    next(error);
  }
}

async function listPracticante(req, res, next) {
  try {
    const practicante = await practicantesRepository.getPracticanteByUsuarioId(req.session.id_usuario);
    if (!practicante) {
      return res.status(400).json({ error: 'Esta sesión no tiene practicante' });
    }

    const consultas = await consultasService.listarConsultasPracticante(practicante.id_practicante);
    res.json({ consultas });
  } catch (error) {
    next(error);
  }
}

async function responder(req, res, next) {
  try {
    const { id_consulta, respuesta } = req.body;
    await consultasService.responderConsulta(Number(id_consulta), respuesta);
    res.json({ success: true });
  } catch (error) {
    if (error.message.includes('caracteres')) {
      return res.status(400).json({ error: error.message });
    }
    next(error);
  }
}

module.exports = {
  create,
  listEntrenador,
  listPracticante,
  responder,
};
