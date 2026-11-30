const Bill = require('../models/Bill');
const AuditRun = require('../models/AuditRun');

// GET /api/dashboard/summary
exports.getDashboardSummary = async (req, res, next) => {
  try {
    const ownerFilter = req.user.role === 'USER' ? { owner_id: req.user._id } : {};

    const [totalBills, draftBills, readyBills, auditedBills, flaggedBills, reviewBills] =
      await Promise.all([
        Bill.countDocuments(ownerFilter),
        Bill.countDocuments({ ...ownerFilter, status: 'DRAFT' }),
        Bill.countDocuments({ ...ownerFilter, status: 'READY' }),
        Bill.countDocuments({ ...ownerFilter, status: 'AUDITED' }),
        Bill.countDocuments({ ...ownerFilter, status: 'FLAGGED' }),
        Bill.countDocuments({ ...ownerFilter, status: 'REVIEW' }),
      ]);

    const recentBills = await Bill.find(ownerFilter)
      .populate('owner_id', 'name email')
      .sort({ created_at: -1 })
      .limit(10);

    const recentAuditRuns = await AuditRun.find()
      .populate('bill_id', 'bill_reference provider_name')
      .populate('executed_by', 'name')
      .sort({ started_at: -1 })
      .limit(5);

    res.json({
      summary: {
        total: totalBills,
        draft: draftBills,
        ready: readyBills,
        audited: auditedBills,
        flagged: flaggedBills,
        review: reviewBills,
        clean: auditedBills, // AUDITED = CLEAN
      },
      recentBills,
      recentAuditRuns,
    });
  } catch (err) {
    next(err);
  }
};
