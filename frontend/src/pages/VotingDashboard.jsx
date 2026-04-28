import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/useAuth';
import { votingService } from '../services/fundService';
import { VotePanel } from '../components/VotePanel';
import { formatCurrency, formatDate } from '../utils/helpers';

export const VotingDashboard = () => {
  const { isAuthenticated } = useAuth();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(isAuthenticated ? '' : 'Please log in to vote');
  const [selectedRequest, setSelectedRequest] = useState(null);

  const fetchRequests = useCallback(async () => {
    setLoading(true);
    try {
      const response = await votingService.getPendingVotes();
      setRequests(response.data.data || []);
    } catch (err) {
      setError('Error fetching requests');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleSelectRequest = async (request) => {
    setSelectedRequest(request);
    try {
      await votingService.getVotes(request.id);
    } catch (err) {
      console.error('Error fetching votes:', err);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      fetchRequests();
    }
  }, [isAuthenticated, fetchRequests]);

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center text-gray-500">
        <p>Please log in to access the voting dashboard</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold text-gray-800 mb-8">Voting Dashboard</h1>

        {loading ? (
          <div className="text-center text-gray-500">Loading requests...</div>
        ) : error ? (
          <div className="text-center text-red-500">{error}</div>
        ) : requests.length === 0 ? (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-8 text-center">
            <p className="text-gray-600">No pending requests at the moment</p>
          </div>
        ) : (
          <div className="space-y-4">
            {requests.map((request) => (
              <div
                key={request.id}
                onClick={() => handleSelectRequest(request)}
                className="bg-white rounded-lg shadow-md p-6 cursor-pointer hover:shadow-lg transition-shadow"
              >
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-lg font-bold text-gray-800">{request.title}</h3>
                    <p className="text-gray-600 text-sm">{formatDate(request.created_at)}</p>
                  </div>
                  <span className="bg-yellow-100 text-yellow-800 px-3 py-1 rounded-full text-sm font-semibold">
                    Pending
                  </span>
                </div>

                <p className="text-gray-600 mb-4">{request.description}</p>

                <div className="text-lg font-bold text-blue-600">{formatCurrency(request.requested_amount)}</div>

                {selectedRequest?.id === request.id && (
                  <div className="mt-6 pt-6 border-t">
                    <VotePanel
                      request={request}
                      onVoteSuccess={() => fetchRequests()}
                    />
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
