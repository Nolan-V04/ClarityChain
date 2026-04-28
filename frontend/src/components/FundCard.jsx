import { useState } from 'react';
import { fundService } from '../services/fundService';
import { formatCurrency, getProgressPercentage } from '../utils/helpers';

export const FundCard = ({ fund, onDonate }) => {
  const [loading, setLoading] = useState(false);
  const [summary, setSummary] = useState(null);

  const handleGetDetails = async () => {
    setLoading(true);
    try {
      const response = await fundService.getFundSummary(fund.id);
      setSummary(response.data.data);
    } catch (error) {
      console.error('Error fetching fund summary:', error);
    }
    setLoading(false);
  };

  const progress = getProgressPercentage(
    summary?.current_balance || fund.current_balance || 0,
    fund.goal_amount
  );

  return (
    <div className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow">
      <div className="bg-gradient-to-r from-blue-500 to-blue-600 h-24"></div>

      <div className="p-6">
        <h3 className="text-xl font-bold text-gray-800 mb-2">{fund.name}</h3>
        <p className="text-gray-600 text-sm mb-4 line-clamp-2">{fund.description}</p>

        <div className="mb-4">
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm font-semibold text-gray-700">
              {formatCurrency(summary?.current_balance || fund.current_balance || 0)} / {formatCurrency(fund.goal_amount)}
            </span>
            <span className="text-sm font-semibold text-blue-600">{Math.round(progress)}%</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className="bg-blue-500 h-2 rounded-full transition-all"
              style={{ width: `${progress}%` }}
            ></div>
          </div>
        </div>

        <div className="flex gap-2">
          <button
            onClick={handleGetDetails}
            disabled={loading}
            className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 font-semibold py-2 px-4 rounded-lg transition-colors disabled:opacity-50"
          >
            {loading ? 'Loading...' : 'Details'}
          </button>
          <button
            onClick={() => onDonate(fund)}
            className="flex-1 bg-blue-500 hover:bg-blue-600 text-white font-semibold py-2 px-4 rounded-lg transition-colors"
          >
            Donate
          </button>
        </div>

        <div className="mt-4 text-xs text-gray-500">
          <p>Category: {fund.category}</p>
          <p>ID: {fund.id.substring(0, 8)}...</p>
        </div>
      </div>
    </div>
  );
};
