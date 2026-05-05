import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import { fundService } from '../services/fundService';
import { FundCard } from '../components/FundCard';
import { DonationForm } from '../components/DonationForm';

export const Home = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [funds, setFunds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedFund, setSelectedFund] = useState(null);
  const [showDonationForm, setShowDonationForm] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const fetchFunds = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fundService.getFunds();
      setFunds(response.data.data);
    } catch (err) {
      setError('Error fetching funds');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchFunds();
  }, [fetchFunds]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setSearchQuery(searchInput.trim());
  };

  const handleDonate = (fund) => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    setSelectedFund(fund);
    setShowDonationForm(true);
  };

  const visibleFunds = funds.filter((fund) => {
    const query = searchQuery.toLowerCase();
    if (!query) return true;

    return [fund.name, fund.category, fund.description, fund.id]
      .filter(Boolean)
      .some((value) => String(value).toLowerCase().includes(query));
  });

  const handleDonationSuccess = () => {
    setShowDonationForm(false);
    setSelectedFund(null);
    fetchFunds();
    alert('Donation successful! Thank you for your contribution.');
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero Section */}
      <div className="bg-gradient-to-r from-indigo-600 via-blue-600 to-cyan-500 text-white py-20 px-4">
        <div className="max-w-6xl mx-auto text-center">
          <h1 className="text-5xl md:text-6xl font-extrabold tracking-tight mb-4 drop-shadow-lg">ClarityChain</h1>
          <p className="text-lg md:text-xl max-w-2xl mx-auto opacity-90 mb-8">Transparent charity funding with decentralized donor voting — secure, auditable, and community-driven.</p>
          <form className="flex items-center justify-center gap-3" onSubmit={handleSearchSubmit}>
            <input
              type="text"
              placeholder="Search funds, categories, or keywords"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="w-72 md:w-96 px-4 py-3 rounded-full bg-white/90 placeholder-gray-400 text-gray-800 shadow-sm focus:outline-none focus:ring-2 focus:ring-white/40"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-2 bg-white text-indigo-700 font-semibold py-3 px-6 rounded-full shadow hover:scale-[1.02] transform transition"
            >
              Search
            </button>
          </form>
        </div>
      </div>

      {/* Filters */}
      <div className="max-w-6xl mx-auto px-4 py-12 -mt-8">
        {loading ? (
          <div className="text-center text-gray-500 py-16">Loading funds...</div>
        ) : error ? (
          <div className="text-center text-red-500 py-16">{error}</div>
        ) : visibleFunds.length === 0 ? (
          <div className="text-center text-gray-500 py-16">No funds found. Check back soon!</div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {visibleFunds.map((fund) => (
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
