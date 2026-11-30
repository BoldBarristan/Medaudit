const mongoose = require('mongoose');

const billLineItemSchema = new mongoose.Schema(
  {
    bill_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Bill',
      required: true,
      index: true,
    },
    category_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ReferenceCategory',
      default: null,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    quantity: {
      type: Number,
      required: true,
      default: 1,
    },
    unit_price: {
      type: Number,
      required: true,
      default: 0, // integer paise
    },
    tax_amount: {
      type: Number,
      default: 0, // integer paise
    },
    discount_amount: {
      type: Number,
      default: 0, // integer paise
    },
    line_total: {
      type: Number,
      required: true,
      default: 0, // integer paise
    },
    source_confidence: {
      type: Number,
      min: 0,
      max: 1,
      default: null,
    },
  },
  {
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
    toJSON: {
      virtuals: true,
      transform: (doc, ret) => {
        ret.line_item_id = ret._id;
        return ret;
      },
    },
    toObject: { virtuals: true },
  }
);

billLineItemSchema.virtual('line_item_id').get(function () {
  return this._id.toHexString();
});

const BillLineItem = mongoose.model('BillLineItem', billLineItemSchema);

module.exports = BillLineItem;
