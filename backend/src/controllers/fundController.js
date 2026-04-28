const fundService = require('../services/fundService');
const { fundCreateSchema, validateRequest } = require('../utils/validators');
const logger = require('../utils/logger');

class FundController {
  async createFund(req, res, next) {
    try {
      const validation = validateRequest(fundCreateSchema, req.body);
      if (!validation.success) {
        return res.status(400).json({ error: 'Validation failed', details: validation.error.errors });
      }

      const result = await fundService.createFund(req.user.id, validation.data);
      res.status(201).json(result);
    } catch (error) {
      logger.error('Error in createFund controller', { error: error.message });
      next(error);
    }
  }

  async getFunds(req, res, next) {
    try {
      const { category, isActive } = req.query;
      const filters = {};

      if (category) filters.category = category;
      if (isActive !== undefined) filters.isActive = isActive === 'true';

      const result = await fundService.getFunds(filters);
      res.json(result);
    } catch (error) {
      logger.error('Error in getFunds controller', { error: error.message });
      next(error);
    }
  }

  async getFundById(req, res, next) {
    try {
      const { fundId } = req.params;
      const result = await fundService.getFundById(fundId);

      if (!result.data) {
        return res.status(404).json({ error: 'Fund not found' });
      }

      res.json(result);
    } catch (error) {
      logger.error('Error in getFundById controller', { error: error.message });
      next(error);
    }
  }

  async getFundSummary(req, res, next) {
    try {
      const { fundId } = req.params;
      const result = await fundService.getFundSummary(fundId);

      if (!result.data) {
        return res.status(404).json({ error: 'Fund summary not found' });
      }

      res.json(result);
    } catch (error) {
      logger.error('Error in getFundSummary controller', { error: error.message });
      next(error);
    }
  }
}

module.exports = new FundController();
