const express = require('express');
const { getBillReport } = require('../services/reportService');
const authenticate = require('../middleware/auth');

const router = express.Router();

router.use(authenticate);
router.get('/bills/:id', getBillReport);

module.exports = router;
