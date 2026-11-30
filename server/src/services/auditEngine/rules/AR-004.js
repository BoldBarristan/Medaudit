const ReferenceCategory = require('../../../models/ReferenceCategory');
const { formatINR } = require('../money');

/**
 * AR-004: Out-of-range charge check
 * Verifies that unit prices are within the configured category reference range.
 */
async function executeAR004(context) {
  const { items, rule } = context;
  const config = rule.configuration || {};
  const checkMin = config.check_min !== false;
  const checkMax = config.check_max !== false;
  const triggerOutcome = config.trigger_outcome || 'FLAG'; // Configurable: FLAG or REVIEW

  const results = [];
  let violationCount = 0;

  // Cache categories
  const categories = await ReferenceCategory.find({ active: true });
  const categoryMap = new Map();
  for (const cat of categories) {
    categoryMap.set(cat._id.toString(), cat);
  }

  for (const item of items) {
    if (!item.category_id) continue;
    const catId = item.category_id._id ? item.category_id._id.toString() : item.category_id.toString();
    const category = categoryMap.get(catId);
    if (!category) continue;

    const unitPrice = item.unit_price || 0;
    const minPaise = category.reference_min || 0;
    const maxPaise = category.reference_max || 0;

    let isOut = false;
    let reason = '';

    if (checkMax && maxPaise > 0 && unitPrice > maxPaise) {
      isOut = true;
      reason = `Unit price (${formatINR(unitPrice)}) exceeds category upper reference ceiling of ${formatINR(maxPaise)}`;
    } else if (checkMin && minPaise > 0 && unitPrice < minPaise) {
      isOut = true;
      reason = `Unit price (${formatINR(unitPrice)}) is below category minimum threshold of ${formatINR(minPaise)}`;
    }

    if (isOut) {
      violationCount++;
      results.push({
        rule_id: rule.rule_id,
        rule_version: rule.version,
        line_item_id: item._id || item.line_item_id,
        outcome: triggerOutcome,
        observed_value: {
          unit_price: unitPrice,
          formatted_price: formatINR(unitPrice),
          category_code: category.category_code,
          category_name: category.name,
        },
        expected_value: {
          reference_min: minPaise,
          reference_max: maxPaise,
          formatted_range: `${formatINR(minPaise)} - ${formatINR(maxPaise)}`,
        },
        message: `Out-of-range charge for "${item.description}": ${reason} for category "${category.name}".`,
      });
    }
  }

  if (violationCount === 0) {
    results.push({
      rule_id: rule.rule_id,
      rule_version: rule.version,
      outcome: 'PASS',
      observed_value: { items_checked: items.length },
      expected_value: { condition: 'Within reference ranges' },
      message: 'All categorized item charges fall within configured reference ranges.',
    });
  }

  return results;
}

module.exports = executeAR004;
