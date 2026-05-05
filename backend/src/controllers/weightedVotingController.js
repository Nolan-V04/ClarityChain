const weightedVotingService = require('../services/weightedVotingService');
const { validateRequest } = require('../utils/validators');
const logger = require('../utils/logger');
const z = require('zod');

class WeightedVotingController {
  /**
   * POST /api/voting/initiate
   * Initiate a voting session for a request
   */
  async initiateVoting(req, res, next) {
    try {
      const schema = z.object({
        fundId: z.string().uuid(),
        requestId: z.string().uuid(),
        votingDurationHours: z.number().int().positive().optional().default(72),
      });

      const validation = validateRequest(schema, req.body);
      if (!validation.success) {
        return res.status(400).json({ error: 'Validation failed', details: validation.error.errors });
      }

      const { fundId, requestId, votingDurationHours } = validation.data;

      // Check if user is admin or fund owner (authorization)
      // This should be added to your auth middleware
      const result = await weightedVotingService.initiateVotingSession(
        fundId,
        requestId,
        votingDurationHours
      );

      if (!result.success) {
        return res.status(400).json({ error: result.error });
      }

      res.status(201).json({
        success: true,
        data: result.data,
        message: `Voting initiated for ${result.data.selectedVoters} donors`,
      });
    } catch (error) {
      logger.error('Error in initiateVoting controller', { error: error.message });
      next(error);
    }
  }

  /**
   * POST /api/voting/vote
   * Submit a weighted vote
   */
  async submitVote(req, res, next) {
    try {
      const schema = z.object({
        requestId: z.string().uuid(),
        vote: z.boolean(),
        reason: z.string().max(500).optional(),
      });

      const validation = validateRequest(schema, req.body);
      if (!validation.success) {
        return res.status(400).json({ error: 'Validation failed', details: validation.error.errors });
      }

      const { requestId, vote, reason } = validation.data;
      const donorId = req.user.id; // From auth middleware

      const result = await weightedVotingService.submitWeightedVote(
        requestId,
        donorId,
        vote,
        reason
      );

      if (!result.success) {
        return res.status(400).json({ error: result.error });
      }

      res.status(201).json({
        success: true,
        data: result.data,
        votingStats: result.votingStats,
        message: 'Vote submitted successfully',
      });
    } catch (error) {
      logger.error('Error in submitVote controller', { error: error.message });
      next(error);
    }
  }

  /**
   * GET /api/voting/:requestId/stats
   * Get voting statistics for a request
   */
  async getVotingStats(req, res, next) {
    try {
      const { requestId } = req.params;

      if (!requestId || !/^[0-9a-f-]{36}$/i.test(requestId)) {
        return res.status(400).json({ error: 'Invalid request ID' });
      }

      const stats = await weightedVotingService.getVotingStats(requestId);

      res.json({
        success: true,
        data: stats,
      });
    } catch (error) {
      logger.error('Error in getVotingStats controller', { error: error.message });
      next(error);
    }
  }

  /**
   * GET /api/voting/:requestId/details
   * Get full voting details for a request
   */
  async getVotingDetails(req, res, next) {
    try {
      const { requestId } = req.params;

      if (!requestId || !/^[0-9a-f-]{36}$/i.test(requestId)) {
        return res.status(400).json({ error: 'Invalid request ID' });
      }

      const result = await weightedVotingService.getVotingDetails(requestId);

      if (!result.success) {
        return res.status(400).json({ error: result.error });
      }

      res.json(result);
    } catch (error) {
      logger.error('Error in getVotingDetails controller', { error: error.message });
      next(error);
    }
  }

  /**
   * POST /api/voting/:requestId/finalize
   * Manually finalize voting (usually called by admin or cron)
   */
  async finalizeVoting(req, res, next) {
    try {
      const { requestId } = req.params;

      if (!requestId || !/^[0-9a-f-]{36}$/i.test(requestId)) {
        return res.status(400).json({ error: 'Invalid request ID' });
      }

      // Check authorization - only admin can finalize manually
      // Add proper authorization check here
      if (req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Only admins can manually finalize voting' });
      }

      const result = await weightedVotingService.checkAndFinalizeVoting(requestId);

      if (!result.success) {
        return res.status(400).json({ error: result.error });
      }

      res.json({
        success: true,
        data: result,
        message: `Voting finalized: ${result.finalDecision}`,
      });
    } catch (error) {
      logger.error('Error in finalizeVoting controller', { error: error.message });
      next(error);
    }
  }

