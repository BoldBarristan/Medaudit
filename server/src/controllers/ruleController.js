const AuditRule = require('../models/AuditRule');

// GET /api/rules - List all rules (or only active ones)
exports.getRules = async (req, res, next) => {
  try {
    const filter = req.query.all === 'true' ? {} : { active: true };
    const rules = await AuditRule.find(filter).sort({ rule_id: 1, version: -1 });
    res.json({ rules });
  } catch (err) {
    next(err);
  }
};

// GET /api/rules/:id - Get a specific rule document
exports.getRuleById = async (req, res, next) => {
  try {
    const rule = await AuditRule.findById(req.params.id);
    if (!rule) {
      return res.status(404).json({ error: 'Rule not found', details: null });
    }
    res.json({ rule });
  } catch (err) {
    next(err);
  }
};

// POST /api/rules - Create a new rule (admin)
exports.createRule = async (req, res, next) => {
  try {
    const { rule_id, name, description, rule_type, severity, configuration } = req.body;

    // Find latest version for this rule_id
    const latest = await AuditRule.findOne({ rule_id }).sort({ version: -1 });
    const nextVersion = latest ? latest.version + 1 : 1;

    const rule = await AuditRule.create({
      rule_id,
      version: nextVersion,
      name,
      description,
      rule_type: rule_type || 'OTHER',
      severity: severity || 'WARNING',
      configuration: configuration || {},
      active: true,
      created_by: req.user._id,
    });

    res.status(201).json({ message: `Rule ${rule_id} v${nextVersion} created`, rule });
  } catch (err) {
    next(err);
  }
};

// POST /api/rules/:ruleId/version - Create a new version of an existing rule (admin, versioned)
exports.createRuleVersion = async (req, res, next) => {
  try {
    const { ruleId } = req.params;
    const { name, description, rule_type, severity, configuration } = req.body;

    const latest = await AuditRule.findOne({ rule_id: ruleId }).sort({ version: -1 });
    if (!latest) {
      return res.status(404).json({ error: `Rule ${ruleId} not found`, details: null });
    }

    // Deactivate previous version
    latest.active = false;
    await latest.save();

    const newVersion = latest.version + 1;
    const rule = await AuditRule.create({
      rule_id: ruleId,
      version: newVersion,
      name: name || latest.name,
      description: description || latest.description,
      rule_type: rule_type || latest.rule_type,
      severity: severity || latest.severity,
      configuration: configuration || latest.configuration,
      active: true,
      created_by: req.user._id,
    });

    res.status(201).json({ message: `Rule ${ruleId} updated to v${newVersion}`, rule, previousVersion: latest.version });
  } catch (err) {
    next(err);
  }
};

// PUT /api/rules/:id - Toggle active / update configuration (admin)
exports.updateRule = async (req, res, next) => {
  try {
    const rule = await AuditRule.findById(req.params.id);
    if (!rule) {
      return res.status(404).json({ error: 'Rule not found', details: null });
    }

    const { active, configuration, severity } = req.body;
    if (active !== undefined) rule.active = Boolean(active);
    if (configuration !== undefined) rule.configuration = configuration;
    if (severity !== undefined) rule.severity = severity;

    await rule.save();
    res.json({ message: 'Rule updated', rule });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/rules/:id - Deactivate a rule (admin)
exports.deleteRule = async (req, res, next) => {
  try {
    const rule = await AuditRule.findById(req.params.id);
    if (!rule) {
      return res.status(404).json({ error: 'Rule not found', details: null });
    }
    rule.active = false;
    await rule.save();
    res.json({ message: 'Rule deactivated', rule });
  } catch (err) {
    next(err);
  }
};
