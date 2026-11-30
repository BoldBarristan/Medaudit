const mongoose = require('mongoose');

const reviewNoteSchema = new mongoose.Schema(
  {
    bill_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Bill',
      required: true,
      index: true,
    },
    author_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    audit_result_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'AuditResult',
      default: null,
    },
    note_text: {
      type: String,
      required: true,
      trim: true,
    },
    action: {
      type: String,
      enum: ['COMMENT', 'RESOLVE', 'ESCALATE'],
      default: 'COMMENT',
      required: true,
    },
    created_at: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: false,
    toJSON: {
      virtuals: true,
      transform: (doc, ret) => {
        ret.note_id = ret._id;
        return ret;
      },
    },
    toObject: { virtuals: true },
  }
);

reviewNoteSchema.virtual('note_id').get(function () {
  return this._id.toHexString();
});

const ReviewNote = mongoose.model('ReviewNote', reviewNoteSchema);

module.exports = ReviewNote;
