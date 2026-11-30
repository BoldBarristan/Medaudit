const mongoose = require('mongoose');

const auditRunSchema = new mongoose.Schema(
  {
    bill_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Bill',
      required: true,
      index: true,
    },
    executed_by: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    started_at: {
      type: Date,
      default: Date.now,
    },
    completed_at: {
      type: Date,
      default: null,
    },
    overall_status: {
      type: String,
      enum: ['CLEAN', 'FLAGGED', 'REVIEW', 'FAILED'],
      default: 'CLEAN',
      index: true,
    },
    ruleset_version: {
      type: String,
      default: '1.0.0',
    },
    total_flags: {
      type: Number,
      default: 0,
    },
    engine_version: {
      type: String,
      default: '1.0.0',
    },
    error_message: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: false,
    toJSON: {
      virtuals: true,
      transform: (doc, ret) => {
        ret.audit_run_id = ret._id;
        return ret;
      },
    },
    toObject: { virtuals: true },
  }
);

auditRunSchema.virtual('audit_run_id').get(function () {
  return this._id.toHexString();
});

const AuditRun = mongoose.model('AuditRun', auditRunSchema);

module.exports = AuditRun;
