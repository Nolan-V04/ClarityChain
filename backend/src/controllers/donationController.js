const donationService = require('../services/donationService');
const { donationCreateSchema, validateRequest } = require('../utils/validators');
const logger = require('../utils/logger');

class DonationController {
  async createDonation(req, res, next) {
    try {
      const validation = validateRequest(donationCreateSchema, req.body);
      if (!validation.success) {
        return res.status(400).json({ error: 'Validation failed', details: validation.error.errors });
      }

      const { fund_id, amount } = validation.data;
      const result = await donationService.recordDonation(fund_id, req.user.id, amount);

      res.status(201).json(result);
    } catch (error) {
      logger.error('Error in createDonation controller', { error: error.message });
      next(error);
    }
  }

  async getDonations(req, res, next) {
    try {
      const { fundId } = req.params;
      const { limit = 50, offset = 0 } = req.query;

      const result = await donationService.getDonations(fundId, parseInt(limit), parseInt(offset));
      res.json(result);
    } catch (error) {
      logger.error('Error in getDonations controller', { error: error.message });
      next(error);
    }
  }

  async getDonationsByDonor(req, res, next) {
    try {
      const result = await donationService.getDonationsByDonor(req.user.id);
      res.json(result);
    } catch (error) {
      logger.error('Error in getDonationsByDonor controller', { error: error.message });
      next(error);
    }
  }
}

module.exports = new DonationController();
