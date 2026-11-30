const { formatINR } = require('../money');

/**
 * AR-001: Total mismatch check
 * Compares calculated grand total against declared grand total within configurable tolerance.
 */
async function executeAR001(context) {
  const { bill, calculatedTotals, rule } = context;
  const config = rule.configuration || {};
  const tolerancePaise = config.tolerance_paise !== undefined ? config.tolerance_paise : 100; // default ₹1 (100 paise)

  const declaredGrandTotal = bill.grand_total || 0;
  const calculatedGrandTotal = calculatedTotals.grand_total || 0;
  const diffPaise = Math.abs(calculatedGrandTotal - declaredGrandTotal);

  if (diffPaise > tolerancePaise) {
    return [
      {
        rule_id: rule.rule_id,
        rule_version: rule.version,
        outcome: 'FLAG',
        observed_value: {
          declared_grand_total: declaredGrandTotal,
          calculated_grand_total: calculatedGrandTotal,
          difference: diffPaise,
          declared_formatted: formatINR(declaredGrandTotal),
          calculated_formatted: formatINR(calculatedGrandTotal),
        },
        expected_value: {
          expected_total: calculatedGrandTotal,
          tolerance_paise: tolerancePaise,
          tolerance_formatted: formatINR(tolerancePaise),
        },
        message: `Total arithmetic mismatch: Declared grand total (${formatINR(declaredGrandTotal)}) differs from calculated total (${formatINR(calculatedGrandTotal)}) by ${formatINR(diffPaise)}, exceeding tolerance of ${formatINR(tolerancePaise)}.`,
      },
    ];
  }

  return [
    {
      rule_id: rule.rule_id,
      rule_version: rule.version,
      outcome: 'PASS',
      observed_value: {
        declared_grand_total: declaredGrandTotal,
        calculated_grand_total: calculatedGrandTotal,
      },
      expected_value: {
        tolerance_paise: tolerancePaise,
      },
      message: `Calculated bill total (${formatINR(calculatedGrandTotal)}) matches declared grand total within tolerance.`,
    },
  ];
}

module.exports = executeAR001;
