const supabase = require('../config/supabase');
const logger = require('../utils/logger');
const emailService = require('./emailService');

class WeightedVotingService {
  /**
   * Create a new voting session for a request
   * Selects random donors weighted by their contribution amount
   */
  async initiateVotingSession(fundId, requestId, votingDurationHours = 72) {
    try {
      // Get request details
      const { data: request, error: reqError } = await supabase
        .from('requests')
        .select('*')
        .eq('id', requestId)
        .single();

      if (reqError) throw reqError;

      // Get all donors who donated to this fund with their weights
      const { data: donors, error: donorsError } = await supabase
        .from('donation_weights')
        .select('*')
        .eq('fund_id', fundId)
        .neq('donor_id', request.requester_id); // Exclude requester

      if (donorsError) throw donorsError;

      if (donors.length === 0) {
        logger.warn('No donors found for voting', { fundId, requestId });
        return {
          success: false,
          error: 'No donors available for voting on this fund',
        };
      }

      // Select up to 5 random donors, weighted by donation amount
      const selectedDonors = this.selectWeightedRandomDonors(donors, Math.min(5, donors.length));

      // Assign voters with their weights
      const assignedVoters = selectedDonors.map((donor) => ({
        request_id: requestId,
        fund_id: fundId,
        donor_id: donor.donor_id,
        donor_weight: donor.donation_weight,
      }));

      // Insert assigned voters
      const { data: inserted, error: insertError } = await supabase
        .from('assigned_voters_with_weight')
        .insert(assignedVoters)
        .select();

      if (insertError) throw insertError;

      // Initialize voting state
      const { data: votingState, error: stateError } = await supabase
        .rpc('initialize_voting_session', {
          p_request_id: requestId,
          p_voting_duration_hours: votingDurationHours,
        });

      if (stateError) throw stateError;

      // Send notification emails to selected voters
      await this.sendVoterNotifications(requestId, request, selectedDonors);

      logger.info('Voting session initiated', {
        requestId,
        selectedVoters: selectedDonors.length,
        totalWeight: selectedDonors.reduce((sum, d) => sum + d.donation_weight, 0),
      });

      return {
        success: true,
        data: {
          votingSessionId: votingState,
          selectedVoters: selectedDonors.length,
          assignedVoters: inserted,
        },
      };
    } catch (error) {
      logger.error('Error initiating voting session', { fundId, requestId, error: error.message });
      throw error;
    }
  }

  /**
   * Select N random donors weighted by their donation amounts
   * Donors with higher contributions have better chance of being selected
   */
  selectWeightedRandomDonors(donors, count) {
    if (donors.length <= count) return donors;

    const selected = [];
    const remaining = [...donors];

    for (let i = 0; i < count && remaining.length > 0; i++) {
      // Calculate total weight of remaining donors
      const totalWeight = remaining.reduce((sum, d) => sum + d.donation_weight, 0);

      // Generate random number weighted by donation amounts
      let randomValue = Math.random() * totalWeight;
      let selectedIndex = 0;

      for (let j = 0; j < remaining.length; j++) {
        randomValue -= remaining[j].donation_weight;
        if (randomValue <= 0) {
          selectedIndex = j;
          break;
        }
      }

      // Add selected donor to result
      selected.push(remaining[selectedIndex]);

      // Remove from remaining to avoid duplicates
      remaining.splice(selectedIndex, 1);
    }

    return selected;
  }

  /**
   * Submit a weighted vote
   */
  async submitWeightedVote(requestId, donorId, vote, reason = null) {
    try {
      // Check if donor is assigned to vote on this request
      const { data: assigned, error: assignError } = await supabase
        .from('assigned_voters_with_weight')
        .select('*')
        .eq('request_id', requestId)
        .eq('donor_id', donorId)
        .single();

      if (assignError || !assigned) {
        return {
          success: false,
          error: 'You are not authorized to vote on this request',
        };
      }

      if (assigned.has_voted) {
        return {
          success: false,
          error: 'You have already voted on this request',
        };
      }

      // Check if voting deadline has passed
      const { data: votingState, error: stateError } = await supabase
        .from('request_voting_state')
        .select('*')
        .eq('request_id', requestId)
        .single();

      if (stateError) throw stateError;

      if (new Date(votingState.expires_at) < new Date()) {
        return {
          success: false,
          error: 'Voting period has ended for this request',
        };
      }

      // Insert vote (weight will be set by trigger)
      const { data: voteData, error: voteError } = await supabase
        .from('request_votes')
        .insert([
          {
            request_id: requestId,
            donor_id: donorId,
            vote,
            reason: reason || null,
            voter_weight: assigned.donor_weight, // Set initial weight
          },
        ])
        .select();

      if (voteError) throw voteError;

      logger.info('Weighted vote submitted', {
        requestId,
        donorId,
        vote,
        weight: assigned.donor_weight,
      });

      // Get updated voting stats
      const stats = await this.getVotingStats(requestId);

      return {
        success: true,
        data: voteData[0],
        votingStats: stats,
      };
    } catch (error) {
      logger.error('Error submitting vote', { requestId, donorId, error: error.message });
      throw error;
    }
  }

