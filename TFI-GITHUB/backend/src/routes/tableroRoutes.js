/**
 * Rutas de tableros (dashboard) para cada rol
 */
const express = require('express');
const router = express.Router();
const tableroController = require('../controllers/tableroController');
const { requireRole } = require('../middlewares/roleCheck');

// Tablero administrador
router.get('/admin', requireRole('administrador'), tableroController.getTableroAdmin);

// Tablero entrenador
router.get('/entrenador', requireRole('entrenador'), tableroController.getTableroEntrenador);

// Tablero practicante
router.get('/practicante', requireRole('practicante'), tableroController.getTableroPracticante);

module.exports = router;
