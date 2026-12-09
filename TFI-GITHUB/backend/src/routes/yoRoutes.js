/**
 * Ruta para obtener el usuario actual
 */
const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');

// GET /api/yo - devuelve el usuario actual de la sesión
router.get('/', authController.getCurrentUser);

module.exports = router;
