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
const ejerciciosRoutes = require('./ejerciciosRoutes');
const rutinasRoutes = require('./rutinasRoutes');
const agendaRoutes = require('./agendaRoutes');
const solicitudesRoutes = require('./solicitudesRoutes');
const consultasRoutes = require('./consultasRoutes');
const tableroRoutes = require('./tableroRoutes');

// Montar las rutas
router.use('/auth', authRoutes);
router.use('/yo', yoRoutes);
router.use('/usuarios', usuariosRoutes);
router.use('/practicantes', practicantesRoutes);
router.use('/movimientos', movimientosRoutes);
router.use('/mensajes', mensajesRoutes);
router.use('/ejercicios', ejerciciosRoutes);
router.use('/rutinas', rutinasRoutes);
router.use('/agenda', agendaRoutes);
router.use('/solicitudes', solicitudesRoutes);
router.use('/consultas', consultasRoutes);
router.use('/tablero', tableroRoutes);

module.exports = router;
