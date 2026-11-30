const mongoose = require('mongoose');

const billSchema = new mongoose.Schema(
  {
    owner_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    bill_reference: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    provider_name: {
      type: String,
      required: true,
      trim: true,
    },
    bill_date: {
      type: Date,
      required: true,
      index: true,
    },
    currency: {
      type: String,
      default: 'INR',
      uppercase: true,
    },
    subtotal: {
      type: Number,
      required: true,
      default: 0, // integer paise
    },
    tax_total: {
      type: Number,
      default: 0, // integer paise
    },
    discount_total: {
      type: Number,
      default: 0, // integer paise
    },
    grand_total: {
      type: Number,
      required: true,
      default: 0, // integer paise
    },
    file_uri: {
      type: String,
      default: null,
    },
    file_original_name: {
      type: String,
      default: null,
    },
    file_mime_type: {
      type: String,
      default: null,
    },
    status: {
      type: String,
      enum: ['DRAFT', 'READY', 'AUDITED', 'FLAGGED', 'REVIEW'],
      default: 'DRAFT',
      index: true,
    },
  },
  {
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
    toJSON: {
      virtuals: true,
      transform: (doc, ret) => {
        ret.bill_id = ret._id;
        return ret;
      },
    },
    toObject: { virtuals: true },
  }
);

billSchema.virtual('bill_id').get(function () {
  return this._id.toHexString();
});

billSchema.index({ owner_id: 1, status: 1 });
billSchema.index({ bill_reference: 1, provider_name: 1, bill_date: 1 });

const Bill = mongoose.model('Bill', billSchema);

module.exports = Bill;
