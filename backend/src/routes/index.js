const express = require('express');
const authController = require('../controllers/authController');
const fundController = require('../controllers/fundController');
const donationController = require('../controllers/donationController');
const requestController = require('../controllers/requestController');
const votingController = require('../controllers/votingController');
const disbursementController = require('../controllers/disbursementController');
const { verifyToken, verifyTokenOptional } = require('../middleware/auth');

const router = express.Router();

// Health check
router.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

// ======================== AUTH ========================
router.post('/auth/register', authController.register);
router.post('/auth/login', authController.login);
router.get('/auth/profile', verifyToken, authController.getProfile);
router.post('/auth/logout', verifyToken, authController.logout);

// ======================== FUNDS ========================
router.post('/funds', verifyToken, fundController.createFund);
router.get('/funds', verifyTokenOptional, fundController.getFunds);
router.get('/funds/:fundId', verifyTokenOptional, fundController.getFundById);
router.get('/funds/:fundId/summary', verifyTokenOptional, fundController.getFundSummary);

// ======================== DONATIONS ========================
router.post('/donations', verifyToken, donationController.createDonation);
router.get('/funds/:fundId/donations', verifyTokenOptional, donationController.getDonations);
router.get('/donations/my', verifyToken, donationController.getDonationsByDonor);

// ======================== REQUESTS ========================
router.post('/requests', verifyToken, requestController.createRequest);
router.get('/requests/:requestId', verifyTokenOptional, requestController.getRequest);
router.get('/funds/:fundId/requests', verifyTokenOptional, requestController.getRequestsByFund);

// ======================== VOTING ========================
router.post('/votes', verifyToken, votingController.submitVote);
router.get('/votes/pending', verifyToken, votingController.getPendingVotesForUser);
router.get('/requests/:requestId/votes', verifyTokenOptional, votingController.getRequestVotes);
router.get('/requests/:requestId/approval-rate', verifyTokenOptional, votingController.getApprovalRate);

// ======================== DISBURSEMENTS ========================
router.get('/funds/:fundId/approved-requests', verifyToken, disbursementController.getApprovedRequests);
router.post('/requests/:requestId/disburse', verifyToken, disbursementController.disburse);
router.get('/funds/:fundId/disbursements', verifyTokenOptional, disbursementController.getDisbursementHistory);

module.exports = router;
