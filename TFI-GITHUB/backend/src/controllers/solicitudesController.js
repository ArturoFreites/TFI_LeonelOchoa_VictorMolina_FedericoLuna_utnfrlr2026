const solicitudesService = require('../services/solicitudesService');
const practicantesRepository = require('../repositories/practicantesRepository');

async function create(req, res, next) {
  try {
    const { id_turno } = req.body;
    // Obtener id_practicante desde la sesión
    const practicante = await practicantesRepository.getPracticanteByUsuarioId(req.session.id_usuario);
    if (!practicante) {
      return res.status(400).json({ error: 'Esta sesión no tiene practicante' });
    }

    const result = await solicitudesService.solicitarHorario(practicante.id_practicante, Number(id_turno));
    res.status(201).json(result);
  } catch (error) {
    if (error.message.includes('válido') || error.message.includes('tenés') || error.message.includes('cuota') || error.message.includes('inactiv')) {
      return res.status(400).json({ error: error.message });
    }
    next(error);
  }
}

async function listEntrenador(req, res, next) {
  try {
    const { estado } = req.query;
    const solicitudes = await solicitudesService.listarSolicitudesEntrenador(req.session.id_usuario, estado);
    res.json({ solicitudes });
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

    const { estado } = req.query;
    const solicitudes = await solicitudesService.listarSolicitudesPracticante(practicante.id_practicante, estado);
    res.json({ solicitudes });
  } catch (error) {
    next(error);
  }
}

async function aceptar(req, res, next) {
  try {
    const { id_solicitud } = req.body;
    await solicitudesService.aceptarSolicitud(Number(id_solicitud));
    res.json({ success: true });
  } catch (error) {
    if (error.message.includes('no encontrada') || error.message.includes('no hay lugar') || error.message.includes('cuota') || error.message.includes('inactiv') || error.message.includes('ya estaba')) {
      return res.status(400).json({ error: error.message });
    }
    next(error);
  }
}

async function rechazar(req, res, next) {
  try {
    const { id_solicitud } = req.body;
    await solicitudesService.rechazarSolicitud(Number(id_solicitud));
    res.json({ success: true });
  } catch (error) {
    if (error.message.includes('no encontrada') || error.message.includes('ya estaba')) {
      return res.status(400).json({ error: error.message });
    }
    next(error);
  }
}

async function pedirBaja(req, res, next) {
  try {
    const { id_solicitud } = req.body;
    await solicitudesService.pedirBaja(Number(id_solicitud));
    res.json({ success: true });
  } catch (error) {
    if (error.message.includes('no encontrada') || error.message.includes('aceptado')) {
      return res.status(400).json({ error: error.message });
    }
    next(error);
  }
}

async function aceptarBaja(req, res, next) {
  try {
    const { id_solicitud } = req.body;
    await solicitudesService.aceptarBaja(Number(id_solicitud));
    res.json({ success: true });
  } catch (error) {
    if (error.message.includes('no encontrada') || error.message.includes('No hay baja')) {
      return res.status(400).json({ error: error.message });
    }
    next(error);
  }
}

async function rechazarBaja(req, res, next) {
  try {
    const { id_solicitud } = req.body;
    await solicitudesService.rechazarBaja(Number(id_solicitud));
    res.json({ success: true });
  } catch (error) {
    if (error.message.includes('no encontrada') || error.message.includes('No hay baja')) {
      return res.status(400).json({ error: error.message });
    }
    next(error);
  }
}

async function darBaja(req, res, next) {
  try {
    const { id_solicitud } = req.body;
    await solicitudesService.darBaja(Number(id_solicitud));
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  create,
  listEntrenador,
  listPracticante,
  aceptar,
  rechazar,
  pedirBaja,
  aceptarBaja,
  rechazarBaja,
  darBaja,
};
