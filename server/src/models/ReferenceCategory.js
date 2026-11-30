const mongoose = require('mongoose');

const referenceCategorySchema = new mongoose.Schema(
  {
    category_code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      default: '',
    },
    reference_min: {
      type: Number,
      default: 0, // integer paise
    },
    reference_max: {
      type: Number,
      default: 0, // integer paise
    },
    unit: {
      type: String,
      default: 'INR',
    },
    active: {
      type: Boolean,
      default: true,
    },
    created_at: {
      type: Date,
      default: Date.now,
    },
    updated_at: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: false,
    toJSON: {
      virtuals: true,
      transform: (doc, ret) => {
        ret.category_id = ret._id;
        return ret;
      },
    },
    toObject: { virtuals: true },
  }
);

referenceCategorySchema.virtual('category_id').get(function () {
  return this._id.toHexString();
});

referenceCategorySchema.pre('save', function (next) {
  this.updated_at = new Date();
  if (typeof next === 'function') next();
});

const ReferenceCategory = mongoose.model('ReferenceCategory', referenceCategorySchema);

module.exports = ReferenceCategory;
