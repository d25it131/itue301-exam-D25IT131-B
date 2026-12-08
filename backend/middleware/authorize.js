/**
 * Role-based authorization middleware.
 * Usage: authorize('doctor') or authorize('patient', 'admin')
 */
const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: you do not have permission to perform this action.',
      });
    }
    return next();
  };
};

module.exports = authorize;
