const express = require('express');
const router = express.Router();
const consultasController = require('../controllers/consultasController');
const { requireAuth } = require('../middlewares/auth');
const { requireRole } = require('../middlewares/roleCheck');

// Crear consulta (practicante)
router.post('/', requireAuth, requireRole('practicante'), consultasController.create);

// Listar (según rol)
router.get('/entrenador', requireAuth, requireRole('entrenador'), consultasController.listEntrenador);
router.get('/practicante', requireAuth, requireRole('practicante'), consultasController.listPracticante);

// Responder (entrenador)
router.post('/responder', requireAuth, requireRole('entrenador'), consultasController.responder);

module.exports = router;
