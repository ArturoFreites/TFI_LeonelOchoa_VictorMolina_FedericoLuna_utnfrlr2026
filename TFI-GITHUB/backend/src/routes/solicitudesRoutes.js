const express = require('express');
const router = express.Router();
const solicitudesController = require('../controllers/solicitudesController');
const { requireAuth } = require('../middlewares/auth');
const { requireRole } = require('../middlewares/roleCheck');

// Crear solicitud (practicante)
router.post('/', requireAuth, requireRole('practicante'), solicitudesController.create);

// Listar (según rol)
router.get('/entrenador', requireAuth, requireRole('entrenador'), solicitudesController.listEntrenador);
router.get('/practicante', requireAuth, requireRole('practicante'), solicitudesController.listPracticante);

// Turnos disponibles para practicante
router.get('/turnos-disponibles', requireAuth, requireRole('practicante'), solicitudesController.getTurnosDisponibles);

// Acciones del entrenador
router.post('/aceptar', requireAuth, requireRole('entrenador'), solicitudesController.aceptar);
router.post('/rechazar', requireAuth, requireRole('entrenador'), solicitudesController.rechazar);
router.post('/aceptar-baja', requireAuth, requireRole('entrenador'), solicitudesController.aceptarBaja);
router.post('/rechazar-baja', requireAuth, requireRole('entrenador'), solicitudesController.rechazarBaja);
router.post('/dar-baja', requireAuth, requireRole('entrenador'), solicitudesController.darBaja);

// Acciones del practicante
router.post('/pedir-baja', requireAuth, requireRole('practicante'), solicitudesController.pedirBaja);
router.post('/recuperar', requireAuth, requireRole('practicante'), solicitudesController.recuperar);

module.exports = router;
