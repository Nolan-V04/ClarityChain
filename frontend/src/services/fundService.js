import { api } from './api';

export const fundService = {
  // Create fund
  createFund: (data) => api.post('/funds', data),

  // Get all funds
  getFunds: (filters = {}) => api.get('/funds', { params: filters }),

  // Get fund by ID
  getFundById: (fundId) => api.get(`/funds/${fundId}`),

  // Get fund summary
  getFundSummary: (fundId) => api.get(`/funds/${fundId}/summary`),
};

export const donationService = {
  // Create donation
  createDonation: (data) => api.post('/donations', data),

  // Get donations for fund
  getDonations: (fundId, limit = 50, offset = 0) =>
    api.get(`/funds/${fundId}/donations`, { params: { limit, offset } }),

  // Get user's donations
  getMyDonations: () => api.get('/donations/my'),
};

export const requestService = {
  // Create request
  createRequest: (data) => api.post('/requests', data),

  // Get request by ID
  getRequest: (requestId) => api.get(`/requests/${requestId}`),

  // Get requests for fund
  getRequestsByFund: (fundId) => api.get(`/funds/${fundId}/requests`),
};

export const votingService = {
  // Submit vote
  submitVote: (data) => api.post('/votes', data),

  // Get pending votes for current user
  getPendingVotes: () => api.get('/votes/pending'),

  // Get votes for request
  getVotes: (requestId) => api.get(`/requests/${requestId}/votes`),

  // Get approval rate
  getApprovalRate: (requestId) => api.get(`/requests/${requestId}/approval-rate`),
};

export const disbursementService = {
  // Get approved requests for a fund
  getApprovedRequests: (fundId) => api.get(`/funds/${fundId}/approved-requests`),

  // Execute disbursement for a request
  disburse: (requestId, data) => api.post(`/requests/${requestId}/disburse`, data),

  // Get disbursement history
  getDisbursementHistory: (fundId) => api.get(`/funds/${fundId}/disbursements`),
};
