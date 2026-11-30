const Bill = require('../models/Bill');
const BillLineItem = require('../models/BillLineItem');
const AuditRun = require('../models/AuditRun');
const AuditResult = require('../models/AuditResult');
const ReviewNote = require('../models/ReviewNote');
const { toPaise } = require('../services/auditEngine/money');

async function seedDemoBills(users, categories, rules) {
  console.log('[Seed] Seeding 8 synthetic demo bills and initial audit snapshots...');

  const user = users.USER;
  const reviewer = users.REVIEWER;
  const admin = users.ADMIN;

  // Clear existing demo bills to avoid duplicate conflicts on re-seed
  const existingBills = await Bill.find({ owner_id: user._id });
  const billIds = existingBills.map((b) => b._id);
  await BillLineItem.deleteMany({ bill_id: { $in: billIds } });
  await AuditRun.deleteMany({ bill_id: { $in: billIds } });
  await ReviewNote.deleteMany({ bill_id: { $in: billIds } });
  await Bill.deleteMany({ owner_id: user._id });

  // 1. Bill 1: Clean Sample Bill
  const b1 = await Bill.create({
    owner_id: user._id,
    bill_reference: 'AP-2026-1001',
    provider_name: 'Apollo Hospitals, Bangalore',
    bill_date: new Date('2026-09-15T10:00:00Z'),
    currency: 'INR',
    subtotal: toPaise(2000),
    tax_total: 0,
    discount_total: 0,
    grand_total: toPaise(2000),
    status: 'AUDITED',
  });
  const b1_i1 = await BillLineItem.create({
    bill_id: b1._id,
    category_id: categories.CONS._id,
    description: 'Specialist Physician Consultation',
    quantity: 1,
    unit_price: toPaise(800),
    tax_amount: 0,
    discount_amount: 0,
    line_total: toPaise(800),
    source_confidence: 0.98,
  });
  const b1_i2 = await BillLineItem.create({
    bill_id: b1._id,
    category_id: categories.DIAG._id,
    description: 'Complete Blood Count (CBC) Panel',
    quantity: 1,
    unit_price: toPaise(1200),
    tax_amount: 0,
    discount_amount: 0,
    line_total: toPaise(1200),
    source_confidence: 0.95,
  });

  const b1_run = await AuditRun.create({
    bill_id: b1._id,
    executed_by: user._id,
    started_at: new Date('2026-09-15T10:05:00Z'),
    completed_at: new Date('2026-09-15T10:05:01Z'),
    overall_status: 'CLEAN',
    ruleset_version: '1.0.0',
    total_flags: 0,
    engine_version: '1.0.0',
  });
  await AuditResult.create([
    {
      audit_run_id: b1_run._id,
      rule_id: 'AR-001',
      rule_version: 1,
      outcome: 'PASS',
      observed_value: toPaise(2000),
      expected_value: toPaise(2000),
      message: 'Calculated line-item sum matches declared grand total (₹2,000.00).',
    },
    {
      audit_run_id: b1_run._id,
      rule_id: 'AR-002',
      rule_version: 1,
      outcome: 'PASS',
      observed_value: { itemsChecked: 2 },
      expected_value: '> 0',
      message: 'All line item quantities are valid and greater than zero.',
    },
    {
      audit_run_id: b1_run._id,
      rule_id: 'AR-004',
      rule_version: 1,
      outcome: 'PASS',
      observed_value: { prices: ['₹800.00', '₹1,200.00'] },
      expected_value: 'Within category reference limits',
      message: 'All item unit prices fall within reference ranges.',
    },
  ]);

  // 2. Bill 2: Total Mismatch (AR-001)
  const b2 = await Bill.create({
    owner_id: user._id,
    bill_reference: 'FT-2026-2002',
    provider_name: 'Fortis Healthcare, Mumbai',
    bill_date: new Date('2026-09-18T14:30:00Z'),
    currency: 'INR',
    subtotal: toPaise(4500),
    tax_total: 0,
    discount_total: 0,
    grand_total: toPaise(6000), // Mismatch! Lines sum to 4500
    status: 'FLAGGED',
  });
  await BillLineItem.create([
    {
      bill_id: b2._id,
      category_id: categories.DIAG._id,
      description: 'Ultrasound Abdomen & Pelvis',
      quantity: 1,
      unit_price: toPaise(2500),
      tax_amount: 0,
      discount_amount: 0,
      line_total: toPaise(2500),
    },
    {
      bill_id: b2._id,
      category_id: categories.MED._id,
      description: 'Medication - Antibiotics IV Course',
      quantity: 1,
      unit_price: toPaise(2000),
      tax_amount: 0,
      discount_amount: 0,
      line_total: toPaise(2000),
    },
  ]);
  const b2_run = await AuditRun.create({
    bill_id: b2._id,
    executed_by: user._id,
    started_at: new Date('2026-09-18T14:35:00Z'),
    completed_at: new Date('2026-09-18T14:35:01Z'),
    overall_status: 'FLAGGED',
    ruleset_version: '1.0.0',
    total_flags: 1,
    engine_version: '1.0.0',
  });
  const b2_res = await AuditResult.create({
    audit_run_id: b2_run._id,
    rule_id: 'AR-001',
    rule_version: 1,
    outcome: 'FLAG',
    observed_value: { declared: toPaise(6000), calculated: toPaise(4500), difference: toPaise(1500) },
    expected_value: { calculated: toPaise(4500), tolerance: toPaise(1) },
    message: 'Total arithmetic mismatch: Declared grand total (₹6,000.00) differs from calculated total (₹4,500.00) by ₹1,500.00.',
  });
  await ReviewNote.create({
    bill_id: b2._id,
    author_id: reviewer._id,
    audit_result_id: b2_res._id,
    note_text: 'Hospital invoice summary does not tally with line items. Requested itemized billing confirmation from Fortis billing desk.',
    action: 'COMMENT',
  });

  // 3. Bill 3: Invalid Quantity (AR-002)
  const b3 = await Bill.create({
    owner_id: user._id,
    bill_reference: 'MX-2026-3003',
    provider_name: 'Max Super Speciality Hospital, Delhi',
    bill_date: new Date('2026-09-20T11:15:00Z'),
    currency: 'INR',
    subtotal: toPaise(1000),
    tax_total: 0,
    discount_total: 0,
    grand_total: toPaise(1000),
    status: 'FLAGGED',
  });
  const b3_i2 = await BillLineItem.create({
    bill_id: b3._id,
    category_id: categories.CONS._id,
    description: 'Emergency Triage Consultation',
    quantity: 1,
    unit_price: toPaise(1000),
    line_total: toPaise(1000),
  });
  const b3_invalid_item = await BillLineItem.create({
    bill_id: b3._id,
    category_id: categories.MED._id,
    description: 'Surgical Consumables & Drapes',
    quantity: 0, // Invalid!
    unit_price: toPaise(1500),
    line_total: 0,
  });
  const b3_run = await AuditRun.create({
    bill_id: b3._id,
    executed_by: user._id,
    started_at: new Date('2026-09-20T11:20:00Z'),
    completed_at: new Date('2026-09-20T11:20:01Z'),
    overall_status: 'FLAGGED',
    ruleset_version: '1.0.0',
    total_flags: 1,
  });
  await AuditResult.create({
    audit_run_id: b3_run._id,
    rule_id: 'AR-002',
    rule_version: 1,
    line_item_id: b3_invalid_item._id,
    outcome: 'FLAG',
    observed_value: { quantity: 0, item: 'Surgical Consumables & Drapes' },
    expected_value: '> 0',
    message: 'Invalid quantity: Line item "Surgical Consumables & Drapes" has non-positive quantity 0 for a chargeable item.',
  });

  // 4. Bill 4: Duplicate Bill (AR-003)
  const b4 = await Bill.create({
    owner_id: user._id,
    bill_reference: 'AP-2026-1001', // Same reference as Bill 1!
    provider_name: 'Apollo Hospitals, Bangalore', // Same provider!
    bill_date: new Date('2026-09-15T10:00:00Z'), // Same date!
    currency: 'INR',
    subtotal: toPaise(2000),
    tax_total: 0,
    discount_total: 0,
    grand_total: toPaise(2000),
    status: 'REVIEW',
  });
  await BillLineItem.create({
    bill_id: b4._id,
    category_id: categories.CONS._id,
    description: 'Specialist Physician Consultation (Resubmission)',
    quantity: 1,
    unit_price: toPaise(2000),
    line_total: toPaise(2000),
  });
  const b4_run = await AuditRun.create({
    bill_id: b4._id,
    executed_by: user._id,
    started_at: new Date('2026-09-21T09:00:00Z'),
    completed_at: new Date('2026-09-21T09:00:01Z'),
    overall_status: 'REVIEW',
    ruleset_version: '1.0.0',
    total_flags: 1,
  });
  await AuditResult.create({
    audit_run_id: b4_run._id,
    rule_id: 'AR-003',
    rule_version: 1,
    outcome: 'REVIEW',
    observed_value: { matched_bill_id: b1._id, bill_reference: 'AP-2026-1001', provider_name: 'Apollo Hospitals, Bangalore' },
    expected_value: 'Unique bill reference per provider and date',
    message: 'Potential duplicate bill detected: Matches existing bill AP-2026-1001 from Apollo Hospitals, Bangalore on 2026-09-15.',
  });

  // 5. Bill 5: Duplicate Line Item (AR-006)
  const b5 = await Bill.create({
    owner_id: user._id,
    bill_reference: 'MN-2026-5005',
    provider_name: 'Manipal Hospital, Whitefield',
    bill_date: new Date('2026-09-22T16:00:00Z'),
    currency: 'INR',
    subtotal: toPaise(3100),
    tax_total: 0,
    discount_total: 0,
    grand_total: toPaise(3100),
    status: 'REVIEW',
  });
  await BillLineItem.create([
    {
      bill_id: b5._id,
      category_id: categories.ROOM._id,
      description: 'General Ward Room Rent (1 Day)',
      quantity: 1,
      unit_price: toPaise(2500),
      line_total: toPaise(2500),
    },
    {
      bill_id: b5._id,
      category_id: categories.MED._id,
      description: 'Sterile Disposable Syringes 5ml',
      quantity: 2,
      unit_price: toPaise(150),
      line_total: toPaise(300),
    },
    {
      bill_id: b5._id,
      category_id: categories.MED._id,
      description: 'Sterile Disposable Syringes 5ml', // Exact duplicate line!
      quantity: 2,
      unit_price: toPaise(150),
      line_total: toPaise(300),
    },
  ]);
  const b5_run = await AuditRun.create({
    bill_id: b5._id,
    executed_by: user._id,
    started_at: new Date('2026-09-22T16:10:00Z'),
    completed_at: new Date('2026-09-22T16:10:01Z'),
    overall_status: 'REVIEW',
    total_flags: 1,
  });
  await AuditResult.create({
    audit_run_id: b5_run._id,
    rule_id: 'AR-006',
    rule_version: 1,
    outcome: 'REVIEW',
    observed_value: { description: 'Sterile Disposable Syringes 5ml', count: 2 },
    expected_value: 'Distinct line items within bill',
    message: 'Duplicate line item detected: "Sterile Disposable Syringes 5ml" repeated 2 times with identical quantity (2) and price (₹150.00).',
  });

  // 6. Bill 6: Out-of-Range Charge (AR-004)
  const b6 = await Bill.create({
    owner_id: user._id,
    bill_reference: 'CA-2026-6006',
    provider_name: 'Columbia Asia Referral Hospital',
    bill_date: new Date('2026-09-23T12:00:00Z'),
    currency: 'INR',
    subtotal: toPaise(12000),
    tax_total: 0,
    discount_total: 0,
    grand_total: toPaise(12000),
    status: 'FLAGGED',
  });
  const b6_item = await BillLineItem.create({
    bill_id: b6._id,
    category_id: categories.CONS._id,
    description: 'Routine Physician Consultation',
    quantity: 1,
    unit_price: toPaise(12000), // Max for CONS is 1500!
    line_total: toPaise(12000),
  });
  const b6_run = await AuditRun.create({
    bill_id: b6._id,
    executed_by: user._id,
    started_at: new Date('2026-09-23T12:05:00Z'),
    completed_at: new Date('2026-09-23T12:05:01Z'),
    overall_status: 'FLAGGED',
    total_flags: 1,
  });
  await AuditResult.create({
    audit_run_id: b6_run._id,
    rule_id: 'AR-004',
    rule_version: 1,
    line_item_id: b6_item._id,
    outcome: 'FLAG',
    observed_value: toPaise(12000),
    expected_value: { min: toPaise(300), max: toPaise(1500) },
    message: 'Out-of-range charge: Unit price ₹12,000.00 exceeds category reference maximum ₹1,500.00 for Consultation.',
  });

  // 7. Bill 7: Missing Required Field (AR-005)
  const b7 = await Bill.create({
    owner_id: user._id,
    bill_reference: 'MISSING-REF-007',
    provider_name: 'Unknown Provider', // Placeholder, missing actual provider
    bill_date: new Date('2026-09-24T08:00:00Z'),
    currency: 'INR',
    subtotal: toPaise(1800),
    tax_total: 0,
    discount_total: 0,
    grand_total: toPaise(1800),
    status: 'REVIEW',
  });
  await BillLineItem.create({
    bill_id: b7._id,
    category_id: categories.PROC._id,
    description: 'Post-op Wound Dressing & Suture Check',
    quantity: 1,
    unit_price: toPaise(1800),
    line_total: toPaise(1800),
  });
  const b7_run = await AuditRun.create({
    bill_id: b7._id,
    executed_by: user._id,
    started_at: new Date('2026-09-24T08:05:00Z'),
    completed_at: new Date('2026-09-24T08:05:01Z'),
    overall_status: 'REVIEW',
    total_flags: 1,
  });
  await AuditResult.create({
    audit_run_id: b7_run._id,
    rule_id: 'AR-005',
    rule_version: 1,
    outcome: 'REVIEW',
    observed_value: { provider_name: 'Unknown Provider' },
    expected_value: 'Legitimate healthcare provider name',
    message: 'Missing or unverified provider name. Please review the original bill document.',
  });

  // 8. Bill 8: Mixed Case (Multiple issues: AR-001, AR-002, AR-004)
  const b8 = await Bill.create({
    owner_id: user._id,
    bill_reference: 'CC-2026-8008',
    provider_name: 'City Care Specialty Clinic',
    bill_date: new Date('2026-09-25T15:00:00Z'),
    currency: 'INR',
    subtotal: toPaise(74700),
    tax_total: 0,
    discount_total: 0,
    grand_total: toPaise(90000), // Mismatch!
    status: 'FLAGGED',
  });
  const b8_item1 = await BillLineItem.create({
    bill_id: b8._id,
    category_id: categories.PROC._id,
    description: 'Laparoscopic Minor Procedure Fee',
    quantity: 1,
    unit_price: toPaise(75000), // Out of range (> 50,000)!
    line_total: toPaise(75000),
  });
  const b8_item2 = await BillLineItem.create({
    bill_id: b8._id,
    category_id: categories.MED._id,
    description: 'IV Saline Drip Set',
    quantity: -1, // Negative quantity!
    unit_price: toPaise(300),
    line_total: toPaise(-300),
  });
  const b8_run = await AuditRun.create({
    bill_id: b8._id,
    executed_by: user._id,
    started_at: new Date('2026-09-25T15:10:00Z'),
    completed_at: new Date('2026-09-25T15:10:01Z'),
    overall_status: 'FLAGGED',
    total_flags: 3,
  });
  await AuditResult.create([
    {
      audit_run_id: b8_run._id,
      rule_id: 'AR-001',
      rule_version: 1,
      outcome: 'FLAG',
      observed_value: { declared: toPaise(90000), calculated: toPaise(74700) },
      expected_value: { calculated: toPaise(74700) },
      message: 'Total mismatch: Declared grand total ₹90,000.00 does not equal calculated total ₹74,700.00.',
    },
    {
      audit_run_id: b8_run._id,
      rule_id: 'AR-002',
      rule_version: 1,
      line_item_id: b8_item2._id,
      outcome: 'FLAG',
      observed_value: { quantity: -1 },
      expected_value: '> 0',
      message: 'Invalid quantity: Line item "IV Saline Drip Set" has negative quantity (-1).',
    },
    {
      audit_run_id: b8_run._id,
      rule_id: 'AR-004',
      rule_version: 1,
      line_item_id: b8_item1._id,
      outcome: 'FLAG',
      observed_value: toPaise(75000),
      expected_value: { max: toPaise(50000) },
      message: 'Out-of-range charge: Procedure fee ₹75,000.00 exceeds category reference max ₹50,000.00.',
    },
  ]);
  await ReviewNote.create({
    bill_id: b8._id,
    author_id: reviewer._id,
    note_text: 'Escalated to clinical auditor. Both procedural fee ceiling exceeded and negative item quantity present.',
    action: 'ESCALATE',
  });

  console.log('[Seed] Successfully created 8 demo bills with line items, audit runs and notes.');
}

module.exports = seedDemoBills;
