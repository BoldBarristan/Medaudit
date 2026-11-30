const { formatINR } = require('../money');

/**
 * AR-006: Duplicate line item check
 * Detects identical line items within a single bill (same description, quantity, and unit price).
 */
async function executeAR006(context) {
  const { items, rule } = context;
  const config = rule.configuration || {};
  const matchingKeys = config.matching_keys || ['description', 'quantity', 'unit_price'];

  const itemCounts = new Map();
  const duplicateItems = [];

  for (const item of items) {
    const keyParts = [];
    if (matchingKeys.includes('description')) {
      keyParts.push((item.description || '').trim().toLowerCase());
    }
    if (matchingKeys.includes('quantity')) {
      keyParts.push(Number(item.quantity) || 0);
    }
    if (matchingKeys.includes('unit_price')) {
      keyParts.push(item.unit_price || 0);
    }
    const key = keyParts.join('|||');

    if (itemCounts.has(key)) {
      itemCounts.set(key, itemCounts.get(key) + 1);
      duplicateItems.push(item);
    } else {
      itemCounts.set(key, 1);
    }
  }

  if (duplicateItems.length > 0) {
    const results = [];
    for (const dup of duplicateItems) {
      results.push({
        rule_id: rule.rule_id,
        rule_version: rule.version,
        line_item_id: dup._id || dup.line_item_id,
        outcome: 'REVIEW',
        observed_value: {
          description: dup.description,
          quantity: dup.quantity,
          unit_price: dup.unit_price,
        },
        expected_value: {
          condition: 'Distinct line items within bill',
        },
        message: `Duplicate line item detected: "${dup.description}" appears repeatedly with identical quantity (${dup.quantity}) and price (${formatINR(dup.unit_price)}).`,
      });
    }
    return results;
  }

  return [
    {
      rule_id: rule.rule_id,
      rule_version: rule.version,
      outcome: 'PASS',
      observed_value: { distinct_items: items.length },
      expected_value: { condition: 'No duplicate charge lines' },
      message: 'No duplicate line items detected within this bill.',
    },
  ];
}

module.exports = executeAR006;
