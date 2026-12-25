import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';

const userSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: [true, 'Vui lòng nhập họ tên'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Vui lòng nhập email'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    phone: {
      type: String,
      trim: true,
    },
    password: {
      type: String,
      // Accounts created with Google have no password until the owner sets one by email reset.
      required: [function () { return !this.googleId; }, 'Vui lòng nhập mật khẩu'],
      minlength: 6,
    },
    // Google's stable account id (the ID token `sub`), never the email.
    googleId: { type: String, unique: true, sparse: true },
    role: {
      type: String,
      enum: ['farmer', 'admin'],
      default: 'farmer',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    avatar: {
      type: String,
      default: '',
    },
    avatarPublicId: { type: String, default: '' },
    passwordChangedAt: Date,
    authVersion: { type: Number, default: 0, min: 0, select: true },
    resetPasswordToken: String,
    resetPasswordExpire: Date,
    // Missing state (including legacy links) is deliberately not active.
    resetPasswordState: { type: String, enum: ['pending', 'active'] },
    resetOtpState: { type: String, enum: ['pending', 'active'] },
    resetOtpHash: String,
    resetOtpExpire: Date,
    resetOtpAttempts: {
      type: Number,
      default: 0
    },
    resetOtpLastSentAt: Date,
  },
  {
    timestamps: true,
    optimisticConcurrency: ['password', 'passwordChangedAt', 'authVersion'],
  }
);

const HASH_ROUNDS = 10;
// Compared when an account has no password, so that the answer takes as long as for a wrong password.
const UNUSED_HASH = bcrypt.hashSync(crypto.randomBytes(32).toString('hex'), HASH_ROUNDS);

// Hash password before saving
userSchema.pre('save', async function () {
  if (!this.isModified('password')) {
    return;
  }
  const salt = await bcrypt.genSalt(HASH_ROUNDS);
  this.password = await bcrypt.hash(this.password, salt);
});

// Email reset: the same save() only matches while the request's token is still stored and unexpired.
// Runs after hashing, so the expiry is checked when the update is sent; no match -> VersionError, nothing written.
userSchema.pre('save', function () {
  const otpHash = this.$locals?.requiredResetOtpHash;
  if (otpHash) {
    this.$where = { isActive: true, phone: this.$locals.requiredResetOtpPhone, resetOtpHash: otpHash,
      resetOtpState: 'active', resetOtpExpire: { $gt: new Date(Date.now()) }, resetOtpAttempts: { $lt: 5 } };
    return;
  }
  const tokenHash = this.$locals?.requiredResetTokenHash;
  if (!tokenHash) {
    return;
  }
  this.$where = {
    isActive: true,
    resetPasswordToken: tokenHash,
    resetPasswordState: 'active',
    resetPasswordExpire: { $gt: new Date(Date.now()) },
  };
});

userSchema.post('save', function () {
  delete this.$where;
  if (this.$locals) {
    delete this.$locals.requiredResetTokenHash;
    delete this.$locals.requiredResetOtpHash;
    delete this.$locals.requiredResetOtpPhone;
  }
});

// Method to compare password
userSchema.methods.matchPassword = async function (enteredPassword) {
  if (!this.password) {
    await bcrypt.compare(enteredPassword, UNUSED_HASH);
    return false;
  }
  return await bcrypt.compare(enteredPassword, this.password);
};

// Method to generate password reset token
userSchema.methods.createPasswordResetToken = function () {
  const resetToken = crypto.randomBytes(32).toString('hex');
  this.resetPasswordToken = crypto.createHash('sha256').update(resetToken).digest('hex');
  this.resetPasswordState = 'pending';
  this.resetPasswordExpire = Date.now() + 15 * 60 * 1000; // 15 minutes
  return resetToken;
};

// Method to remove password from JSON output
userSchema.methods.toJSON = function () {
  const obj = this.toObject();
  if (this.googleId && this.isSelected('password') && !this.password) obj.hasPassword = false;
  delete obj.password;
  delete obj.googleId;
  delete obj.avatarPublicId;
  delete obj.authVersion;
  delete obj.resetPasswordToken;
  delete obj.resetPasswordExpire;
  delete obj.resetPasswordState;
  delete obj.resetOtpState;
  delete obj.resetOtpHash;
  delete obj.resetOtpExpire;
  delete obj.resetOtpAttempts;
  delete obj.resetOtpLastSentAt;
  return obj;
};

const User = mongoose.model('User', userSchema);
export default User;
