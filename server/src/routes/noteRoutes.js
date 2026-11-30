const express = require('express');
const { body } = require('express-validator');
const noteController = require('../controllers/noteController');
const authenticate = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = express.Router();

router.use(authenticate);

router.post(
  '/bills/:id/notes',
  [
    body('note_text').trim().notEmpty().withMessage('Note text is required'),
    body('action').optional().isIn(['COMMENT', 'RESOLVE', 'ESCALATE']).withMessage('Action must be COMMENT, RESOLVE, or ESCALATE'),
    validate,
  ],
  noteController.addNote
);

router.get('/bills/:id/notes', noteController.getNotes);

module.exports = router;
