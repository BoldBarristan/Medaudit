const request = require('supertest');
const app = require('../src/app');
const { connectDB, disconnectDB } = require('../src/config/db');
const User = require('../src/models/User');
const requireRole = require('../src/middleware/role');
const authenticate = require('../src/middleware/auth');

describe('Authentication & Authorization Suite (FR1, NFR2)', () => {
  beforeAll(async () => {
    await connectDB();
    await User.deleteMany({ email: { $regex: /@testauth\.com$/ } });
  });

  afterAll(async () => {
    await User.deleteMany({ email: { $regex: /@testauth\.com$/ } });
    await disconnectDB();
  });

  const testUser = {
    name: 'Audit User Test',
    email: 'tester@testauth.com',
    password: 'Password@123',
    role: 'USER',
  };

  test('POST /api/auth/register - Should register a new user successfully', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send(testUser);

    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty('token');
    expect(res.body.user).toHaveProperty('email', testUser.email);
    expect(res.body.user).toHaveProperty('role', 'USER');
    expect(res.body.user).not.toHaveProperty('password_hash');
  });

  test('POST /api/auth/register - Should reject duplicate email', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send(testUser);

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('error', 'User with this email already exists');
  });

  test('POST /api/auth/register - Should reject invalid email format', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Invalid Test',
        email: 'not-an-email',
        password: 'Password@123',
      });

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('error', 'Validation failed');
  });

  test('POST /api/auth/login - Should succeed with correct credentials', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({
        email: testUser.email,
        password: testUser.password,
      });

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('token');
    expect(res.body.user.email).toBe(testUser.email);
  });

  test('POST /api/auth/login - Should reject incorrect password', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({
        email: testUser.email,
        password: 'WrongPassword!',
      });

    expect(res.status).toBe(401);
    expect(res.body).toHaveProperty('error', 'Invalid email or password');
  });

  test('GET /api/auth/me - Should return current user profile with valid JWT', async () => {
    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({
        email: testUser.email,
        password: testUser.password,
      });

    const token = loginRes.body.token;

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);

    expect(meRes.status).toBe(200);
    expect(meRes.body.user.email).toBe(testUser.email);
    expect(meRes.body.user.role).toBe('USER');
  });

  test('GET /api/auth/me - Should return 401 when no token is provided', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
    expect(res.body).toHaveProperty('error');
  });

  test('Role authorization - requireRole middleware blocks unauthorized roles (403)', async () => {
    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({
        email: testUser.email,
        password: testUser.password,
      });

    const userToken = loginRes.body.token; // User has role 'USER'

    const res = await request(app)
      .post('/api/rules')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ rule_id: 'AR-999', name: 'Unauthorized Rule', description: 'Should be blocked' });

    expect(res.status).toBe(403);
    expect(res.body).toHaveProperty('error', 'Forbidden: Insufficient privileges');
  });
});
