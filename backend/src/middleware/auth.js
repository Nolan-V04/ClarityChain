const jwt = require('jsonwebtoken');
const logger = require('../utils/logger');

/**
 * JWT verification middleware
 * Expects: Authorization: Bearer <token>
 */
const verifyToken = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    logger.warn('Missing or invalid authorization header', { path: req.path });
    return res.status(401).json({ error: 'Missing or invalid authorization header' });
  }

  const token = authHeader.substring(7);

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    logger.error('Token verification failed', { error: error.message });
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
};

/**
 * Optional JWT verification - continues if token invalid
 */
const verifyTokenOptional = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next();
  }

  const token = authHeader.substring(7);

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
  } catch (error) {
    logger.debug('Optional token verification failed', { error: error.message });
  }

  next();
};

module.exports = {
  verifyToken,
  verifyTokenOptional,
};
