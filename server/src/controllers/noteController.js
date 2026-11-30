const ReviewNote = require('../models/ReviewNote');
const Bill = require('../models/Bill');

// POST /api/bills/:id/notes - Add a review note
exports.addNote = async (req, res, next) => {
  try {
    const bill = await Bill.findById(req.params.id);
    if (!bill) {
      return res.status(404).json({ error: 'Bill not found', details: null });
    }

    // USER can comment on own bills; REVIEWER/ADMIN can comment on any
    if (req.user.role === 'USER' && bill.owner_id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Forbidden: Access denied', details: null });
    }

    const { note_text, action, audit_result_id } = req.body;

    // Only REVIEWER/ADMIN can RESOLVE or ESCALATE
    const noteAction = action || 'COMMENT';
    if (['RESOLVE', 'ESCALATE'].includes(noteAction) && req.user.role === 'USER') {
      return res.status(403).json({
        error: 'Forbidden: Only reviewers and admins can resolve or escalate',
        details: null,
      });
    }

    const note = await ReviewNote.create({
      bill_id: bill._id,
      author_id: req.user._id,
      audit_result_id: audit_result_id || null,
      note_text: note_text.trim(),
      action: noteAction,
    });

    const populatedNote = await ReviewNote.findById(note._id).populate('author_id', 'name role');

    res.status(201).json({ message: 'Note added', note: populatedNote });
  } catch (err) {
    next(err);
  }
};

// GET /api/bills/:id/notes - Get all notes for a bill
exports.getNotes = async (req, res, next) => {
  try {
    const bill = await Bill.findById(req.params.id);
    if (!bill) {
      return res.status(404).json({ error: 'Bill not found', details: null });
    }

    if (req.user.role === 'USER' && bill.owner_id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Forbidden: Access denied', details: null });
    }

    const notes = await ReviewNote.find({ bill_id: bill._id })
      .populate('author_id', 'name role')
      .sort({ created_at: 1 });

    res.json({ notes });
  } catch (err) {
    next(err);
  }
};
