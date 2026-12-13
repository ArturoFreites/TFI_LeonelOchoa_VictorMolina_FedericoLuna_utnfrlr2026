const rutinasModel = require('../models/rutinasModel');

async function create(req, res, next) {
  try {
    const { nombre, alimentacion, descanso } = req.body;
    const idEntrenador = req.session.id_entrenador;
    const result = await rutinasModel.crearRutina(idEntrenador, nombre, alimentacion, descanso);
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
    const idEntrenador = req.session.id_entrenador;
    const rutinas = await rutinasModel.listarRutinas(idEntrenador);
    res.json({ rutinas });
  } catch (error) {
    next(error);
  }
}

async function getOne(req, res, next) {
  try {
    const idRutina = Number(req.params.id);
    const rutina = await rutinasModel.getRutina(idRutina);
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
    await rutinasModel.agregarEjercicio(Number(id_rutina), Number(id_ejercicio), Number(series), Number(repeticiones));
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
    await rutinasModel.quitarEjercicio(Number(id_rutina), Number(id_ejercicio));
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
}

async function moveEjercicioUp(req, res, next) {
  try {
    const { id_rutina, id_ejercicio } = req.body;
    await rutinasModel.subirEjercicio(Number(id_rutina), Number(id_ejercicio));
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
    await rutinasModel.bajarEjercicio(Number(id_rutina), Number(id_ejercicio));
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
    const result = await rutinasModel.asignarRutina(Number(id_rutina), Number(id_practicante));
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
    const idEntrenador = req.session.id_entrenador;
    const asignaciones = await rutinasModel.listarAsignaciones(idEntrenador);
    res.json({ asignaciones });
  } catch (error) {
    next(error);
  }
}

async function listRutinasPracticante(req, res, next) {
  try {
    const idPracticante = Number(req.params.idPracticante);
    const rutinas = await rutinasModel.listarRutinasDePracticante(idPracticante);
    res.json({ rutinas });
  } catch (error) {
    next(error);
  }
}

async function removeAsignacion(req, res, next) {
  try {
    const { id_asignacion } = req.body;
    await rutinasModel.quitarAsignacion(Number(id_asignacion));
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
