const express = require('express');
const router = express.Router();
const agendaController = require('../controllers/agendaController');
const { requireAuth } = require('../middlewares/auth');
const { requireRole } = require('../middlewares/roleCheck');

router.post('/', requireAuth, requireRole('entrenador'), agendaController.create);
router.get('/', requireAuth, requireRole('entrenador'), agendaController.list);
router.post('/eliminar', requireAuth, requireRole('entrenador'), agendaController.remove);

// Obtener clases de hoy con turnos y practicantes aceptados (para tablero admin)
router.get('/clases-hoy', requireAuth, requireRole('administrador'), agendaController.clasesHoy);

module.exports = router;
