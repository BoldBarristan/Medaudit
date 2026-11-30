/**
 * Centralized Express Error Handling Middleware.
 * Enforces consistent JSON error format: { error: String, details: Any }
 */
function errorHandler(err, req, res, next) {
  // If headers already sent, delegate to default Express handler
  if (res.headersSent) {
    return next(err);
  }

  const statusCode = err.status || err.statusCode || 500;
  const message = err.message || 'Internal Server Error';

  // Do not expose stack traces or internal secrets in production
  const details = err.details !== undefined ? err.details : (process.env.NODE_ENV === 'development' ? err.stack : null);

  console.error(`[Error] ${req.method} ${req.url} -> Status ${statusCode}: ${message}`);

  res.status(statusCode).json({
    error: message,
    details: details,
  });
}

module.exports = errorHandler;
