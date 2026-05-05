import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import { fundService, requestService } from '../services/fundService';
import { formatCurrency, formatDate, getProgressPercentage } from '../utils/helpers';
import { RequestForm } from './RequestForm';

export const FundDetailView = ({ fundId }) => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [fund, setFund] = useState(null);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showRequestForm, setShowRequestForm] = useState(false);

  const fetchFundData = useCallback(async () => {
    setLoading(true);
    try {
      const [fundRes, requestsRes] = await Promise.all([
        fundService.getFundById(fundId),
        requestService.getRequestsByFund(fundId),
      ]);

      setFund(fundRes.data.data);
      setRequests(requestsRes.data.data);
    } catch (err) {
      setError('Error loading fund data');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [fundId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchFundData();
  }, [fetchFundData]);

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  }

  if (error || !fund) {
    return <div className="min-h-screen flex items-center justify-center text-red-500">{error || 'Fund not found'}</div>;
  }

  const progress = getProgressPercentage(fund.current_balance, fund.goal_amount);

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="mb-6 flex items-center justify-between gap-4">
          <button
            onClick={() => navigate(-1)}
            className="text-sm font-semibold text-gray-600 hover:text-gray-900"
          >
            Back
          </button>
          <span className="text-xs uppercase tracking-wide text-gray-400">Fund Detail</span>
        </div>

        <div className="bg-white rounded-lg shadow-md p-8 mb-8">
          <div className="flex items-start justify-between gap-4 mb-4">
            <div>
              <p className="inline-flex px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-semibold mb-3">{fund.category || 'General'}</p>
              <h1 className="text-3xl font-bold text-gray-800 mb-2">{fund.name}</h1>
            </div>
          </div>

          <p className="text-gray-600 mb-6">{fund.description}</p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div>
              <p className="text-gray-600 text-sm">Current Balance</p>
              <p className="text-2xl font-bold text-blue-600">{formatCurrency(fund.current_balance)}</p>
            </div>
            <div>
              <p className="text-gray-600 text-sm">Goal Amount</p>
              <p className="text-2xl font-bold text-gray-800">{formatCurrency(fund.goal_amount)}</p>
            </div>
            <div>
              <p className="text-gray-600 text-sm">Progress</p>
              <p className="text-2xl font-bold text-green-600">{Math.round(progress)}%</p>
            </div>
          </div>

          <div className="mb-4">
            <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
              <div
                className="bg-blue-500 h-3 rounded-full transition-all"
                style={{ width: `${progress}%` }}
              ></div>
            </div>
          </div>

          <div className="flex gap-4">
            <button
              onClick={() => {
                if (!isAuthenticated) {
                  navigate('/login');
                  return;
                }
                setShowRequestForm(true);
              }}
              className="bg-green-500 hover:bg-green-600 text-white font-semibold py-2 px-6 rounded-lg transition-colors"
            >
              Request Support
            </button>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-md p-8">
          <h2 className="text-2xl font-bold text-gray-800 mb-6">Support Requests</h2>

          {requests.length === 0 ? (
            <p className="text-gray-500">No requests yet</p>
          ) : (
            <div className="space-y-4">
              {requests.map((req) => (
                <div key={req.id} className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50">
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="font-semibold text-lg text-gray-800">{req.title}</h3>
                    <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                      req.status === 'approved'
                        ? 'bg-green-100 text-green-800'
                        : req.status === 'rejected'
                        ? 'bg-red-100 text-red-800'
                        : 'bg-yellow-100 text-yellow-800'
                    }`}>
                      {req.status.charAt(0).toUpperCase() + req.status.slice(1)}
                    </span>
                  </div>
                  <p className="text-gray-600 text-sm mb-3">{req.description}</p>
                  <div className="flex justify-between items-center">
                    <span className="text-lg font-bold text-blue-600">{formatCurrency(req.requested_amount)}</span>
                    <span className="text-sm text-gray-500">{formatDate(req.created_at)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {showRequestForm && (
          <RequestForm
            fund={fund}
            onSuccess={() => {
              setShowRequestForm(false);
              fetchFundData();
              alert('Request created successfully!');
            }}
            onCancel={() => setShowRequestForm(false)}
          />
        )}
      </div>
    </div>
  );
};