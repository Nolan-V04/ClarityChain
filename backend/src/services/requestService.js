const supabase = require('../config/supabase');
const logger = require('../utils/logger');
const { selectRandomDonors } = require('../utils/randomSelection');

class RequestService {
  async createRequest(fundId, requesterId, requestData) {
    try {
      // Create request
      const { data: request, error: requestError } = await supabase
        .from('requests')
        .insert([
          {
            fund_id: fundId,
            requester_id: requesterId,
            title: requestData.title,
            description: requestData.description,
            requested_amount: requestData.requested_amount,
            attachments: requestData.attachments || [],
            status: 'pending',
          },
        ])
        .select();

      if (requestError) throw requestError;

      // Get donors for this fund
      const { data: donations, error: donationsError } = await supabase
        .from('donations')
        .select('donor_id')
        .eq('fund_id', fundId)
        .neq('donor_id', requesterId)
        .order('created_at', { ascending: false });

      if (donationsError) throw donationsError;

      // Get unique donors and select random N
      const uniqueDonors = [...new Set(donations.map((d) => d.donor_id))];
      const numVoters = Math.min(5, uniqueDonors.length); // Select up to 5 donors

      if (uniqueDonors.length === 0) {
        logger.warn('No donors found for fund', { fundId });
        return { success: true, data: request[0], assignedDonors: [] };
      }

      const selectedDonors = selectRandomDonors(uniqueDonors, numVoters);

      // Assign donors and create request_votes records
      const voteRecords = selectedDonors.map((donorId) => ({
        request_id: request[0].id,
        donor_id: donorId,
      }));

      // Insert fund_assigned_donors records
      const assignedRecords = selectedDonors.map((donorId) => ({
        fund_id: fundId,
        donor_id: donorId,
      }));

      // Insert assigned donors (may have duplicates, but UNIQUE constraint handles it)
      await supabase.from('fund_assigned_donors').insert(assignedRecords).select();

      logger.info('Request created with assigned donors', {
        requestId: request[0].id,
        assignedDonors: selectedDonors,
      });

      return { success: true, data: request[0], assignedDonors: selectedDonors };
    } catch (error) {
      logger.error('Error creating request', { fundId, requesterId, error: error.message });
      throw error;
    }
  }

  async getRequest(requestId) {
    try {
      const { data, error } = await supabase
        .from('requests')
        .select('*')
        .eq('id', requestId)
        .single();

      if (error) throw error;
      return { success: true, data };
    } catch (error) {
      logger.error('Error fetching request', { requestId, error: error.message });
      throw error;
    }
  }

  async getRequestsByFund(fundId) {
    try {
      const { data, error } = await supabase
        .from('requests')
        .select('*')
        .eq('fund_id', fundId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return { success: true, data };
    } catch (error) {
      logger.error('Error fetching fund requests', { fundId, error: error.message });
      throw error;
    }
  }

  async updateRequestStatus(requestId, status, approvedAt = null, rejectedAt = null) {
    try {
      const { data, error } = await supabase
        .from('requests')
        .update({
          status,
          approved_at: approvedAt,
          rejected_at: rejectedAt,
        })
        .eq('id', requestId)
        .select();

      if (error) throw error;
      logger.info('Request status updated', { requestId, status });
      return { success: true, data: data[0] };
    } catch (error) {
      logger.error('Error updating request status', { requestId, error: error.message });
      throw error;
    }
  }
}

module.exports = new RequestService();
