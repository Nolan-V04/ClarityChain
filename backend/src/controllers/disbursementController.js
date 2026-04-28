const supabase = require('../config/supabase');
const logger = require('../utils/logger');

class DisbursementController {
  /**
   * Get approved requests ready for disbursement
   */
  async getApprovedRequests(req, res, next) {
    try {
      const { fundId } = req.params;

      const { data, error } = await supabase
        .from('requests')
        .select('*')
        .eq('fund_id', fundId)
        .eq('status', 'approved')
        .order('approved_at', { ascending: true });

      if (error) throw error;
      res.json({ success: true, data });
    } catch (error) {
      logger.error('Error fetching approved requests', { error: error.message });
      next(error);
    }
  }

  /**
   * Execute disbursement for an approved request
   */
  async disburse(req, res, next) {
    try {
      const { requestId } = req.params;
      const { recipientWalletAddress, transactionHash } = req.body;

      // Get request details
      const { data: request, error: requestError } = await supabase
        .from('requests')
        .select('id, fund_id, requested_amount, status, requester_id')
        .eq('id', requestId)
        .single();

      if (requestError || !request) {
        return res.status(404).json({ error: 'Request not found' });
      }

      if (request.status !== 'approved') {
        return res.status(400).json({ error: 'Request must be approved before disbursement' });
      }

      // Get fund details
      const { data: fund, error: fundError } = await supabase
        .from('funds')
        .select('id, current_amount, owner_id')
        .eq('id', request.fund_id)
        .single();

      if (fundError || !fund) {
        return res.status(404).json({ error: 'Fund not found' });
      }

      // Check if fund has enough balance
      if (fund.current_amount < request.requested_amount) {
        return res.status(400).json({ error: 'Insufficient fund balance' });
      }

      // Only fund owner can disburse
      if (fund.owner_id !== req.user.id) {
        return res.status(403).json({ error: 'Only fund owner can disburse' });
      }

      // Update request status to disbursed
      const { error: updateError } = await supabase
        .from('requests')
        .update({
          status: 'disbursed',
          disbursed_at: new Date(),
          recipient_wallet: recipientWalletAddress,
          transaction_hash: transactionHash,
        })
        .eq('id', requestId);

      if (updateError) throw updateError;

      // Update fund balance
      const { error: fundUpdateError } = await supabase
        .from('funds')
        .update({
          current_amount: fund.current_amount - request.requested_amount,
        })
        .eq('id', request.fund_id);

      if (fundUpdateError) throw fundUpdateError;

      logger.info('Disbursement executed', {
        requestId,
        amount: request.requested_amount,
        recipient: recipientWalletAddress,
        transactionHash,
      });

      res.json({
        success: true,
        message: 'Disbursement executed successfully',
        data: {
          requestId,
          amount: request.requested_amount,
          recipientWalletAddress,
          transactionHash,
        },
      });
    } catch (error) {
      logger.error('Error executing disbursement', { error: error.message });
      next(error);
    }
  }

  /**
   * Get disbursement history for a fund
   */
  async getDisbursementHistory(req, res, next) {
    try {
      const { fundId } = req.params;

      const { data, error } = await supabase
        .from('requests')
        .select('id, title, requested_amount, disbursed_at, recipient_wallet, transaction_hash')
        .eq('fund_id', fundId)
        .eq('status', 'disbursed')
        .order('disbursed_at', { ascending: false });

      if (error) throw error;
      res.json({ success: true, data });
    } catch (error) {
      logger.error('Error fetching disbursement history', { error: error.message });
      next(error);
    }
  }
}

module.exports = new DisbursementController();
