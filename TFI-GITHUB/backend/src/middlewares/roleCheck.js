/**
 * Middleware para verificar que el usuario tiene un rol específico
 */
function requireRole(...rolesPermitidos) {
  return (req, res, next) => {
    if (!req.session || !req.session.rol) {
      return res.status(401).json({ error: 'No autenticado.' });
    }
    if (!rolesPermitidos.includes(req.session.rol)) {
      return res.status(403).json({ error: 'No tiene permisos para esta acción.' });
    }
    next();
  };
}

module.exports = { requireRole };
