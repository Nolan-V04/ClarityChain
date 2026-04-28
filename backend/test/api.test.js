const requests = require('supertest');
const app = require('../server');

describe('Health Check', () => {
  it('should return health status', async () => {
    const res = await requests(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });
});

describe('Funds API', () => {
  // Add fund tests here
  it('should list funds', async () => {
    const res = await requests(app).get('/api/funds');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
  });
});

describe('Donations API', () => {
  // Add donation tests here
  it('should create a donation', async () => {
    // Test with proper auth token
  });
});
