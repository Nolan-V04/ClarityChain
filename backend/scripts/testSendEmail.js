require('dotenv').config();
const emailService = require('../src/services/emailService');

(async () => {
  try {
    console.log('Starting test send...');

    const res = await emailService.sendVotingInvitation({
      voterEmail: process.env.TEST_RECEIVER_EMAIL || 'namdeptraiktvn@gmail.com',
      voterName: process.env.TEST_RECEIVER_NAME || 'Test Recipient',
      requestTitle: 'Test Request for Email Service',
      requestDescription: 'This is a test of the Resend email integration from backend.',
      requestAmount: '123.45',
      votingDeadline: new Date(Date.now() + 24 * 3600 * 1000).toISOString(),
      votingLink: process.env.FRONTEND_URL || 'http://localhost:5174',
    });

    console.log('Send result:', res);
    process.exit(0);
  } catch (err) {
    console.error('Send failed:', err && err.message ? err.message : err);
    if (err && err.stack) console.error(err.stack);
    process.exit(2);
  }
})();
