/**
 * Middleware de autenticación: verifica que haya sesión activa
 */
function requireAuth(req, res, next) {
  if (!req.session || !req.session.id_usuario || !req.session.rol) {
    return res.status(401).json({ error: 'No autenticado. Iniciar sesión.' });
  }
  next();
}

module.exports = { requireAuth };
