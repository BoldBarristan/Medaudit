const mongoose = require('mongoose');

const auditRuleSchema = new mongoose.Schema(
  {
    rule_id: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    version: {
      type: Number,
      required: true,
      default: 1,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    rule_type: {
      type: String,
      enum: ['ARITHMETIC', 'RANGE', 'DUPLICATE', 'VALIDATION', 'OTHER'],
      required: true,
    },
    severity: {
      type: String,
      enum: ['INFO', 'WARNING', 'HIGH', 'CRITICAL'],
      required: true,
    },
    configuration: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    active: {
      type: Boolean,
      default: true,
    },
    created_by: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    created_at: {
      type: Date,
      default: Date.now,
    },
  },
  {
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

auditRuleSchema.index({ rule_id: 1, version: 1 }, { unique: true });

const AuditRule = mongoose.model('AuditRule', auditRuleSchema);

module.exports = AuditRule;
