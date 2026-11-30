const request = require('supertest');
const path = require('path');
const fs = require('fs');
const app = require('../src/app');
const { connectDB, disconnectDB } = require('../src/config/db');
const User = require('../src/models/User');
const Bill = require('../src/models/Bill');
const BillLineItem = require('../src/models/BillLineItem');
const ReferenceCategory = require('../src/models/ReferenceCategory');

describe('Bills CRUD, Upload & Authorization Suite (FR2, FR3, FR4, FR10, NFR2, NFR3)', () => {
  let userTokenA;
  let userTokenB;
  let adminToken;
  let userAId;
  let userBId;
  let testCategory;
  const dummyPdfPath = path.join(__dirname, 'dummy_test_bill.pdf');
  const dummyTxtPath = path.join(__dirname, 'invalid_file.txt');

  beforeAll(async () => {
    await connectDB();

    // Create dummy files for upload tests
    fs.writeFileSync(dummyPdfPath, '%PDF-1.4 sample bill content for testing');
    fs.writeFileSync(dummyTxtPath, 'plain text content');

    // Create Test User A
    const resA = await request(app).post('/api/auth/register').send({
      name: 'User Alpha',
      email: 'alpha@bills-test.com',
      password: 'Password@123',
      role: 'USER',
    });
    userTokenA = resA.body.token;
    userAId = resA.body.user.user_id;

    // Create Test User B
    const resB = await request(app).post('/api/auth/register').send({
      name: 'User Beta',
      email: 'beta@bills-test.com',
      password: 'Password@123',
      role: 'USER',
    });
    userTokenB = resB.body.token;
    userBId = resB.body.user.user_id;

    // Create Test Admin
    const resAdmin = await request(app).post('/api/auth/register').send({
      name: 'Admin User',
      email: 'admin@bills-test.com',
      password: 'Password@123',
      role: 'ADMIN',
    });
    adminToken = resAdmin.body.token;

    // Create reference category for tests
    testCategory = await ReferenceCategory.create({
      category_code: 'TESTCAT',
      name: 'Test Category',
      reference_min: 10000,
      reference_max: 50000,
    });
  });

  afterAll(async () => {
    if (fs.existsSync(dummyPdfPath)) fs.unlinkSync(dummyPdfPath);
    if (fs.existsSync(dummyTxtPath)) fs.unlinkSync(dummyTxtPath);

    await User.deleteMany({ email: { $regex: /@bills-test\.com$/ } });
    await ReferenceCategory.deleteMany({ category_code: 'TESTCAT' });
    await disconnectDB();
  });

  let createdBillId;

  test('POST /api/bills - Should accept supported PDF file upload and create DRAFT bill (FR2)', async () => {
    const res = await request(app)
      .post('/api/bills')
      .set('Authorization', `Bearer ${userTokenA}`)
      .attach('file', dummyPdfPath)
      .field('bill_reference', 'REF-ALPHA-001')
      .field('provider_name', 'City General Hospital');

    expect(res.status).toBe(201);
    expect(res.body.bill).toHaveProperty('file_uri');
    expect(res.body.bill.status).toBe('DRAFT');
    expect(res.body.bill.provider_name).toBe('City General Hospital');
    createdBillId = res.body.bill._id;
  });

  test('POST /api/bills - Should reject unsupported file type (.txt) with 400 (FR2)', async () => {
    const res = await request(app)
      .post('/api/bills')
      .set('Authorization', `Bearer ${userTokenA}`)
      .attach('file', dummyTxtPath);

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/Unsupported file type/i);
  });

  test('POST /api/bills/manual - Should create manual bill with exact integer paise calculations (FR3, FR4)', async () => {
    const manualData = {
      bill_reference: 'REF-MANUAL-101',
      provider_name: 'Metro Diagnostics Center',
      bill_date: '2026-09-20T00:00:00.000Z',
      grand_total: '2500.00', // ₹2,500.00 = 250000 paise
      tax_total: '0.00',
      discount_total: '0.00',
      items: [
        {
          description: 'Physician Consultation',
          quantity: 1,
          unit_price: '1000.00',
          category_id: testCategory._id,
        },
        {
          description: 'Blood Routine Profile',
          quantity: 1,
          unit_price: '1500.00',
          category_id: testCategory._id,
        },
      ],
    };

    const res = await request(app)
      .post('/api/bills/manual')
      .set('Authorization', `Bearer ${userTokenA}`)
      .send(manualData);

    expect(res.status).toBe(201);
    expect(res.body.bill.grand_total).toBe(250000); // 250000 paise
    expect(res.body.bill.subtotal).toBe(250000);
    expect(res.body.items).toHaveLength(2);
    expect(res.body.items[0].line_total).toBe(100000);
    expect(res.body.items[1].line_total).toBe(150000);
  });

  test('GET /api/bills - User A only sees their own bills, not User B bills (FR10, NFR3)', async () => {
    // Create bill for User B
    await request(app)
      .post('/api/bills/manual')
      .set('Authorization', `Bearer ${userTokenB}`)
      .send({
        bill_reference: 'REF-BETA-001',
        provider_name: 'Beta Hospital',
        bill_date: '2026-09-21',
        grand_total: '500.00',
        items: [{ description: 'Test', quantity: 1, unit_price: '500.00' }],
      });

    const resA = await request(app)
      .get('/api/bills')
      .set('Authorization', `Bearer ${userTokenA}`);

    expect(resA.status).toBe(200);
    const references = resA.body.bills.map((b) => b.bill_reference);
    expect(references).toContain('REF-ALPHA-001');
    expect(references).not.toContain('REF-BETA-001');
  });

  test('GET /api/bills/:id - User B is rejected with 403 when trying to access User A bill (NFR2, NFR3)', async () => {
    const res = await request(app)
      .get(`/api/bills/${createdBillId}`)
      .set('Authorization', `Bearer ${userTokenB}`); // User B attempting User A's bill

    expect(res.status).toBe(403);
    expect(res.body.error).toMatch(/Forbidden/i);
  });

  test('GET /api/bills/:id - User A can retrieve their own bill with populated items', async () => {
    const res = await request(app)
      .get(`/api/bills/${createdBillId}`)
      .set('Authorization', `Bearer ${userTokenA}`);

    expect(res.status).toBe(200);
    expect(res.body.bill._id).toBe(createdBillId.toString());
  });

  test('PUT /api/bills/:id - User A can update their own bill line items and recalculate totals', async () => {
    const updatePayload = {
      provider_name: 'City General Hospital (Updated)',
      grand_total: '3000.00',
      items: [
        {
          description: 'Specialist Consultation Fee',
          quantity: 2,
          unit_price: '1500.00', // 2 * 1500 = 3000
        },
      ],
    };

    const res = await request(app)
      .put(`/api/bills/${createdBillId}`)
      .set('Authorization', `Bearer ${userTokenA}`)
      .send(updatePayload);

    expect(res.status).toBe(200);
    expect(res.body.bill.provider_name).toBe('City General Hospital (Updated)');
    expect(res.body.bill.grand_total).toBe(300000);
    expect(res.body.bill.subtotal).toBe(300000);
    expect(res.body.items).toHaveLength(1);
  });

  test('DELETE /api/bills/:id - User B cannot delete User A bill (403)', async () => {
    const res = await request(app)
      .delete(`/api/bills/${createdBillId}`)
      .set('Authorization', `Bearer ${userTokenB}`);

    expect(res.status).toBe(403);
  });

  test('DELETE /api/bills/:id - User A can delete their own bill', async () => {
    const res = await request(app)
      .delete(`/api/bills/${createdBillId}`)
      .set('Authorization', `Bearer ${userTokenA}`);

    expect(res.status).toBe(200);
    expect(res.body.message).toMatch(/deleted successfully/i);

    // Verify it is gone
    const checkRes = await request(app)
      .get(`/api/bills/${createdBillId}`)
      .set('Authorization', `Bearer ${userTokenA}`);
    expect(checkRes.status).toBe(404);
  });
});
