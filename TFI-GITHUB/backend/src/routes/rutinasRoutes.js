const express = require('express');
const router = express.Router();
const rutinasController = require('../controllers/rutinasController');
const { requireAuth } = require('../middlewares/auth');
const { requireRole } = require('../middlewares/roleCheck');

// Rutinas
router.post('/', requireAuth, requireRole('entrenador'), rutinasController.create);
router.get('/', requireAuth, requireRole('entrenador'), rutinasController.list);
router.get('/asignaciones', requireAuth, requireRole('entrenador'), rutinasController.listAsignaciones);
router.get('/practicante/:idPracticante', requireAuth, rutinasController.listRutinasPracticante);
router.get('/:id', requireAuth, rutinasController.getOne);

// Ejercicios de rutina
router.post('/ejercicio/agregar', requireAuth, requireRole('entrenador'), rutinasController.addEjercicio);
router.post('/ejercicio/quitar', requireAuth, requireRole('entrenador'), rutinasController.removeEjercicio);
router.post('/ejercicio/subir', requireAuth, requireRole('entrenador'), rutinasController.moveEjercicioUp);
router.post('/ejercicio/bajar', requireAuth, requireRole('entrenador'), rutinasController.moveEjercicioDown);

// Asignaciones
router.post('/asignar', requireAuth, requireRole('entrenador'), rutinasController.assignRutina);
router.post('/asignaciones/quitar', requireAuth, requireRole('entrenador'), rutinasController.removeAsignacion);

module.exports = router;
