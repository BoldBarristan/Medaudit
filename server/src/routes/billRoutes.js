const express = require('express');
const { body } = require('express-validator');
const billController = require('../controllers/billController');
const authenticate = require('../middleware/auth');
const upload = require('../middleware/upload');
const validate = require('../middleware/validate');

const router = express.Router();

// All bill routes require authentication
router.use(authenticate);

// File upload bill creation (FR2)
router.post('/', upload.single('file'), billController.uploadBill);

// Manual bill creation (FR3, FR4)
router.post(
  '/manual',
  [
    body('bill_reference').trim().notEmpty().withMessage('Bill reference is required'),
    body('provider_name').trim().notEmpty().withMessage('Healthcare provider name is required'),
    body('bill_date').notEmpty().withMessage('Bill date is required').isISO8601().withMessage('Valid date format required'),
    body('grand_total').notEmpty().withMessage('Declared grand total is required'),
    validate,
  ],
  billController.createManualBill
);

// Search & list bills (FR10)
router.get('/', billController.getBills);

// Single bill operations
router.get('/:id', billController.getBillById);
router.put('/:id', billController.updateBill);
router.delete('/:id', billController.deleteBill);

// Authenticated file viewing (NFR3, Appendix B)
router.get('/:id/file', billController.getBillFile);

module.exports = router;
