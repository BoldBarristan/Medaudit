const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    password_hash: {
      type: String,
      required: true,
    },
    role: {
      type: String,
      enum: ['USER', 'REVIEWER', 'ADMIN'],
      default: 'USER',
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ['ACTIVE', 'SUSPENDED', 'DELETED'],
      default: 'ACTIVE',
      required: true,
    },
  },
  {
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
    toJSON: {
      virtuals: true,
      transform: (doc, ret) => {
        ret.user_id = ret._id;
        delete ret.password_hash;
        return ret;
      },
    },
    toObject: { virtuals: true },
  }
);

userSchema.virtual('user_id').get(function () {
  return this._id.toHexString();
});

const User = mongoose.model('User', userSchema);

module.exports = User;
