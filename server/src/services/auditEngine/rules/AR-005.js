/**
 * AR-005: Missing required field check
 * Validates that essential bill header fields and line items are present.
 */
async function executeAR005(context) {
  const { bill, items, rule } = context;
  const config = rule.configuration || {};
  const requiredFields = config.required_header_fields || ['provider_name', 'bill_reference', 'bill_date'];
  const minLineItems = config.min_line_items !== undefined ? config.min_line_items : 1;

  const missingFields = [];

  for (const field of requiredFields) {
    const val = bill[field];
    if (val === undefined || val === null || (typeof val === 'string' && val.trim() === '')) {
      missingFields.push(field);
    } else if (field === 'provider_name' && /unknown/i.test(val)) {
      missingFields.push('provider_name (unverified placeholder)');
    }
  }

  if (items.length < minLineItems) {
    missingFields.push(`line_items (minimum ${minLineItems} required, found ${items.length})`);
  }

  if (missingFields.length > 0) {
    return [
      {
        rule_id: rule.rule_id,
        rule_version: rule.version,
        outcome: 'REVIEW',
        observed_value: {
          missing_fields: missingFields,
        },
        expected_value: {
          required_fields: requiredFields,
          min_line_items: minLineItems,
        },
        message: `Missing required bill information: ${missingFields.join(', ')}. Requires human review or correction.`,
      },
    ];
  }

  return [
    {
      rule_id: rule.rule_id,
      rule_version: rule.version,
      outcome: 'PASS',
      observed_value: {
        checked_fields: requiredFields,
        line_item_count: items.length,
      },
      expected_value: { condition: 'All required fields present' },
      message: 'All mandatory bill header metadata and line items are present.',
    },
  ];
}

module.exports = executeAR005;
