import { useState } from 'react';
import { votingService } from '../services/fundService';
import { blockchainService } from '../services/blockchainService';

export const VotePanel = ({ request, onVoteSuccess }) => {
  const [voted, setVoted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [reason, setReason] = useState('');
  const [stats, setStats] = useState(null);

  const handleVote = async (approval) => {
    setLoading(true);
    try {
      // Submit vote to backend
      await votingService.submitVote({
        request_id: request.id,
        vote: approval,
        reason: reason || undefined,
      });

      // Try to record on blockchain (non-blocking)
      const blockchainResult = await blockchainService.recordVote(request.id, approval);
      if (blockchainResult.success && blockchainResult.blockchain) {
        console.log('Vote recorded on blockchain:', blockchainResult.transactionHash);
      }

      setVoted(true);
      setReason('');

      // Fetch updated stats
      const response = await votingService.getApprovalRate(request.id);
      setStats(response.data.data);

      onVoteSuccess();
    } catch (error) {
      console.error('Error voting:', error);
      alert(error.response?.data?.error || 'Error submitting vote');
    } finally {
      setLoading(false);
    }
  };

  const handleGetStats = async () => {
    try {
      const response = await votingService.getApprovalRate(request.id);
      setStats(response.data.data);
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  if (voted) {
    return (
      <div className="bg-green-50 border border-green-200 rounded-lg p-4">
        <p className="text-green-800 font-semibold">✓ You have voted on this request</p>
        <button
          onClick={handleGetStats}
          className="mt-2 text-green-600 hover:text-green-700 text-sm font-semibold"
        >
          View Results
        </button>
        {stats && (
          <div className="mt-3 text-sm">
            <p>Approves: {stats.approves} | Rejects: {stats.rejects} | Approval Rate: {Math.round(stats.approvalRate * 100)}%</p>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
      <h3 className="font-semibold text-gray-800 mb-3">Cast Your Vote</h3>

      <textarea
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 mb-3"
        placeholder="Optional: Reason for your vote"
        disabled={loading}
        rows="2"
      />

      <div className="flex gap-2">
        <button
          onClick={() => handleVote(false)}
          disabled={loading}
          className="flex-1 bg-red-500 hover:bg-red-600 text-white font-semibold py-2 px-4 rounded-lg transition-colors disabled:opacity-50"
        >
          {loading ? 'Processing...' : 'Reject'}
        </button>
        <button
          onClick={() => handleVote(true)}
          disabled={loading}
          className="flex-1 bg-green-500 hover:bg-green-600 text-white font-semibold py-2 px-4 rounded-lg transition-colors disabled:opacity-50"
        >
          {loading ? 'Processing...' : 'Approve'}
        </button>
      </div>
    </div>
  );
};
