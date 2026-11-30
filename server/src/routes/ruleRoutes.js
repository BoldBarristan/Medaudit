const express = require('express');
const { body } = require('express-validator');
const ruleController = require('../controllers/ruleController');
const authenticate = require('../middleware/auth');
const requireRole = require('../middleware/role');
const validate = require('../middleware/validate');

const router = express.Router();

router.use(authenticate);

// All users can read rules
router.get('/', ruleController.getRules);
router.get('/:id', ruleController.getRuleById);

// Admin-only operations
router.post(
  '/',
  requireRole('ADMIN'),
  [
    body('rule_id').trim().notEmpty().withMessage('Rule ID is required'),
    body('name').trim().notEmpty().withMessage('Rule name is required'),
    body('description').trim().notEmpty().withMessage('Rule description is required'),
    validate,
  ],
  ruleController.createRule
);

router.post('/:ruleId/version', requireRole('ADMIN'), ruleController.createRuleVersion);
router.put('/:id', requireRole('ADMIN'), ruleController.updateRule);
router.delete('/:id', requireRole('ADMIN'), ruleController.deleteRule);

module.exports = router;
