const jwt = require('jsonwebtoken');
const env = require('../config/env');
const User = require('../models/User');

/**
 * Authentication middleware.
 * Verifies JWT token from Authorization header and attaches user to req.user.
 */
async function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        error: 'Authentication required. No token provided.',
        details: null,
      });
    }

    const token = authHeader.split(' ')[1];
    let decoded;
    try {
      decoded = jwt.verify(token, env.JWT_SECRET);
    } catch (jwtErr) {
      return res.status(401).json({
        error: 'Invalid or expired token',
        details: jwtErr.message,
      });
    }

    const user = await User.findById(decoded.user_id).select('-password_hash');
    if (!user || user.status !== 'ACTIVE') {
      return res.status(401).json({
        error: 'User account is inactive or not found',
        details: null,
      });
    }

    req.user = {
      _id: user._id,
      user_id: user._id.toString(),
      email: user.email,
      name: user.name,
      role: user.role,
      status: user.status,
    };

    next();
  } catch (err) {
    return res.status(500).json({
      error: 'Internal authentication error',
      details: err.message,
    });
  }
}

module.exports = authenticate;
