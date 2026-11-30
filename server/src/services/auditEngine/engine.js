const AuditRule = require('../../models/AuditRule');
const AuditRun = require('../../models/AuditRun');
const AuditResult = require('../../models/AuditResult');
const Bill = require('../../models/Bill');
const BillLineItem = require('../../models/BillLineItem');
const { calculateLineTotal, addPaise } = require('./money');

// Import individual rule handlers
const executeAR001 = require('./rules/AR-001');
const executeAR002 = require('./rules/AR-002');
const executeAR003 = require('./rules/AR-003');
const executeAR004 = require('./rules/AR-004');
const executeAR005 = require('./rules/AR-005');
const executeAR006 = require('./rules/AR-006');

const RULE_EXECUTORS = {
  'AR-001': executeAR001,
  'AR-002': executeAR002,
  'AR-003': executeAR003,
  'AR-004': executeAR004,
  'AR-005': executeAR005,
  'AR-006': executeAR006,
};

/**
 * Executes the 9-Step Audit Pipeline on a medical bill.
 * @param {string|ObjectId} billId - The ID of the bill to audit
 * @param {string|ObjectId} executedByUserId - The ID of the user requesting the audit
 * @returns {Promise<Object>} { auditRun, auditResults, overall_status, bill }
 */
async function runAuditPipeline(billId, executedByUserId) {
  const startedAt = new Date();
  const engineVersion = '1.0.0';
  const rulesetVersion = '1.0.0';

  // Fetch bill and line items
  const bill = await Bill.findById(billId);
  if (!bill) {
    throw new Error(`Bill not found: ${billId}`);
  }
  const items = await BillLineItem.find({ bill_id: bill._id }).populate('category_id');

  // Load latest active rules from database
  const activeRules = await AuditRule.find({ active: true }).sort({ version: -1 });
  // Keep the highest version for each rule_id
  const ruleMap = new Map();
  for (const r of activeRules) {
    if (!ruleMap.has(r.rule_id)) {
      ruleMap.set(r.rule_id, r);
    }
  }

  // Fallback defaults if rules collection is empty (e.g. in bare unit tests)
  const defaultRuleDefs = [
    { rule_id: 'AR-001', version: 1, severity: 'HIGH', configuration: { tolerance_paise: 100 } },
    { rule_id: 'AR-002', version: 1, severity: 'HIGH', configuration: { min_quantity: 0.0001 } },
    { rule_id: 'AR-003', version: 1, severity: 'WARNING', configuration: { matching_fields: ['bill_reference', 'provider_name', 'bill_date'] } },
    { rule_id: 'AR-004', version: 1, severity: 'HIGH', configuration: { check_min: true, check_max: true, trigger_outcome: 'FLAG' } },
    { rule_id: 'AR-005', version: 1, severity: 'WARNING', configuration: { required_header_fields: ['provider_name', 'bill_reference', 'bill_date'], min_line_items: 1 } },
    { rule_id: 'AR-006', version: 1, severity: 'WARNING', configuration: { matching_keys: ['description', 'quantity', 'unit_price'] } },
  ];
  for (const d of defaultRuleDefs) {
    if (!ruleMap.has(d.rule_id)) {
      ruleMap.set(d.rule_id, d);
    }
  }

  // STEP 1: Validate bill header
  // STEP 2: Validate line items
  // STEP 3: Recalculate financial values using decimal-safe arithmetic
  let calculatedSubtotal = 0;
  let calculatedTaxTotal = 0;
  let calculatedDiscountTotal = 0;

  for (const item of items) {
    const qty = Number(item.quantity) || 0;
    const price = Math.round(Number(item.unit_price)) || 0;
    const tax = Math.round(Number(item.tax_amount)) || 0;
    const discount = Math.round(Number(item.discount_amount)) || 0;

    calculatedSubtotal += Math.round(qty * price);
    calculatedTaxTotal += tax;
    calculatedDiscountTotal += discount;
  }

  const calculatedGrandTotal = calculatedSubtotal + calculatedTaxTotal - calculatedDiscountTotal;
  const calculatedTotals = {
    subtotal: calculatedSubtotal,
    tax_total: calculatedTaxTotal,
    discount_total: calculatedDiscountTotal,
    grand_total: calculatedGrandTotal,
  };

  const context = {
    bill,
    items,
    calculatedTotals,
    rule: null,
  };

  // STEP 4: Run consistency rules (AR-001, AR-002, AR-006)
  // STEP 5: Run reference rules (AR-004)
  // STEP 6: Run duplicate-bill checks (AR-003) & missing fields (AR-005)
  const allResults = [];
  const rulesToExecute = ['AR-001', 'AR-002', 'AR-003', 'AR-004', 'AR-005', 'AR-006'];

  for (const ruleId of rulesToExecute) {
    const rule = ruleMap.get(ruleId);
    const executor = RULE_EXECUTORS[ruleId];
    if (executor && rule) {
      try {
        const ruleResults = await executor({ ...context, rule });
        if (Array.isArray(ruleResults)) {
          allResults.push(...ruleResults);
        }
      } catch (ruleErr) {
        console.error(`[AuditEngine] Error executing rule ${ruleId}:`, ruleErr);
        allResults.push({
          rule_id: rule.rule_id,
          rule_version: rule.version,
          outcome: 'WARNING',
          observed_value: { error: ruleErr.message },
          expected_value: null,
          message: `Rule execution error: ${ruleErr.message}`,
        });
      }
    }
  }

  // STEP 7: Aggregate outcomes into an overall status
  // SRS Section 5.2: Any FLAG -> FLAGGED; else any REVIEW/WARNING -> REVIEW; else CLEAN
  let overallStatus = 'CLEAN';
  let nonPassCount = 0;

  for (const res of allResults) {
    if (res.outcome !== 'PASS') {
      nonPassCount++;
    }
    if (res.outcome === 'FLAG') {
      overallStatus = 'FLAGGED';
    } else if (res.outcome === 'REVIEW' || res.outcome === 'WARNING') {
      if (overallStatus !== 'FLAGGED') {
        overallStatus = 'REVIEW';
      }
    }
  }

  const completedAt = new Date();

  // STEP 8: Persist an IMMUTABLE AuditRun + AuditResults
  const auditRun = await AuditRun.create({
    bill_id: bill._id,
    executed_by: executedByUserId,
    started_at: startedAt,
    completed_at: completedAt,
    overall_status: overallStatus,
    ruleset_version: rulesetVersion,
    total_flags: nonPassCount,
    engine_version: engineVersion,
  });

  const persistedResults = await AuditResult.insertMany(
    allResults.map((r) => ({
      ...r,
      audit_run_id: auditRun._id,
      created_at: completedAt,
    }))
  );

  // Update Bill status per SRS Table 2
  // CLEAN -> AUDITED, FLAGGED -> FLAGGED, REVIEW -> REVIEW
  bill.status = overallStatus === 'CLEAN' ? 'AUDITED' : overallStatus;
  await bill.save();

  // STEP 9: Return result for display
  return {
    auditRun,
    auditResults: persistedResults,
    overall_status: overallStatus,
    bill,
    calculatedTotals,
  };
}

module.exports = {
  runAuditPipeline,
  RULE_EXECUTORS,
};
