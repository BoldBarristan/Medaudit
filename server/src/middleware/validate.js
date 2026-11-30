const { validationResult } = require('express-validator');

/**
 * Middleware that inspects express-validator results.
 * Returns consistent error payload: { error, details }
 */
function validate(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      error: 'Validation failed',
      details: errors.array().map((err) => ({
        field: err.path || err.param,
        message: err.msg,
        value: err.value,
      })),
    });
  }
  next();
}

module.exports = validate;
