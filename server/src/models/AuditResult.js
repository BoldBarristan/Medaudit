const mongoose = require('mongoose');

const auditResultSchema = new mongoose.Schema(
  {
    audit_run_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'AuditRun',
      required: true,
      index: true,
    },
    rule_id: {
      type: String,
      required: true,
      index: true,
    },
    rule_version: {
      type: Number,
      required: true,
    },
    line_item_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'BillLineItem',
      default: null,
    },
    outcome: {
      type: String,
      enum: ['PASS', 'WARNING', 'FLAG', 'REVIEW'],
      required: true,
      index: true,
    },
    observed_value: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    expected_value: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    message: {
      type: String,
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
        ret.audit_result_id = ret._id;
        return ret;
      },
    },
    toObject: { virtuals: true },
  }
);

auditResultSchema.virtual('audit_result_id').get(function () {
  return this._id.toHexString();
});

const AuditResult = mongoose.model('AuditResult', auditResultSchema);

module.exports = AuditResult;
