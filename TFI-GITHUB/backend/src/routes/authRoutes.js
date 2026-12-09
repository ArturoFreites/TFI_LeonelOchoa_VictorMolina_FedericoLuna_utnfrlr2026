/**
 * Rutas de autenticación
 */
const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { loginLimiter } = require('../middlewares/rateLimiter');

// POST /api/auth/login - con rate limiting
router.post('/login', loginLimiter, authController.login);

// POST /api/auth/logout
router.post('/logout', authController.logout);

module.exports = router;
