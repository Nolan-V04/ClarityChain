const supabase = require('../config/supabase');
const logger = require('../utils/logger');

class DonationService {
  async recordDonation(fundId, donorId, amount, txHash = null) {
    try {
      // Record donation in database
      const { data: donation, error: donationError } = await supabase
        .from('donations')
        .insert([
          {
            fund_id: fundId,
            donor_id: donorId,
            amount,
            tx_hash: txHash,
          },
        ])
        .select();

      if (donationError) throw donationError;

      // Update fund current_balance
      const { data: fund, error: fundFetchError } = await supabase
        .from('funds')
        .select('current_balance')
        .eq('id', fundId)
        .single();

      if (fundFetchError) throw fundFetchError;

      const newBalance = (fund.current_balance || 0) + amount;

      const { error: updateError } = await supabase
        .from('funds')
        .update({ current_balance: newBalance })
        .eq('id', fundId);

      if (updateError) throw updateError;

      // Record transaction
      await supabase.from('transactions').insert([
        {
          fund_id: fundId,
          tx_type: 'donation',
          amount,
          tx_hash: txHash,
        },
      ]);

      logger.info('Donation recorded', { fundId, donorId, amount, txHash });
      return { success: true, data: donation[0] };
    } catch (error) {
      logger.error('Error recording donation', { fundId, donorId, error: error.message });
      throw error;
    }
  }

  async getDonations(fundId, limit = 50, offset = 0) {
    try {
      const { data, error } = await supabase
        .from('donations')
        .select('*')
        .eq('fund_id', fundId)
        .order('created_at', { ascending: false })
        .range(offset, offset + limit - 1);

      if (error) throw error;
      return { success: true, data };
    } catch (error) {
      logger.error('Error fetching donations', { fundId, error: error.message });
      throw error;
    }
  }

  async getDonationsByDonor(donorId) {
    try {
      const { data, error } = await supabase
        .from('donations')
        .select('*')
        .eq('donor_id', donorId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return { success: true, data };
    } catch (error) {
      logger.error('Error fetching donor donations', { donorId, error: error.message });
      throw error;
    }
  }
}

module.exports = new DonationService();
