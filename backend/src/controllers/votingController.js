const votingService = require('../services/votingService');
const { voteSchema, validateRequest } = require('../utils/validators');
const logger = require('../utils/logger');

class VotingController {
  async submitVote(req, res, next) {
    try {
      const validation = validateRequest(voteSchema, req.body);
      if (!validation.success) {
        return res.status(400).json({ error: 'Validation failed', details: validation.error.errors });
      }

      const { request_id, vote, reason } = validation.data;
      const result = await votingService.submitVote(request_id, req.user.id, vote, reason);

      if (!result.success) {
        return res.status(400).json(result);
      }

      res.status(201).json(result);
    } catch (error) {
      logger.error('Error in submitVote controller', { error: error.message });
      next(error);
    }
  }

  async getPendingVotesForUser(req, res, next) {
    try {
      const result = await votingService.getPendingVotesForUser(req.user.id);
      res.json(result);
    } catch (error) {
      logger.error('Error in getPendingVotesForUser controller', { error: error.message });
      next(error);
    }
  }

  async getRequestVotes(req, res, next) {
    try {
      const { requestId } = req.params;
      const result = await votingService.getRequestVotes(requestId);
      res.json(result);
    } catch (error) {
      logger.error('Error in getRequestVotes controller', { error: error.message });
      next(error);
    }
  }

  async getApprovalRate(req, res, next) {
    try {
      const { requestId } = req.params;
      const stats = await votingService.calculateApprovalRate(requestId);
      res.json({ success: true, data: stats });
    } catch (error) {
      logger.error('Error in getApprovalRate controller', { error: error.message });
      next(error);
    }
  }
}

module.exports = new VotingController();
