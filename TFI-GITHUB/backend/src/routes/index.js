/**
 * Enrutador principal de la API
 */
const express = require('express');
const router = express.Router();

const authRoutes = require('./authRoutes');
const yoRoutes = require('./yoRoutes');
const usuariosRoutes = require('./usuariosRoutes');
const practicantesRoutes = require('./practicantesRoutes');
const movimientosRoutes = require('./movimientosRoutes');
const mensajesRoutes = require('./mensajesRoutes');

// Montar las rutas
router.use('/auth', authRoutes);
router.use('/yo', yoRoutes);
router.use('/usuarios', usuariosRoutes);
router.use('/practicantes', practicantesRoutes);
router.use('/movimientos', movimientosRoutes);
router.use('/mensajes', mensajesRoutes);

module.exports = router;
