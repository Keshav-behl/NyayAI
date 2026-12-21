const request = require('supertest');
const app = require('../app');

jest.mock('../utils/prisma', () => ({
  prisma: {
    $queryRaw: jest.fn().mockResolvedValue([{ 1: 1 }]),
    $connect: jest.fn(),
    $disconnect: jest.fn(),
    refreshToken: {
      create: jest.fn(),
      findUnique: jest.fn(),
      delete: jest.fn(),
      deleteMany: jest.fn(),
    },
    user: {
      findUnique: jest.fn(),
      create: jest.fn(),
    },
  },
}));

const { prisma } = require('../utils/prisma');

describe('Health Check', () => {
  it('GET /health returns only {status: ok}', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  it('GET /health/ready returns 200 {db: ok} when the database answers', async () => {
    prisma.$queryRaw.mockResolvedValueOnce([{ 1: 1 }]);
    const res = await request(app).get('/health/ready');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ db: 'ok' });
  });

  it('GET /health/ready returns 503 {db: down} when the database fails', async () => {
    prisma.$queryRaw.mockRejectedValueOnce(new Error('P1001 cannot reach db.example:5432'));
    const res = await request(app).get('/health/ready');
    expect(res.status).toBe(503);
    expect(res.body).toEqual({ db: 'down' });
  });
});

describe('API Info', () => {
  it('GET /api/v1 returns endpoint map', async () => {
    const res = await request(app).get('/api/v1');
    expect(res.status).toBe(200);
    expect(res.body.name).toBe('NyayAI API');
    expect(res.body.endpoints).toBeDefined();
  });
});

describe('404 Handler', () => {
  it('returns 404 for unknown routes', async () => {
    const res = await request(app).get('/this-does-not-exist');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });
});