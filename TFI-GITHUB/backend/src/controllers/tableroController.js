/**
 * Controlador de tableros (dashboard) para cada rol
 */
const tableroService = require('../services/tableroService');

/**
 * GET /api/tablero/admin
 * Obtiene el tablero completo del administrador
 */
async function getTableroAdmin(req, res, next) {
  try {
    const tablero = await tableroService.getTableroAdmin();
    res.json(tablero);
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/tablero/entrenador
 * Obtiene el tablero del entrenador
 */
async function getTableroEntrenador(req, res, next) {
  try {
    const tablero = await tableroService.getTableroEntrenador(req.session.id_usuario);
    res.json(tablero);
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/tablero/practicante
 * Obtiene el tablero del practicante
 */
async function getTableroPracticante(req, res, next) {
  try {
    const tablero = await tableroService.getTableroPracticante(req.session.id_usuario);
    res.json(tablero);
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getTableroAdmin,
  getTableroEntrenador,
  getTableroPracticante
};
