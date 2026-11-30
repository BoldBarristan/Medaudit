const express = require('express');
const { body } = require('express-validator');
const categoryController = require('../controllers/categoryController');
const authenticate = require('../middleware/auth');
const requireRole = require('../middleware/role');
const validate = require('../middleware/validate');

const router = express.Router();

// Public / Authenticated read categories
router.get('/', authenticate, categoryController.getCategories);
router.get('/:id', authenticate, categoryController.getCategoryById);

// Admin-only management
router.post(
  '/',
  authenticate,
  requireRole('ADMIN'),
  [
    body('category_code').trim().notEmpty().withMessage('Category code is required'),
    body('name').trim().notEmpty().withMessage('Category name is required'),
    validate,
  ],
  categoryController.createCategory
);

router.put('/:id', authenticate, requireRole('ADMIN'), categoryController.updateCategory);
router.delete('/:id', authenticate, requireRole('ADMIN'), categoryController.deleteCategory);

module.exports = router;
