const consultasModel = require('../models/consultasModel');
const practicantesModel = require('../models/practicantesModel');

async function create(req, res, next) {
  try {
    const { pregunta } = req.body;
    const practicante = await practicantesModel.getPracticanteByUsuarioId(req.session.id_usuario);
    if (!practicante) {
      return res.status(400).json({ error: 'Esta sesión no tiene practicante' });
    }

    const result = await consultasModel.crearConsulta(practicante.id_practicante, pregunta);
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
    const consultas = await consultasModel.listarConsultasEntrenador(req.session.id_usuario);
    res.json({ consultas });
  } catch (error) {
    next(error);
  }
}

async function listPracticante(req, res, next) {
  try {
    const practicante = await practicantesModel.getPracticanteByUsuarioId(req.session.id_usuario);
    if (!practicante) {
      return res.status(400).json({ error: 'Esta sesión no tiene practicante' });
    }

    const consultas = await consultasModel.listarConsultasPracticante(practicante.id_practicante);
    res.json({ consultas });
  } catch (error) {
    next(error);
  }
}

async function responder(req, res, next) {
  try {
    const { id_consulta, respuesta } = req.body;
    await consultasModel.responderConsulta(Number(id_consulta), respuesta);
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
