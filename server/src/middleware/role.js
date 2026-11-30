/**
 * Role-based authorization middleware.
 * Usage: requireRole('ADMIN'), requireRole('REVIEWER', 'ADMIN')
 */
function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        error: 'Authentication required',
        details: null,
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        error: 'Forbidden: Insufficient privileges',
        details: `Required role(s): ${allowedRoles.join(', ')}. User role: ${req.user.role}`,
      });
    }

    next();
  };
}

module.exports = requireRole;