  /**
   * Get current weighted voting statistics for a request
   */
  async getVotingStats(requestId) {
    try {
      const { data: stats, error } = await supabase
        .rpc('calculate_weighted_approval', { p_request_id: requestId });

      if (error) throw error;

      const result = stats[0] || {};

      return {
        totalVoters: result.total_voters || 0,
        votesReceived: result.votes_received || 0,
        totalWeight: parseFloat(result.total_weight) || 0,
        approveWeight: parseFloat(result.approve_weight) || 0,
        rejectWeight: parseFloat(result.reject_weight) || 0,
        approvalPercentage: parseFloat(result.approval_percentage) || 0,
        isApproved: result.is_approved || false,
        votesRemaining: (result.total_voters || 0) - (result.votes_received || 0),
      };
    } catch (error) {
      logger.error('Error calculating voting stats', { requestId, error: error.message });
      throw error;
    }
  }

  /**
   * Check and finalize voting if deadline has passed or all voters have voted
   */
  async checkAndFinalizeVoting(requestId) {
    try {
      const { data: votingState, error: stateError } = await supabase
        .from('request_voting_state')
        .select('*')
        .eq('request_id', requestId)
        .single();

      if (stateError) throw stateError;

      if (votingState.finalized) {
        return {
          success: true,
          message: 'Already finalized',
          data: votingState,
        };
      }

      const now = new Date();
      const expiresAt = new Date(votingState.expires_at);
      const stats = await this.getVotingStats(requestId);

      // Check if all voters have voted
      const allVoted = stats.votesReceived >= stats.totalVoters;

      // If not all voted and deadline not passed, return current status
      if (!allVoted && now < expiresAt) {
        return {
          success: false,
          error: 'Voting still in progress',
          stats,
        };
      }

      // Finalize voting
      let finalDecision = 'expired'; // Default if no votes received
      let finalStatus = 'expired';

      if (stats.votesReceived > 0) {
        if (stats.isApproved) {
          finalDecision = 'approved';
          finalStatus = 'approved';
        } else {
          finalDecision = 'rejected';
          finalStatus = 'rejected';
        }
      }

      // Update voting state
      const { error: updateStateError } = await supabase
        .from('request_voting_state')
        .update({
          finalized: true,
          final_decision: finalDecision,
          finalized_at: now,
        })
        .eq('request_id', requestId);

      if (updateStateError) throw updateStateError;

      // Update request status
      const updateData = { status: finalStatus };
      if (finalDecision === 'approved') {
        updateData.approved_at = now;
      } else if (finalDecision === 'rejected') {
        updateData.rejected_at = now;
      }

      const { error: updateReqError } = await supabase
        .from('requests')
        .update(updateData)
        .eq('id', requestId);

      if (updateReqError) throw updateReqError;

      // Send finalization notification
      await this.sendFinalizationNotifications(requestId, finalDecision, stats);

      logger.info('Voting finalized', {
        requestId,
        finalDecision,
        stats,
      });

      return {
        success: true,
        message: 'Voting finalized',
        finalDecision,
        stats,
      };
    } catch (error) {
      logger.error('Error finalizing voting', { requestId, error: error.message });
      throw error;
    }
  }

