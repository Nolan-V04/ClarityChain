import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/useAuth';
import { fundService } from '../services/fundService';
import { FundCard } from '../components/FundCard';
import { DonationForm } from '../components/DonationForm';

export const Home = () => {
  const { isAuthenticated } = useAuth();
  const [funds, setFunds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedFund, setSelectedFund] = useState(null);
  const [showDonationForm, setShowDonationForm] = useState(false);
  const [filters, setFilters] = useState({ category: '' });

  const fetchFunds = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fundService.getFunds(filters);
      setFunds(response.data.data);
    } catch (err) {
      setError('Error fetching funds');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchFunds();
  }, [fetchFunds]);

  const handleDonate = (fund) => {
    if (!isAuthenticated) {
      alert('Please log in to donate');
      return;
    }
    setSelectedFund(fund);
    setShowDonationForm(true);
  };

  const handleDonationSuccess = () => {
    setShowDonationForm(false);
    setSelectedFund(null);
    fetchFunds();
    alert('Donation successful! Thank you for your contribution.');
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero Section */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-800 text-white py-12 px-4">
        <div className="max-w-6xl mx-auto">
          <h1 className="text-4xl font-bold mb-4">ClarityChain</h1>
          <p className="text-xl">Transparent Charity Funding with Decentralized Voting</p>
        </div>
      </div>

      {/* Filters */}
      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="flex gap-4 mb-8">
          <input
            type="text"
            placeholder="Filter by category..."
            value={filters.category}
            onChange={(e) => setFilters({ ...filters, category: e.target.value })}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            onClick={fetchFunds}
            className="bg-blue-500 hover:bg-blue-600 text-white font-semibold py-2 px-6 rounded-lg transition-colors"
          >
            Search
          </button>
        </div>

        {/* Funds Grid */}
        {loading ? (
          <div className="text-center text-gray-500">Loading funds...</div>
        ) : error ? (
          <div className="text-center text-red-500">{error}</div>
        ) : funds.length === 0 ? (
          <div className="text-center text-gray-500">No funds found. Check back soon!</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {funds.map((fund) => (
              <FundCard
                key={fund.id}
                fund={fund}
                onDonate={handleDonate}
              />
            ))}
          </div>
        )}
      </div>

      {/* Donation Modal */}
      {showDonationForm && selectedFund && (
        <DonationForm
          fund={selectedFund}
          onSuccess={handleDonationSuccess}
          onCancel={() => {
            setShowDonationForm(false);
            setSelectedFund(null);
          }}
        />
      )}
    </div>
  );
};
