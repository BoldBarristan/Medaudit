/**
 * AR-002: Invalid quantity check
 * Ensures quantity is strictly greater than 0 for all chargeable line items.
 */
async function executeAR002(context) {
  const { items, rule } = context;
  const config = rule.configuration || {};
  const minQuantity = config.min_quantity !== undefined ? config.min_quantity : 0.0001;

  const results = [];
  let invalidCount = 0;

  for (const item of items) {
    const qty = Number(item.quantity);
    if (isNaN(qty) || qty < minQuantity) {
      invalidCount++;
      results.push({
        rule_id: rule.rule_id,
        rule_version: rule.version,
        line_item_id: item._id || item.line_item_id,
        outcome: 'FLAG',
        observed_value: {
          quantity: item.quantity,
          description: item.description,
        },
        expected_value: {
          condition: `> ${minQuantity}`,
        },
        message: `Invalid quantity: Item "${item.description}" has non-positive quantity (${item.quantity}) for a chargeable item.`,
      });
    }
  }

  if (invalidCount === 0) {
    results.push({
      rule_id: rule.rule_id,
      rule_version: rule.version,
      outcome: 'PASS',
      observed_value: { items_checked: items.length },
      expected_value: { condition: '> 0' },
      message: `All ${items.length} line item quantities are valid and greater than zero.`,
    });
  }

  return results;
}

module.exports = executeAR002;
