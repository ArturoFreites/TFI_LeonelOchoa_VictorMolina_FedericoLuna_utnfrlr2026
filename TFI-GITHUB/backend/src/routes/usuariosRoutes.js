/**
 * Rutas de usuarios
 */
const express = require('express');
const router = express.Router();
const usuariosController = require('../controllers/usuariosController');
const { requireAuth } = require('../middlewares/auth');
const { requireRole } = require('../middlewares/roleCheck');

// Solo administradores pueden crear usuarios
router.post('/', requireAuth, requireRole('administrador'), usuariosController.create);

// Listar usuarios (todos los roles autenticados)
router.get('/', requireAuth, usuariosController.list);

// Buscar usuarios por nombre (para chat)
router.get('/buscar', requireAuth, usuariosController.search);

// Listar entrenadores
router.get('/entrenadores', requireAuth, usuariosController.listEntrenadores);
router.get('/entrenadores/:id/turnos', requireAuth, requireRole('administrador'), usuariosController.turnosEntrenador);

module.exports = router;
