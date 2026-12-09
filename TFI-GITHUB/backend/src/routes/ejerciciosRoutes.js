const express = require('express');
const router = express.Router();
const ejerciciosController = require('../controllers/ejerciciosController');
const { requireAuth } = require('../middlewares/auth');
const { requireRole } = require('../middlewares/roleCheck');

router.post('/', requireAuth, requireRole('entrenador'), ejerciciosController.create);
router.get('/', requireAuth, requireRole('entrenador'), ejerciciosController.list);

module.exports = router;
