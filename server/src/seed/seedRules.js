const AuditRule = require('../models/AuditRule');

async function seedRules(adminUserId = null) {
  console.log('[Seed] Seeding audit rules (AR-001 to AR-006 at version 1)...');

  const rulesData = [
    {
      rule_id: 'AR-001',
      version: 1,
      name: 'Total mismatch check',
      description: 'Calculated line-item sum plus tax minus discount must match declared grand total within configured tolerance.',
      rule_type: 'ARITHMETIC',
      severity: 'HIGH',
      configuration: {
        tolerance_paise: 100, // ₹1 tolerance default
      },
      active: true,
      created_by: adminUserId,
    },
    {
      rule_id: 'AR-002',
      version: 1,
      name: 'Invalid quantity check',
      description: 'Item quantity must be strictly greater than zero for all chargeable line items.',
      rule_type: 'VALIDATION',
      severity: 'HIGH',
      configuration: {
        min_quantity: 0.0001,
      },
      active: true,
      created_by: adminUserId,
    },
    {
      rule_id: 'AR-003',
      version: 1,
      name: 'Duplicate bill check',
      description: 'Identifies potential duplicate bills submitted under identical provider, invoice reference, and date for the same user.',
      rule_type: 'DUPLICATE',
      severity: 'WARNING',
      configuration: {
        matching_fields: ['bill_reference', 'provider_name', 'bill_date'],
      },
      active: true,
      created_by: adminUserId,
    },
    {
      rule_id: 'AR-004',
      version: 1,
      name: 'Out-of-range charge check',
      description: 'Unit prices are audited against configured standard reference min/max limits for each category.',
      rule_type: 'RANGE',
      severity: 'HIGH',
      configuration: {
        check_min: true,
        check_max: true,
        trigger_outcome: 'FLAG',
      },
      active: true,
      created_by: adminUserId,
    },
    {
      rule_id: 'AR-005',
      version: 1,
      name: 'Missing required field check',
      description: 'Essential billing metadata (provider name, invoice reference, date) and at least one line item must be present.',
      rule_type: 'VALIDATION',
      severity: 'WARNING',
      configuration: {
        required_header_fields: ['provider_name', 'bill_reference', 'bill_date'],
        min_line_items: 1,
      },
      active: true,
      created_by: adminUserId,
    },
    {
      rule_id: 'AR-006',
      version: 1,
      name: 'Duplicate line item check',
      description: 'Detects redundant line items having identical description, quantity, and unit price in a single bill.',
      rule_type: 'DUPLICATE',
      severity: 'WARNING',
      configuration: {
        matching_keys: ['description', 'quantity', 'unit_price'],
      },
      active: true,
      created_by: adminUserId,
    },
  ];

  const rulesMap = {};
  for (const r of rulesData) {
    let rule = await AuditRule.findOne({ rule_id: r.rule_id, version: r.version });
    if (!rule) {
      rule = await AuditRule.create(r);
      console.log(`[Seed] Created audit rule: ${rule.rule_id} v${rule.version} (${rule.name})`);
    } else {
      Object.assign(rule, r);
      await rule.save();
      console.log(`[Seed] Updated audit rule: ${rule.rule_id} v${rule.version} (${rule.name})`);
    }
    rulesMap[r.rule_id] = rule;
  }

  return rulesMap;
}

module.exports = seedRules;
