const { runAuditPipeline } = require('../services/auditEngine/engine');
const AuditRun = require('../models/AuditRun');
const AuditResult = require('../models/AuditResult');
const Bill = require('../models/Bill');

// POST /api/bills/:id/audit - Run audit on a bill
exports.runAudit = async (req, res, next) => {
  try {
    const bill = await Bill.findById(req.params.id);
    if (!bill) {
      return res.status(404).json({ error: 'Bill not found', details: null });
    }

    // Check ownership (USER can only audit own bills, REVIEWER/ADMIN can audit any)
    if (req.user.role === 'USER' && bill.owner_id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Forbidden: You can only audit your own bills', details: null });
    }

    const result = await runAuditPipeline(bill._id, req.user._id);

    res.status(201).json({
      message: `Audit completed. Overall status: ${result.overall_status}`,
      auditRun: result.auditRun,
      auditResults: result.auditResults,
      overall_status: result.overall_status,
      calculatedTotals: result.calculatedTotals,
      bill: result.bill,
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/bills/:id/audits - Get all audit runs for a bill
exports.getBillAudits = async (req, res, next) => {
  try {
    const bill = await Bill.findById(req.params.id);
    if (!bill) {
      return res.status(404).json({ error: 'Bill not found', details: null });
    }

    if (req.user.role === 'USER' && bill.owner_id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Forbidden: Access denied', details: null });
    }

    const auditRuns = await AuditRun.find({ bill_id: bill._id })
      .populate('executed_by', 'name email')
      .sort({ started_at: -1 });

    res.json({ auditRuns });
  } catch (err) {
    next(err);
  }
};

// GET /api/audits/:runId - Get a specific audit run with results
exports.getAuditRunById = async (req, res, next) => {
  try {
    const auditRun = await AuditRun.findById(req.params.runId)
      .populate('executed_by', 'name email')
      .populate('bill_id');

    if (!auditRun) {
      return res.status(404).json({ error: 'Audit run not found', details: null });
    }

    const bill = auditRun.bill_id;
    if (req.user.role === 'USER' && bill.owner_id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Forbidden: Access denied', details: null });
    }

    const auditResults = await AuditResult.find({ audit_run_id: auditRun._id });

    res.json({ auditRun, auditResults });
  } catch (err) {
    next(err);
  }
};
