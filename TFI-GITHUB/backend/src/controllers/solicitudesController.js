const solicitudesService = require('../services/solicitudesService');
const practicantesRepository = require('../repositories/practicantesRepository');

async function create(req, res, next) {
  try {
    const { id_turno, turnos } = req.body;
    // Obtener id_practicante desde la sesión
    const practicante = await practicantesRepository.getPracticanteByUsuarioId(req.session.id_usuario);
    if (!practicante) {
      return res.status(400).json({ error: 'Esta sesión no tiene practicante' });
    }

    // Manejar tanto un solo turno como múltiples
    const idsTurnos = turnos ? (Array.isArray(turnos) ? turnos : [turnos]) : [id_turno];
    const result = await solicitudesService.solicitarHorarios(practicante.id_practicante, idsTurnos.map(Number));
    res.status(201).json(result);
  } catch (error) {
    if (error.message.includes('válido') || error.message.includes('tenés') || error.message.includes('cuota') || error.message.includes('inactiv') || error.message.includes('Elegí')) {
      return res.status(400).json({ error: error.message });
    }
    next(error);
  }
}

async function listEntrenador(req, res, next) {
  try {
    const mantenimientoService = require('../services/mantenimientoService');
    await mantenimientoService.soltarHorariosFijos();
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

async function recuperar(req, res, next) {
  try {
    const idTurno = Number(req.body.id_turno);
    const idNuevo = Number(req.body.id_turno_recuperacion);
    const result = await solicitudesService.recuperarHorario(req.session.id_usuario, idTurno, idNuevo, req.body.motivo);
    res.json(result);
  } catch (error) {
    if (error.message) return res.status(400).json({ error: error.message });
    next(error);
  }
}

async function getTurnosDisponibles(req, res, next) {
  try {
    const practicante = await practicantesRepository.getPracticanteByUsuarioId(req.session.id_usuario);
    if (!practicante) {
      return res.status(400).json({ error: 'Esta sesión no tiene practicante' });
    }

    const turnos = await solicitudesService.getTurnosDisponiblesPracticante(practicante.id_practicante, req.session.id_usuario);
    res.json({ turnos });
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
  getTurnosDisponibles,
  recuperar,
};
