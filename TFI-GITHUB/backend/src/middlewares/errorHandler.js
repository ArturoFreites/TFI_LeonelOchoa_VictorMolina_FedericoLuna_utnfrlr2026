/**
 * Middleware global de manejo de errores
 * Nunca debe filtrar stack traces en producción
 */
const env = require('../config/env');

function errorHandler(err, req, res, next) {
  console.error('Error:', err);

  // Si ya se envió la respuesta, delegar al manejador por defecto
  if (res.headersSent) {
    return next(err);
  }

  const statusCode = err.statusCode || 500;
  const mensaje = err.message || 'Error interno del servidor';

  const respuesta = {
    error: mensaje,
  };

  // Solo mostrar stack en desarrollo
  if (env.nodeEnv === 'development' && err.stack) {
    respuesta.stack = err.stack;
  }

  res.status(statusCode).json(respuesta);
}

module.exports = { errorHandler };
