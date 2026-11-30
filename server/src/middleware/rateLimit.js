/**
 * Simple in-memory sliding-window rate limiter for auth endpoints (SRS NFR2 / Appendix B).
 * Skips limiting in test environment so automated tests run unimpeded.
 */
function createRateLimiter({ windowMs = 15 * 60 * 1000, max = 50, message = 'Too many requests, please try again later.' } = {}) {
  const hits = new Map();

  return (req, res, next) => {
    if (process.env.NODE_ENV === 'test') {
      return next();
    }

    const ip = req.ip || req.connection?.remoteAddress || 'unknown';
    const now = Date.now();
    const record = hits.get(ip) || { count: 0, resetTime: now + windowMs };

    if (now > record.resetTime) {
      record.count = 1;
      record.resetTime = now + windowMs;
    } else {
      record.count += 1;
    }

    hits.set(ip, record);

    if (record.count > max) {
      return res.status(429).json({
        error: message,
        details: { retryAfterSeconds: Math.ceil((record.resetTime - now) / 1000) },
      });
    }

    next();
  };
}

module.exports = { createRateLimiter };
