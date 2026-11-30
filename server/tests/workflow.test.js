const request = require('supertest');
const app = require('../src/app');
const { connectDB, disconnectDB } = require('../src/config/db');
const User = require('../src/models/User');
const AuditRule = require('../src/models/AuditRule');
const seedRules = require('../src/seed/seedRules');
const seedCategories = require('../src/seed/seedCategories');

describe('End-to-End Audit, Notes, Dashboard, Rules & Report API Suite (FR9-FR12)', () => {
  let userToken;
  let reviewerToken;
  let adminToken;
  let billId;
  let runId;

  beforeAll(async () => {
    await connectDB();

    const [uRes, rRes, aRes] = await Promise.all([
      request(app).post('/api/auth/register').send({
        name: 'Workflow User',
        email: 'user@workflow-test.com',
        password: 'Password@123',
        role: 'USER',
      }),
      request(app).post('/api/auth/register').send({
        name: 'Workflow Reviewer',
        email: 'reviewer@workflow-test.com',
        password: 'Password@123',
        role: 'REVIEWER',
      }),
      request(app).post('/api/auth/register').send({
        name: 'Workflow Admin',
        email: 'admin@workflow-test.com',
        password: 'Password@123',
        role: 'ADMIN',
      }),
    ]);

    userToken = uRes.body.token;
    reviewerToken = rRes.body.token;
    adminToken = aRes.body.token;

    await seedCategories();
    await seedRules(aRes.body.user.user_id);

    // Create a bill with a total mismatch
    const billRes = await request(app)
      .post('/api/bills/manual')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        bill_reference: 'WF-2026-9001',
        provider_name: 'Workflow General Hospital',
        bill_date: '2026-09-25',
        grand_total: '5000.00',
        items: [{ description: 'Routine Checkup', quantity: 1, unit_price: '2000.00' }],
      });

    billId = billRes.body.bill._id;
  });

  afterAll(async () => {
    await User.deleteMany({ email: { $regex: /@workflow-test\.com$/ } });
    await disconnectDB();
  });

  test('POST /api/bills/:id/audit - Executes audit pipeline and returns FLAGGED result', async () => {
    const res = await request(app)
      .post(`/api/bills/${billId}/audit`)
      .set('Authorization', `Bearer ${userToken}`);

    expect(res.status).toBe(201);
    expect(res.body.overall_status).toBe('FLAGGED');
    expect(res.body.auditRun).toHaveProperty('_id');
    expect(Array.isArray(res.body.auditResults)).toBe(true);
    runId = res.body.auditRun._id;
  });

  test('GET /api/bills/:id/audits & GET /api/audits/:runId - Returns audit history and run snapshot', async () => {
    const listRes = await request(app)
      .get(`/api/bills/${billId}/audits`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.auditRuns.length).toBeGreaterThanOrEqual(1);

    const runRes = await request(app)
      .get(`/api/audits/${runId}`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(runRes.status).toBe(200);
    expect(runRes.body.auditRun._id).toBe(runId);
    expect(runRes.body.auditResults.length).toBeGreaterThan(0);
  });

  test('POST /api/bills/:id/notes - Blocks USER from RESOLVE (403) and allows REVIEWER to RESOLVE', async () => {
    const userResolve = await request(app)
      .post(`/api/bills/${billId}/notes`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ note_text: 'Trying to resolve myself', action: 'RESOLVE' });
    expect(userResolve.status).toBe(403);

    const userComment = await request(app)
      .post(`/api/bills/${billId}/notes`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ note_text: 'Uploaded invoice page 1', action: 'COMMENT' });
    expect(userComment.status).toBe(201);

    const reviewerResolve = await request(app)
      .post(`/api/bills/${billId}/notes`)
      .set('Authorization', `Bearer ${reviewerToken}`)
      .send({ note_text: 'Confirmed corrected total with hospital billing desk', action: 'RESOLVE' });
    expect(reviewerResolve.status).toBe(201);
    expect(reviewerResolve.body.note.action).toBe('RESOLVE');
  });

  test('GET /api/dashboard/summary - Returns accurate summary counts and recent bills', async () => {
    const res = await request(app)
      .get('/api/dashboard/summary')
      .set('Authorization', `Bearer ${userToken}`);

    expect(res.status).toBe(200);
    expect(res.body.summary).toHaveProperty('flagged');
    expect(res.body.summary.flagged).toBeGreaterThanOrEqual(1);
    expect(Array.isArray(res.body.recentBills)).toBe(true);
  });

  test('POST /api/rules/:ruleId/version - Only ADMIN can version rules, preserving older version (FR12)', async () => {
    const userAttempt = await request(app)
      .post('/api/rules/AR-001/version')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ configuration: { tolerance_paise: 500 } });
    expect(userAttempt.status).toBe(403);

    const adminUpdate = await request(app)
      .post('/api/rules/AR-001/version')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ configuration: { tolerance_paise: 500 } });
    expect(adminUpdate.status).toBe(201);
    expect(adminUpdate.body.rule.version).toBe(2);

    const versions = await AuditRule.find({ rule_id: 'AR-001' }).sort({ version: 1 });
    expect(versions.length).toBe(2);
    expect(versions[0].active).toBe(false);
    expect(versions[1].active).toBe(true);
  });

  test('GET /api/reports/bills/:id - Generates HTML audit report with summary, outcomes & disclaimer (FR11)', async () => {
    const res = await request(app)
      .get(`/api/reports/bills/${billId}`)
      .set('Authorization', `Bearer ${userToken}`);

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/text\/html/i);
    expect(res.text).toContain('WF-2026-9001');
    expect(res.text).toContain('AR-001');
    expect(res.text).toContain('Flagged means an exception under configured rules, not a legal, clinical, or fraud determination.');
  });
});
