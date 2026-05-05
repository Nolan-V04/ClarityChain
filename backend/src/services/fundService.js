const supabase = require('../config/supabase');
const logger = require('../utils/logger');

class FundService {
  async createFund(ownerId, fundData) {
    try {
      const { data, error } = await supabase
        .from('funds')
        .insert([
          {
            owner_id: ownerId,
            name: fundData.name,
            description: fundData.description,
            category: fundData.category,
            goal_amount: fundData.goal_amount,
          },
        ])
        .select();

      if (error) throw error;
      logger.info('Fund created', { fundId: data[0].id });
      return { success: true, data: data[0] };
    } catch (error) {
      logger.error('Error creating fund', { error: error.message });
      throw error;
    }
  }

  async getFunds(filters = {}) {
    try {
      let query = supabase.from('funds').select('*');

      if (filters.category) {
        query = query.eq('category', filters.category);
      }

      if (filters.isActive !== undefined) {
        query = query.eq('is_active', filters.isActive);
      }

      const { data, error } = await query;

      if (error) throw error;
      return { success: true, data };
    } catch (error) {
      logger.error('Error fetching funds', { error: error.message });
      throw error;
    }
  }

  async getFundById(fundId) {
    try {
      const { data, error } = await supabase
        .from('funds')
        .select('*')
        .eq('id', fundId)
        .single();

      if (error) throw error;
      return { success: true, data };
    } catch (error) {
      logger.error('Error fetching fund', { fundId, error: error.message });
      throw error;
    }
  }

  async updateFund(fundId, updates) {
    try {
      const { data, error } = await supabase
        .from('funds')
        .update(updates)
        .eq('id', fundId)
        .select();

      if (error) throw error;
      logger.info('Fund updated', { fundId });
      return { success: true, data: data[0] };
    } catch (error) {
      logger.error('Error updating fund', { fundId, error: error.message });
      throw error;
    }
  }

  async getFundSummary(fundId) {
    try {
      const { data: fund, error: fundError } = await supabase
        .from('funds')
        .select('id, name, goal_amount, current_balance')
        .eq('id', fundId)
        .single();

      if (fundError) throw fundError;

      return {
        success: true,
        data: {
          fund_id: fund.id,
          name: fund.name,
          goal_amount: fund.goal_amount,
          current_balance: fund.current_balance,
          total_donated: fund.current_balance,
        },
      };
    } catch (error) {
      logger.error('Error fetching fund summary', { fundId, error: error.message });
      throw error;
    }
  }
}

module.exports = new FundService();
