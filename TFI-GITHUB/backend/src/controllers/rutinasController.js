const rutinasService = require('../services/rutinasService');

async function create(req, res, next) {
  try {
    const { nombre, alimentacion, descanso } = req.body;
    const result = await rutinasService.crearRutina(req.session.id_usuario, nombre, alimentacion, descanso);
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
    const rutinas = await rutinasService.listarRutinas(req.session.id_usuario);
    res.json({ rutinas });
  } catch (error) {
    next(error);
  }
}

async function getOne(req, res, next) {
  try {
    const idRutina = Number(req.params.id);
    const rutina = await rutinasService.getRutina(idRutina);
    res.json(rutina);
  } catch (error) {
    if (error.message === 'Rutina no encontrada') {
      return res.status(404).json({ error: error.message });
    }
    next(error);
  }
}

async function addEjercicio(req, res, next) {
  try {
    const { id_rutina, id_ejercicio, series, repeticiones } = req.body;
    await rutinasService.agregarEjercicio(Number(id_rutina), Number(id_ejercicio), Number(series), Number(repeticiones));
    res.json({ success: true });
  } catch (error) {
    if (error.message.includes('deben ser mayores')) {
      return res.status(400).json({ error: error.message });
    }
    next(error);
  }
}

async function removeEjercicio(req, res, next) {
  try {
    const { id_rutina, id_ejercicio } = req.body;
    await rutinasService.quitarEjercicio(Number(id_rutina), Number(id_ejercicio));
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
}

async function moveEjercicioUp(req, res, next) {
  try {
    const { id_rutina, id_ejercicio } = req.body;
    await rutinasService.subirEjercicio(Number(id_rutina), Number(id_ejercicio));
    res.json({ success: true });
  } catch (error) {
    if (error.message === 'Ya está primero') {
      return res.status(400).json({ error: error.message });
    }
    next(error);
  }
}

async function moveEjercicioDown(req, res, next) {
  try {
    const { id_rutina, id_ejercicio } = req.body;
    await rutinasService.bajarEjercicio(Number(id_rutina), Number(id_ejercicio));
    res.json({ success: true });
  } catch (error) {
    if (error.message === 'Ya está último') {
      return res.status(400).json({ error: error.message });
    }
    next(error);
  }
}

async function assignRutina(req, res, next) {
  try {
    const { id_rutina, id_practicante } = req.body;
    const result = await rutinasService.asignarRutina(Number(id_rutina), Number(id_practicante));
    res.status(201).json(result);
  } catch (error) {
    if (error.message.includes('no encontrad')) {
      return res.status(404).json({ error: error.message });
    }
    next(error);
  }
}

async function listAsignaciones(req, res, next) {
  try {
    const asignaciones = await rutinasService.listarAsignaciones(req.session.id_usuario);
    res.json({ asignaciones });
  } catch (error) {
    next(error);
  }
}

async function listRutinasPracticante(req, res, next) {
  try {
    const idPracticante = Number(req.params.idPracticante);
    const rutinas = await rutinasService.listarRutinasDePracticante(idPracticante);
    res.json({ rutinas });
  } catch (error) {
    next(error);
  }
}

async function removeAsignacion(req, res, next) {
  try {
    const { id_asignacion } = req.body;
    await rutinasService.quitarAsignacion(Number(id_asignacion));
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  create,
  list,
  getOne,
  addEjercicio,
  removeEjercicio,
  moveEjercicioUp,
  moveEjercicioDown,
  assignRutina,
  listAsignaciones,
  listRutinasPracticante,
  removeAsignacion,
};
