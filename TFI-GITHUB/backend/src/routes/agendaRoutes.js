const express = require('express');
const router = express.Router();
const agendaController = require('../controllers/agendaController');
const { requireAuth } = require('../middlewares/auth');
const { requireRole } = require('../middlewares/roleCheck');

router.post('/', requireAuth, requireRole('entrenador'), agendaController.create);
router.get('/', requireAuth, requireRole('entrenador'), agendaController.list);
router.post('/eliminar', requireAuth, requireRole('entrenador'), agendaController.remove);

module.exports = router;
