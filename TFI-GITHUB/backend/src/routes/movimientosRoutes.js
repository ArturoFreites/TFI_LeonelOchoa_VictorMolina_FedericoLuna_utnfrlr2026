/**
 * Rutas de movimientos (caja)
 */
const express = require('express');
const router = express.Router();
const movimientosController = require('../controllers/movimientosController');
const { requireAuth } = require('../middlewares/auth');
const { requireRole } = require('../middlewares/roleCheck');

// Solo administradores pueden gestionar caja
router.post('/cobro', requireAuth, requireRole('administrador'), movimientosController.registrarCobro);
router.post('/pago', requireAuth, requireRole('administrador'), movimientosController.registrarPago);
router.get('/resumen', requireAuth, requireRole('administrador'), movimientosController.getResumen);
router.get('/cobros', requireAuth, requireRole('administrador'), movimientosController.getCobros);
router.get('/pagos', requireAuth, requireRole('administrador'), movimientosController.getPagos);

module.exports = router;
