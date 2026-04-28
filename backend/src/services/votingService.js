const supabase = require('../config/supabase');
const logger = require('../utils/logger');
const requestService = require('./requestService');

class VotingService {
  async submitVote(requestId, donorId, vote, reason = null) {
    try {
      // Check if already voted
      const { data: existingVote, error: checkError } = await supabase
        .from('request_votes')
        .select('*')
        .eq('request_id', requestId)
        .eq('donor_id', donorId)
        .single();

      if (checkError && checkError.code !== 'PGRST116') throw checkError; // PGRST116 = no rows found
      if (existingVote) {
        return { success: false, error: 'Already voted on this request' };
      }

      // Insert vote
      const { data, error } = await supabase
        .from('request_votes')
        .insert([
          {
            request_id: requestId,
            donor_id: donorId,
            vote,
            reason: reason || null,
          },
        ])
        .select();

      if (error) throw error;

      logger.info('Vote submitted', { requestId, donorId, vote });

      // Check if all assigned donors have voted
      await this.checkVotingComplete(requestId);

      return { success: true, data: data[0] };
    } catch (error) {
      logger.error('Error submitting vote', { requestId, donorId, error: error.message });
      throw error;
    }
  }

  async getRequestVotes(requestId) {
    try {
      const { data, error } = await supabase
        .from('request_votes')
        .select('*')
        .eq('request_id', requestId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return { success: true, data };
    } catch (error) {
      logger.error('Error fetching votes', { requestId, error: error.message });
      throw error;
    }
  }

  async getPendingVotesForUser(userId) {
    try {
      // Get requests where user hasn't voted yet and is assigned
      const { data: requests, error } = await supabase
        .from('requests')
        .select('id, title, description, requested_amount, status, fund_id, created_at')
        .eq('status', 'pending');

      if (error) throw error;

      // Filter requests where user hasn't voted
      const pendingRequests = [];
      for (const request of requests) {
        const { data: userVote, error: voteError } = await supabase
          .from('request_votes')
          .select('id')
          .eq('request_id', request.id)
          .eq('donor_id', userId)
          .single();

        if (voteError && voteError.code !== 'PGRST116') throw voteError;
        if (!userVote) {
          // User hasn't voted on this request
          pendingRequests.push(request);
        }
      }

      return { success: true, data: pendingRequests };
    } catch (error) {
      logger.error('Error fetching pending votes for user', { userId, error: error.message });
      throw error;
    }
  }

  async calculateApprovalRate(requestId) {
    try {
      const { data: votes, error } = await supabase
        .from('request_votes')
        .select('vote')
        .eq('request_id', requestId);

      if (error) throw error;

      if (votes.length === 0) {
        return { approvalRate: 0, totalVotes: 0, approves: 0, rejects: 0 };
      }

      const approves = votes.filter((v) => v.vote === true).length;
      const rejects = votes.filter((v) => v.vote === false).length;
      const approvalRate = approves / votes.length;

      return {
        approvalRate,
        totalVotes: votes.length,
        approves,
        rejects,
      };
    } catch (error) {
      logger.error('Error calculating approval rate', { requestId, error: error.message });
      throw error;
    }
  }

  async checkVotingComplete(requestId) {
    try {
      // Get request
      const { data: request, error: requestError } = await supabase
        .from('requests')
        .select('*')
        .eq('id', requestId)
        .single();

      if (requestError) throw requestError;

      // Get assigned voters count
      const { data: voteCounts, error: voteError } = await supabase
        .rpc('get_assigned_voter_count', { request_id: requestId });

      if (voteError) {
        logger.debug('Cannot check voting complete (RPC not available)', { requestId });
        return;
      }

      // Alternative: get votes directly
      const { data: votes, error: votesFetchError } = await supabase
        .from('request_votes')
        .select('count', { count: 'exact' })
        .eq('request_id', requestId);

      if (votesFetchError) throw votesFetchError;

      // If approval >= 60%, approve; else reject
      const stats = await this.calculateApprovalRate(requestId);

      if (stats.totalVotes >= 3) {
        // Need at least 3 votes to decide
        if (stats.approvalRate >= 0.6) {
          await requestService.updateRequestStatus(requestId, 'approved', new Date());
          logger.info('Request approved by voting', { requestId, approvalRate: stats.approvalRate });
        } else {
          await requestService.updateRequestStatus(requestId, 'rejected', null, new Date());
          logger.info('Request rejected by voting', { requestId, approvalRate: stats.approvalRate });
        }
      }
    } catch (error) {
      logger.debug('Error checking voting complete', { requestId, error: error.message });
    }
  }
}

module.exports = new VotingService();