  /**
   * POST /api/voting/handle-expired
   * Handle all expired voting sessions (cron job endpoint)
   */
  async handleExpiredVoting(req, res, next) {
    try {
      // Verify this is called from cron (check cron secret)
      const cronSecret = req.headers['x-cron-secret'];
      if (cronSecret !== process.env.CRON_SECRET) {
        return res.status(401).json({ error: 'Unauthorized' });
      }

      const result = await weightedVotingService.handleExpiredVoting();

      res.json({
        success: true,
        data: result.result,
        message: 'Expired voting processed',
      });
    } catch (error) {
      logger.error('Error in handleExpiredVoting controller', { error: error.message });
      next(error);
    }
  }

  /**
   * GET /api/voting/pending/:userId
   * Get pending voting requests for a user
   */
  async getPendingVotesForUser(req, res, next) {
    try {
      const { userId } = req.params;

      // Check authorization - users can only see their own pending votes
      if (req.user.id !== userId && req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Unauthorized' });
      }

      const supabase = require('../config/supabase');

      // Get assigned voters' requests where user hasn't voted
      const { data: assignedVoters, error: assignError } = await supabase
        .from('assigned_voters_with_weight')
        .select('request_id')
        .eq('donor_id', userId)
        .eq('has_voted', false);

      if (assignError) throw assignError;

      const requestIds = assignedVoters.map((av) => av.request_id);

      if (requestIds.length === 0) {
        return res.json({
          success: true,
          data: [],
        });
      }

      // Get request details
      const { data: requests, error: reqError } = await supabase
        .from('requests')
        .select(
          `
          id,
          title,
          description,
          requested_amount,
          fund_id,
          created_at,
          status,
          expires_at
        `
        )
        .in('id', requestIds)
        .eq('status', 'voting')
        .order('created_at', { ascending: false });

      if (reqError) throw reqError;

      // Enrich with voting stats
      const requestsWithStats = await Promise.all(
        requests.map(async (req) => {
          const stats = await weightedVotingService.getVotingStats(req.id);
          return {
            ...req,
            votingStats: stats,
            timeRemaining: Math.max(0, (new Date(req.expires_at) - new Date()) / 1000),
          };
        })
      );

      res.json({
        success: true,
        data: requestsWithStats,
      });
    } catch (error) {
      logger.error('Error in getPendingVotesForUser controller', { error: error.message });
      next(error);
    }
  }

  /**
   * POST /api/voting/send-reminders
   * Send voting reminders to users with pending votes (cron job endpoint)
   */
  async sendVotingReminders(req, res, next) {
    try {
      const cronSecret = req.headers['x-cron-secret'];
      if (cronSecret !== process.env.CRON_SECRET) {
        return res.status(401).json({ error: 'Unauthorized' });
      }

      const supabase = require('../config/supabase');

      // Get all active voting sessions expiring in next 24 hours
      const tomorrow = new Date();
      tomorrow.setHours(tomorrow.getHours() + 24);

      const { data: votingStates, error } = await supabase
        .from('request_voting_state')
        .select('request_id, expires_at')
        .eq('finalized', false)
        .gte('expires_at', new Date().toISOString())
        .lte('expires_at', tomorrow.toISOString());

      if (error) throw error;

      let remindersSent = 0;

      // Send reminders to voters who haven't voted yet
      for (const votingState of votingStates) {
        const hoursRemaining = Math.ceil(
          (new Date(votingState.expires_at) - new Date()) / (1000 * 60 * 60)
        );

        // Get request details
        const { data: request, error: reqError } = await supabase
          .from('requests')
          .select('*')
          .eq('id', votingState.request_id)
          .single();

        if (reqError) continue;

        // Get voters who haven't voted yet
        const { data: pendingVoters, error: votersError } = await supabase
          .from('assigned_voters_with_weight')
          .select('donor_id, profiles(id, email, full_name)')
          .eq('request_id', votingState.request_id)
          .eq('has_voted', false);

        if (votersError) continue;

        // Send reminder to each pending voter
        for (const voter of pendingVoters) {
          try {
            const emailService = require('../services/emailService');
            await emailService.sendVotingReminder({
              voterEmail: voter.profiles.email,
              voterName: voter.profiles.full_name || 'Voter',
              requestTitle: request.title,
              requestAmount: request.requested_amount,
              hoursRemaining,
              votingLink: `${process.env.FRONTEND_URL}/voting?request=${votingState.request_id}`,
            });

            remindersSent++;
          } catch (emailError) {
            logger.error('Failed to send voting reminder', {
              voterId: voter.donor_id,
              requestId: votingState.request_id,
              error: emailError.message,
            });
          }
        }
      }

      res.json({
        success: true,
        data: {
          remindersSent,
        },
        message: `Sent ${remindersSent} voting reminders`,
      });
    } catch (error) {
      logger.error('Error in sendVotingReminders controller', { error: error.message });
      next(error);
    }
  }
}

module.exports = new WeightedVotingController();
