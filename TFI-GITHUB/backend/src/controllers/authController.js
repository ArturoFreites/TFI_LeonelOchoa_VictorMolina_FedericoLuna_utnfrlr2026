/**
 * Controlador de autenticación
 */
const authService = require('../services/authService');

/**
 * POST /api/auth/login
 */
async function login(req, res, next) {
  try {
    const { usuario, contrasena } = req.body;

    if (!usuario || !contrasena) {
      return res.status(400).json({ error: 'Usuario y contraseña son requeridos' });
    }

    const result = await authService.login(usuario, contrasena);

    if (!result.success) {
      return res.status(401).json({ error: result.message });
    }

    // Guardar en sesión
    req.session.id_usuario = result.user.id_usuario;
    req.session.nombre = result.user.nombre;
    req.session.rol = result.user.rol;
    req.session.id_practicante = result.user.id_practicante || null;
    req.session.id_entrenador = result.user.id_entrenador || null;

    res.json({
      success: true,
      user: result.user,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/auth/logout
 */
async function logout(req, res, next) {
  try {
    req.session.destroy((err) => {
      if (err) {
        return res.status(500).json({ error: 'Error al cerrar sesión' });
      }
      res.json({ success: true });
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/yo
 * Devuelve el usuario actual de la sesión
 */
async function getCurrentUser(req, res, next) {
  try {
    if (!req.session.id_usuario) {
      return res.status(401).json({ error: 'No autenticado' });
    }

    const user = await authService.getCurrentUser(req.session.id_usuario);
    if (!user) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }

    res.json({ user });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  login,
  logout,
  getCurrentUser,
};
