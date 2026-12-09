/**
 * Rutas de mensajes (chat)
 */
const express = require('express');
const router = express.Router();
const mensajesController = require('../controllers/mensajesController');
const { requireAuth } = require('../middlewares/auth');

// Todas las rutas requieren autenticación
router.post('/', requireAuth, mensajesController.enviar);
router.get('/', requireAuth, mensajesController.getConversaciones);
router.get('/:idUsuario', requireAuth, mensajesController.getMensajes);
router.delete('/:id', requireAuth, mensajesController.eliminar);

module.exports = router;
