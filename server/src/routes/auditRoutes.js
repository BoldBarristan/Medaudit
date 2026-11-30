const express = require('express');
const auditController = require('../controllers/auditController');
const authenticate = require('../middleware/auth');

const router = express.Router();

router.use(authenticate);

// Run audit on a bill
router.post('/bills/:id/audit', auditController.runAudit);

// Get all audit runs for a bill
router.get('/bills/:id/audits', auditController.getBillAudits);

// Get a specific audit run
router.get('/audits/:runId', auditController.getAuditRunById);

module.exports = router;
