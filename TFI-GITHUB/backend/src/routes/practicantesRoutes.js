/**
 * Rutas de practicantes
 */
const express = require('express');
const router = express.Router();
const practicantesController = require('../controllers/practicantesController');
const { requireAuth } = require('../middlewares/auth');
const { requireRole } = require('../middlewares/roleCheck');

// Listar practicantes (admin y entrenadores)
router.get(
  '/',
  requireAuth,
  requireRole('administrador', 'entrenador'),
  practicantesController.list
);

// Listar practicantes que deben la cuota del mes (administrador - para tablero)
router.get(
  '/sin-cobro-mes',
  requireAuth,
  requireRole('administrador'),
  practicantesController.listarSinCobroMes
);

// Obtener un practicante
router.get('/:id', requireAuth, practicantesController.getOne);

// Cambiar estado (solo administrador)
router.put(
  '/:id/estado',
  requireAuth,
  requireRole('administrador'),
  practicantesController.updateEstado
);

module.exports = router;
