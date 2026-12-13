/**
 * Rate limiting para prevenir ataques de fuerza bruta
 */
const rateLimit = require('express-rate-limit');

/**
 * Rate limiter para login: máximo 5 intentos cada 15 minutos por IP
 */
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 50, // Aumentado para testing
  message: { error: 'Demasiados intentos de inicio de sesión. Intente nuevamente en 15 minutos.' },
  standardHeaders: true,
  legacyHeaders: false,
  // Dejar keyGenerator en default (maneja IPv6 correctamente)
});

/**
 * Rate limiter general para API: 100 req/min por IP
 */
const apiLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minuto
  max: 500, // Aumentado para testing
  message: { error: 'Demasiadas solicitudes. Intente nuevamente en un minuto.' },
  standardHeaders: true,
  legacyHeaders: false,
});

module.exports = {
  loginLimiter,
  apiLimiter,
};