  /**
   * Get voting details for a request
   */
  async getVotingDetails(requestId) {
    try {
      // Get voting state
      const { data: votingState, error: stateError } = await supabase
        .from('request_voting_state')
        .select('*')
        .eq('request_id', requestId)
        .single();

      if (stateError) throw stateError;

      // Get assigned voters
      const { data: assignedVoters, error: votersError } = await supabase
        .from('assigned_voters_with_weight')
        .select('*')
        .eq('request_id', requestId)
        .order('assigned_at', { ascending: false });

      if (votersError) throw votersError;

      // Get votes cast
      const { data: votes, error: votesError } = await supabase
        .from('request_votes')
        .select('*')
        .eq('request_id', requestId);

      if (votesError) throw votesError;

      // Get voting stats
      const stats = await this.getVotingStats(requestId);

      return {
        success: true,
        data: {
          votingState,
          assignedVoters,
          votes,
          stats,
          timeRemaining: votingState.finalized
            ? 0
            : Math.max(0, (new Date(votingState.expires_at) - new Date()) / 1000),
        },
      };
    } catch (error) {
      logger.error('Error fetching voting details', { requestId, error: error.message });
      throw error;
    }
  }

  /**
   * Send notification emails to selected voters
   */
  async sendVoterNotifications(requestId, request, selectedDonors) {
    try {
      // Get full donor profiles
      const donorIds = selectedDonors.map((d) => d.donor_id);
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('*')
        .in('id', donorIds);

      if (profilesError) throw profilesError;

      // Send email to each voter
      const notifications = [];
      for (const profile of profiles) {
        try {
          await emailService.sendVotingInvitation({
            voterEmail: profile.email,
            voterName: profile.full_name || 'Valued Donor',
            requestTitle: request.title,
            requestDescription: request.description,
            requestAmount: request.requested_amount,
            votingDeadline: new Date(Date.now() + 72 * 60 * 60 * 1000), // 72 hours
            votingLink: `${process.env.FRONTEND_URL}/voting?request=${requestId}`,
          });

          notifications.push({
            request_id: requestId,
            voter_id: profile.id,
            notification_type: 'vote_request',
            email: profile.email,
            status: 'sent',
          });

          logger.info('Voting invitation sent', {
            requestId,
            voterEmail: profile.email,
          });
        } catch (emailError) {
          logger.error('Failed to send voting invitation', {
            requestId,
            voterEmail: profile.email,
            error: emailError.message,
          });

          notifications.push({
            request_id: requestId,
            voter_id: profile.id,
            notification_type: 'vote_request',
            email: profile.email,
            status: 'failed',
          });
        }
      }

      // Log all notifications to database
      if (notifications.length > 0) {
        await supabase.from('voter_notifications').insert(notifications);
      }

      return { success: true, sentCount: notifications.length };
    } catch (error) {
      logger.error('Error sending voter notifications', { requestId, error: error.message });
      // Don't throw - voting should continue even if email fails
      return { success: false, error: error.message };
    }
  }

  /**
   * Send finalization notification to all voters
   */
  async sendFinalizationNotifications(requestId, finalDecision, stats) {
    try {
      // Get request and voters
      const { data: request, error: reqError } = await supabase
        .from('requests')
        .select('*')
        .eq('id', requestId)
        .single();

      if (reqError) throw reqError;

      const { data: voters, error: votersError } = await supabase
        .from('assigned_voters_with_weight')
        .select('profiles(id, email, full_name)')
        .eq('request_id', requestId);

      if (votersError) throw votersError;

      // Send finalization email to each voter
      for (const voter of voters) {
        try {
          await emailService.sendVotingFinalized({
            voterEmail: voter.profiles.email,
            voterName: voter.profiles.full_name || 'Valued Donor',
            requestTitle: request.title,
            finalDecision,
            approvalPercentage: stats.approvalPercentage,
            votesReceived: stats.votesReceived,
            totalVoters: stats.totalVoters,
          });
        } catch (emailError) {
          logger.error('Failed to send finalization email', {
            requestId,
            voterId: voter.profiles.id,
            error: emailError.message,
          });
        }
      }

      return { success: true };
    } catch (error) {
      logger.error('Error sending finalization notifications', {
        requestId,
        error: error.message,
      });
      return { success: false, error: error.message };
    }
  }

  /**
   * Handle timeout voting (cron job)
   */
  async handleExpiredVoting() {
    try {
      const { data: result, error } = await supabase
        .rpc('finalize_expired_voting');

      if (error) throw error;

      logger.info('Expired voting handled', {
        finalizedCount: result[0].finalized_count,
        approvedCount: result[0].approved_count,
        rejectedCount: result[0].rejected_count,
      });

      return { success: true, result: result[0] };
    } catch (error) {
      logger.error('Error handling expired voting', { error: error.message });
      throw error;
    }
  }
}

module.exports = new WeightedVotingService();
