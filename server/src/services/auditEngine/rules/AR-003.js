const Bill = require('../../../models/Bill');

/**
 * AR-003: Duplicate bill check
 * Identifies duplicate bills for the same owner matching configured identity fields.
 */
async function executeAR003(context) {
  const { bill, rule } = context;
  const config = rule.configuration || {};
  const matchingFields = config.matching_fields || ['bill_reference', 'provider_name', 'bill_date'];

  const query = {
    owner_id: bill.owner_id,
    _id: { $ne: bill._id },
  };

  if (matchingFields.includes('bill_reference') && bill.bill_reference) {
    query.bill_reference = bill.bill_reference.trim();
  }
  if (matchingFields.includes('provider_name') && bill.provider_name) {
    query.provider_name = bill.provider_name.trim();
  }
  if (matchingFields.includes('bill_date') && bill.bill_date) {
    const billDate = new Date(bill.bill_date);
    const startOfDay = new Date(billDate.setHours(0, 0, 0, 0));
    const endOfDay = new Date(billDate.setHours(23, 59, 59, 999));
    query.bill_date = { $gte: startOfDay, $lte: endOfDay };
  }

  const duplicates = await Bill.find(query).limit(5);

  if (duplicates.length > 0) {
    const matched = duplicates[0];
    return [
      {
        rule_id: rule.rule_id,
        rule_version: rule.version,
        outcome: 'REVIEW',
        observed_value: {
          duplicate_count: duplicates.length,
          matched_bill_id: matched._id,
          matched_reference: matched.bill_reference,
          matched_provider: matched.provider_name,
        },
        expected_value: {
          condition: 'Unique bill reference per provider and date',
        },
        message: `Potential duplicate bill detected: Matches existing bill #${matched.bill_reference} from "${matched.provider_name}" submitted on ${new Date(matched.bill_date).toLocaleDateString('en-IN')}.`,
      },
    ];
  }

  return [
    {
      rule_id: rule.rule_id,
      rule_version: rule.version,
      outcome: 'PASS',
      observed_value: { duplicate_count: 0 },
      expected_value: { condition: 'No prior matching bill' },
      message: 'No duplicate bills found matching configured provider, reference, and date criteria.',
    },
  ];
}

module.exports = executeAR003;
