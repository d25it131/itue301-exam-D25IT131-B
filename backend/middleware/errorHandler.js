/**
 * Handles requests to undefined routes with structured 404 JSON.
 */
const notFoundHandler = (req, res) => {
  return res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
};

/**
 * Global Express error handler.
 * Maps Mongoose ValidationError (400), Duplicate key 11000 (409), and CastError (400).
 * Never exposes stack traces to clients.
 */
const globalErrorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';

  if (err.name === 'ValidationError') {
    statusCode = 400;
    const messages = Object.values(err.errors).map((e) => e.message);
    message = messages.join('; ');
  } else if (err.code === 11000) {
    statusCode = 409;
    const duplicateFields = err.keyValue ? Object.keys(err.keyValue).join(', ') : 'field';
    message = `Duplicate value error for: ${duplicateFields}.`;
  } else if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid ${err.path}: ${err.value}.`;
  } else if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid authentication token.';
  } else if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Session expired. Please log in again.';
  } else if (statusCode >= 500) {
    console.error(`[ERROR] ${err.name}: ${err.message}`);
    message = 'Internal server error';
  }

  return res.status(statusCode).json({
    success: false,
    message,
  });
};

module.exports = {
  notFoundHandler,
  globalErrorHandler,
};
