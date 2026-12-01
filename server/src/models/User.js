const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: [true, 'Username is required'],
    unique: true,
    trim: true,
    lowercase: true,
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: 4,
  },
  role: {
    type: String,
    enum: ['sector_admin', 'unit_admin', 'secretariat_member'],
    required: true,
  },
  unitId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Unit',
    default: null,
    validate: {
      validator(value) {
        if (this.role === 'unit_admin') return value !== null;
        return value === null;
      },
      message: 'unitId must be set for unit_admin and null for other roles',
    },
  },
  secretariatMemberId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'SecretariatMember',
    default: null,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

userSchema.pre('save', async function hashPassword(next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.comparePassword = function comparePassword(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
