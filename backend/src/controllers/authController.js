const authService = require('../services/authService');
const { registerSchema, loginSchema, validateRequest } = require('../utils/validators');
const logger = require('../utils/logger');

class AuthController {
  async register(req, res, next) {
    try {
      const validation = validateRequest(registerSchema, req.body);
      if (!validation.success) {
        return res.status(400).json({ error: 'Validation failed', details: validation.error.errors });
      }

      const { email, password, fullName } = validation.data;
      const result = await authService.register(email, password, fullName);

      if (!result.success) {
        return res.status(400).json({ error: result.error });
      }

      res.status(201).json(result);
    } catch (error) {
      logger.error('Error in register controller', { error: error.message });
      next(error);
    }
  }

  async login(req, res, next) {
    try {
      const validation = validateRequest(loginSchema, req.body);
      if (!validation.success) {
        return res.status(400).json({ error: 'Validation failed', details: validation.error.errors });
      }

      const { email, password } = validation.data;
      const result = await authService.login(email, password);

      if (!result.success) {
        return res.status(401).json({ error: result.error });
      }

      res.json(result);
    } catch (error) {
      logger.error('Error in login controller', { error: error.message });
      next(error);
    }
  }

  async getProfile(req, res, next) {
    try {
      const result = await authService.getUserProfile(req.user.id);

      if (!result.success) {
        return res.status(404).json({ error: result.error });
      }

      res.json(result);
    } catch (error) {
      logger.error('Error in getProfile controller', { error: error.message });
      next(error);
    }
  }

  async logout(req, res, next) {
    try {
      // Logout is handled on the client side by removing token
      // This endpoint can be used for server-side token invalidation if needed
      logger.info('User logged out', { userId: req.user.id });
      res.json({ success: true, message: 'Logged out successfully' });
    } catch (error) {
      logger.error('Error in logout controller', { error: error.message });
      next(error);
    }
  }
}

module.exports = new AuthController();
