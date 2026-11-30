const { connectDB, disconnectDB } = require('../src/config/db');
const User = require('../src/models/User');
const Bill = require('../src/models/Bill');
const BillLineItem = require('../src/models/BillLineItem');
const AuditRule = require('../src/models/AuditRule');
const AuditRun = require('../src/models/AuditRun');
const AuditResult = require('../src/models/AuditResult');
const ReferenceCategory = require('../src/models/ReferenceCategory');
const { runAuditPipeline } = require('../src/services/auditEngine/engine');
const { toPaise } = require('../src/services/auditEngine/money');

describe('Audit Engine & 6-Rule Pipeline Suite (FR5, FR6, FR7, FR8, A5, NFR8)', () => {
  let testUser;
  let catConsultation;
  let catDiagnostics;

  beforeAll(async () => {
    await connectDB();

    testUser = await User.create({
      name: 'Engine Test User',
      email: 'engine@audittests.com',
      password_hash: 'dummyhash',
      role: 'USER',
      status: 'ACTIVE',
    });

    catConsultation = await ReferenceCategory.create({
      category_code: 'ENG_CONS',
      name: 'Consultation',
      reference_min: toPaise(300),
      reference_max: toPaise(1500),
      unit: 'INR',
    });

    catDiagnostics = await ReferenceCategory.create({
      category_code: 'ENG_DIAG',
      name: 'Diagnostics',
      reference_min: toPaise(200),
      reference_max: toPaise(5000),
      unit: 'INR',
    });

    // Seed rules AR-001 to AR-006
    await AuditRule.create([
      {
        rule_id: 'AR-001',
        version: 1,
        name: 'Total mismatch check',
        description: 'Arithmetic match',
        rule_type: 'ARITHMETIC',
        severity: 'HIGH',
        configuration: { tolerance_paise: 100 },
        active: true,
      },
      {
        rule_id: 'AR-002',
        version: 1,
        name: 'Invalid quantity check',
        description: 'Qty > 0',
        rule_type: 'VALIDATION',
        severity: 'HIGH',
        configuration: { min_quantity: 0.0001 },
        active: true,
      },
      {
        rule_id: 'AR-003',
        version: 1,
        name: 'Duplicate bill check',
        description: 'Duplicate bill detection',
        rule_type: 'DUPLICATE',
        severity: 'WARNING',
        configuration: { matching_fields: ['bill_reference', 'provider_name', 'bill_date'] },
        active: true,
      },
      {
        rule_id: 'AR-004',
        version: 1,
        name: 'Out-of-range charge check',
        description: 'Range verification',
        rule_type: 'RANGE',
        severity: 'HIGH',
        configuration: { check_min: true, check_max: true, trigger_outcome: 'FLAG' },
        active: true,
      },
      {
        rule_id: 'AR-005',
        version: 1,
        name: 'Missing required field check',
        description: 'Header metadata completeness',
        rule_type: 'VALIDATION',
        severity: 'WARNING',
        configuration: { required_header_fields: ['provider_name', 'bill_reference', 'bill_date'], min_line_items: 1 },
        active: true,
      },
      {
        rule_id: 'AR-006',
        version: 1,
        name: 'Duplicate line item check',
        description: 'Line item redundancy',
        rule_type: 'DUPLICATE',
        severity: 'WARNING',
        configuration: { matching_keys: ['description', 'quantity', 'unit_price'] },
        active: true,
      },
    ]);
  });

  afterAll(async () => {
    await User.deleteMany({ email: 'engine@audittests.com' });
    await ReferenceCategory.deleteMany({ category_code: { $in: ['ENG_CONS', 'ENG_DIAG'] } });
    await AuditRule.deleteMany({ rule_id: { $in: ['AR-001', 'AR-002', 'AR-003', 'AR-004', 'AR-005', 'AR-006'] } });
    await disconnectDB();
  });

  test('Clean Bill: Executes all 6 rules and produces overall CLEAN status (FR5)', async () => {
    const cleanBill = await Bill.create({
      owner_id: testUser._id,
      bill_reference: 'CLEAN-REF-001',
      provider_name: 'Apex Super Specialty Care',
      bill_date: new Date('2026-09-01'),
      currency: 'INR',
      subtotal: toPaise(1000),
      tax_total: 0,
      discount_total: 0,
      grand_total: toPaise(1000),
      status: 'READY',
    });
    await BillLineItem.create({
      bill_id: cleanBill._id,
      category_id: catConsultation._id,
      description: 'Routine Specialist Consultation',
      quantity: 1,
      unit_price: toPaise(1000),
      line_total: toPaise(1000),
    });

    const result = await runAuditPipeline(cleanBill._id, testUser._id);

    expect(result.overall_status).toBe('CLEAN');
    expect(result.bill.status).toBe('AUDITED');
    expect(result.auditRun.total_flags).toBe(0);

    const ruleOutcomes = result.auditResults.map((r) => ({ id: r.rule_id, outcome: r.outcome }));
    expect(ruleOutcomes).toContainEqual({ id: 'AR-001', outcome: 'PASS' });
    expect(ruleOutcomes).toContainEqual({ id: 'AR-002', outcome: 'PASS' });
    expect(ruleOutcomes).toContainEqual({ id: 'AR-003', outcome: 'PASS' });
    expect(ruleOutcomes).toContainEqual({ id: 'AR-004', outcome: 'PASS' });
    expect(ruleOutcomes).toContainEqual({ id: 'AR-005', outcome: 'PASS' });
    expect(ruleOutcomes).toContainEqual({ id: 'AR-006', outcome: 'PASS' });
  });

  test('AR-001: Flags total mismatch when calculated sum differs beyond tolerance (FR6)', async () => {
    const mismatchBill = await Bill.create({
      owner_id: testUser._id,
      bill_reference: 'MISMATCH-REF-002',
      provider_name: 'Metro Clinic',
      bill_date: new Date('2026-09-02'),
      currency: 'INR',
      subtotal: toPaise(1000),
      grand_total: toPaise(1500), // Mismatch! Lines sum to 1000, declared is 1500
      status: 'READY',
    });
    await BillLineItem.create({
      bill_id: mismatchBill._id,
      description: 'Physician Consultation',
      quantity: 1,
      unit_price: toPaise(1000),
      line_total: toPaise(1000),
    });

    const result = await runAuditPipeline(mismatchBill._id, testUser._id);

    expect(result.overall_status).toBe('FLAGGED');
    const ar001Result = result.auditResults.find((r) => r.rule_id === 'AR-001');
    expect(ar001Result).toBeDefined();
    expect(ar001Result.outcome).toBe('FLAG');
    expect(ar001Result.message).toMatch(/mismatch/i);
  });

  test('AR-002: Flags invalid non-positive quantity on chargeable item', async () => {
    const zeroQtyBill = await Bill.create({
      owner_id: testUser._id,
      bill_reference: 'QTY-REF-003',
      provider_name: 'City Care Hospital',
      bill_date: new Date('2026-09-03'),
      currency: 'INR',
      subtotal: 0,
      grand_total: 0,
      status: 'READY',
    });
    await BillLineItem.create({
      bill_id: zeroQtyBill._id,
      description: 'Medical Disposable Drape',
      quantity: 0, // Invalid!
      unit_price: toPaise(500),
      line_total: 0,
    });

    const result = await runAuditPipeline(zeroQtyBill._id, testUser._id);

    expect(result.overall_status).toBe('FLAGGED');
    const ar002Result = result.auditResults.find((r) => r.rule_id === 'AR-002');
    expect(ar002Result.outcome).toBe('FLAG');
    expect(ar002Result.message).toMatch(/Invalid quantity/i);
  });

  test('AR-003: Detects duplicate bill against prior submission (FR8)', async () => {
    // 1st bill
    const firstBill = await Bill.create({
      owner_id: testUser._id,
      bill_reference: 'DUP-BILL-REF-004',
      provider_name: 'Shared Care Clinic',
      bill_date: new Date('2026-09-04T10:00:00Z'),
      currency: 'INR',
      subtotal: toPaise(800),
      grand_total: toPaise(800),
      status: 'AUDITED',
    });

    // 2nd bill with identical reference, provider and date
    const secondBill = await Bill.create({
      owner_id: testUser._id,
      bill_reference: 'DUP-BILL-REF-004',
      provider_name: 'Shared Care Clinic',
      bill_date: new Date('2026-09-04T10:00:00Z'),
      currency: 'INR',
      subtotal: toPaise(800),
      grand_total: toPaise(800),
      status: 'READY',
    });
    await BillLineItem.create({
      bill_id: secondBill._id,
      description: 'Follow-up Consultation',
      quantity: 1,
      unit_price: toPaise(800),
      line_total: toPaise(800),
    });

    const result = await runAuditPipeline(secondBill._id, testUser._id);

    expect(result.overall_status).toBe('REVIEW');
    const ar003Result = result.auditResults.find((r) => r.rule_id === 'AR-003');
    expect(ar003Result.outcome).toBe('REVIEW');
    expect(ar003Result.message).toMatch(/duplicate bill/i);
  });

  test('AR-004: Flags unit price exceeding category reference ceiling (FR7)', async () => {
    const outOfRangeBill = await Bill.create({
      owner_id: testUser._id,
      bill_reference: 'RANGE-REF-005',
      provider_name: 'Global Health Center',
      bill_date: new Date('2026-09-05'),
      currency: 'INR',
      subtotal: toPaise(10000),
      grand_total: toPaise(10000),
      status: 'READY',
    });
    await BillLineItem.create({
      bill_id: outOfRangeBill._id,
      category_id: catConsultation._id, // Max is ₹1,500
      description: 'Consultation Fee',
      quantity: 1,
      unit_price: toPaise(10000), // ₹10,000 exceeds ₹1,500
      line_total: toPaise(10000),
    });

    const result = await runAuditPipeline(outOfRangeBill._id, testUser._id);

    expect(result.overall_status).toBe('FLAGGED');
    const ar004Result = result.auditResults.find((r) => r.rule_id === 'AR-004');
    expect(ar004Result.outcome).toBe('FLAG');
    expect(ar004Result.message).toMatch(/Out-of-range charge/i);
  });

  test('AR-005: Flags review outcome on missing required header fields or line items', async () => {
    const missingFieldBill = await Bill.create({
      owner_id: testUser._id,
      bill_reference: 'MISSING-FIELDS-006',
      provider_name: 'Unknown Provider',
      bill_date: new Date('2026-09-06'),
      currency: 'INR',
      subtotal: 0,
      grand_total: 0,
      status: 'READY',
    });

    const result = await runAuditPipeline(missingFieldBill._id, testUser._id);

    expect(result.overall_status).toBe('REVIEW');
    const ar005Result = result.auditResults.find((r) => r.rule_id === 'AR-005');
    expect(ar005Result.outcome).toBe('REVIEW');
    expect(ar005Result.message).toMatch(/Missing required bill information/i);
  });

  test('AR-006: Identifies duplicate line items in single bill (FR8)', async () => {
    const dupLineBill = await Bill.create({
      owner_id: testUser._id,
      bill_reference: 'DUPLINE-REF-007',
      provider_name: 'Surgical Clinic',
      bill_date: new Date('2026-09-07'),
      currency: 'INR',
      subtotal: toPaise(600),
      grand_total: toPaise(600),
      status: 'READY',
    });
    await BillLineItem.create([
      {
        bill_id: dupLineBill._id,
        description: 'Surgical Syringe 10ml',
        quantity: 2,
        unit_price: toPaise(150),
        line_total: toPaise(300),
      },
      {
        bill_id: dupLineBill._id,
        description: 'Surgical Syringe 10ml', // Duplicate!
        quantity: 2,
        unit_price: toPaise(150),
        line_total: toPaise(300),
      },
    ]);

    const result = await runAuditPipeline(dupLineBill._id, testUser._id);

    expect(result.overall_status).toBe('REVIEW');
    const ar006Result = result.auditResults.find((r) => r.rule_id === 'AR-006');
    expect(ar006Result.outcome).toBe('REVIEW');
    expect(ar006Result.message).toMatch(/Duplicate line item detected/i);
  });

  test('Immutability: Re-running audit creates a NEW AuditRun and does NOT overwrite old ones (A5, NFR8)', async () => {
    const testBill = await Bill.create({
      owner_id: testUser._id,
      bill_reference: 'IMMUTABLE-REF-008',
      provider_name: 'Prime Hospital',
      bill_date: new Date('2026-09-08'),
      currency: 'INR',
      subtotal: toPaise(500),
      grand_total: toPaise(500),
      status: 'READY',
    });
    await BillLineItem.create({
      bill_id: testBill._id,
      description: 'General Dressing',
      quantity: 1,
      unit_price: toPaise(500),
      line_total: toPaise(500),
    });

    const run1 = await runAuditPipeline(testBill._id, testUser._id);
    const run2 = await runAuditPipeline(testBill._id, testUser._id);

    expect(run1.auditRun._id.toString()).not.toBe(run2.auditRun._id.toString());

    const totalRuns = await AuditRun.countDocuments({ bill_id: testBill._id });
    expect(totalRuns).toBe(2);
  });
});
