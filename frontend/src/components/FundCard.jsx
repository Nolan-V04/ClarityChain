import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { fundService } from '../services/fundService';
import { formatCurrency, getProgressPercentage } from '../utils/helpers';

export const FundCard = ({ fund, onDonate }) => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [summary, setSummary] = useState(null);

  const handleGetDetails = async () => {
    navigate(`/fund/${fund.id}`);
  };

  const progress = getProgressPercentage(
    summary?.current_balance || fund.current_balance || 0,
    fund.goal_amount
  );

  return (
    <div className="bg-white rounded-xl shadow-lg overflow-hidden transform hover:scale-[1.02] transition-all">
      <div className="relative h-36 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500">
        <div className="absolute inset-0 bg-black/10" />
        <div className="absolute top-3 left-3">
          <span className="inline-block bg-white/80 text-gray-800 text-xs font-semibold px-3 py-1 rounded-full shadow">{fund.category || 'General'}</span>
        </div>
      </div>

      <div className="p-6">
        <h3 className="text-lg font-bold text-gray-900 mb-2 truncate">{fund.name}</h3>
        <p className="text-gray-600 text-sm mb-4 line-clamp-3">{fund.description}</p>

        <div className="mb-4">
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm font-medium text-gray-700">
              {formatCurrency(summary?.current_balance || fund.current_balance || 0)} / {formatCurrency(fund.goal_amount)}
            </span>
            <span className="text-sm font-bold text-gray-900">{Math.round(progress)}%</span>
          </div>
          <div className="w-full bg-gray-100 rounded-full h-3 overflow-hidden">
            <div
              className="h-3 rounded-full transition-all"
              style={{ width: `${progress}%`, background: 'linear-gradient(90deg,#7c3aed,#06b6d4)' }}
            ></div>
          </div>
        </div>

        <div className="flex gap-3">
          <button
            onClick={handleGetDetails}
            disabled={loading}
            className="flex-1 bg-gray-50 hover:bg-gray-100 text-gray-800 font-semibold py-2 px-4 rounded-lg transition-colors disabled:opacity-50 border"
          >
            {loading ? 'Loading...' : 'Details'}
          </button>
          <button
            onClick={() => onDonate(fund)}
            className="flex-1 bg-gradient-to-r from-indigo-600 to-cyan-500 hover:from-indigo-700 hover:to-cyan-600 text-white font-semibold py-2 px-4 rounded-lg transition-colors shadow"
          >
            Donate
          </button>
        </div>

        <div className="mt-4 text-xs text-gray-500 flex justify-between items-center">
          <span>ID: {fund.id?.substring(0, 8)}...</span>
          <span className="text-gray-400">{fund.donors_count ? `${fund.donors_count} donors` : ''}</span>
        </div>
      </div>
    </div>
  );
};
