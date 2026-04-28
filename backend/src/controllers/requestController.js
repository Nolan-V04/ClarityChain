const requestService = require('../services/requestService');
const { requestCreateSchema, validateRequest } = require('../utils/validators');
const logger = require('../utils/logger');

class RequestController {
  async createRequest(req, res, next) {
    try {
      const validation = validateRequest(requestCreateSchema, req.body);
      if (!validation.success) {
        return res.status(400).json({ error: 'Validation failed', details: validation.error.errors });
      }

      const { fund_id, ...requestData } = validation.data;
      const result = await requestService.createRequest(fund_id, req.user.id, requestData);

      res.status(201).json(result);
    } catch (error) {
      logger.error('Error in createRequest controller', { error: error.message });
      next(error);
    }
  }

  async getRequest(req, res, next) {
    try {
      const { requestId } = req.params;
      const result = await requestService.getRequest(requestId);

      if (!result.data) {
        return res.status(404).json({ error: 'Request not found' });
      }

      res.json(result);
    } catch (error) {
      logger.error('Error in getRequest controller', { error: error.message });
      next(error);
    }
  }

  async getRequestsByFund(req, res, next) {
    try {
      const { fundId } = req.params;
      const result = await requestService.getRequestsByFund(fundId);
      res.json(result);
    } catch (error) {
      logger.error('Error in getRequestsByFund controller', { error: error.message });
      next(error);
    }
  }
}

module.exports = new RequestController();
