import User from '../models/User.js';
import generateToken from '../utils/generateToken.js';
import { AUTH_ERROR_CODES } from '../utils/authErrorCodes.js';
import { successResponse, errorResponse } from '../utils/apiResponse.js';
import crypto from 'crypto';
import sendEmail from '../services/emailService.js';
import { safeResetEmailError } from '../utils/resetEmailLog.js';
import { sendSms, normalizeVietnamPhone } from '../services/smsService.js';
export const registerUser = async (req, res, next) => {
  try {
    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      return errorResponse(res, 'Dữ liệu đăng ký không hợp lệ.', [], 400);
    }
    const { fullName, email, phone, password } = req.body;

    // Basic validation
    if (typeof fullName !== 'string' || typeof email !== 'string' ||
        typeof password !== 'string' || !fullName.trim() || !email || !password) {
      return errorResponse(res, 'Vui lòng điền đầy đủ các thông tin bắt buộc.', [
        { field: 'all', message: 'fullName, email, and password are required.' }
      ], 400);
    }

    if (phone !== undefined && phone !== null && typeof phone !== 'string') {
      return errorResponse(res, 'Số điện thoại phải là chuỗi ký tự.', [
        { field: 'phone', message: 'Invalid phone type' }
      ], 400);
    }

    if (password.length < 6) {
      return errorResponse(res, 'Mật khẩu phải có ít nhất 6 ký tự.', [
        { field: 'password', message: 'Password too short' }
      ], 400);
    }

    // Registration policy only: leave login and existing bcrypt hashes compatible.
    if (Buffer.byteLength(password, 'utf8') > 72) {
      return errorResponse(res, 'Mật khẩu không được vượt quá 72 byte UTF-8.', [
        { field: 'password', message: 'Password exceeds 72 UTF-8 bytes' }
      ], 400);
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return errorResponse(res, 'Email không đúng định dạng.', [
        { field: 'email', message: 'Invalid email format' }
      ], 400);
    }

    // Check if user exists
    const userExists = await User.findOne({ email });

    if (userExists) {
      return errorResponse(res, 'Email này đã được đăng ký.', [
        { field: 'email', message: 'Email already exists' }
      ], 409); // Conflict
    }

    // Create user
    const user = await User.create({
      fullName,
      email,
      phone,
      password, // Will be hashed by pre-save hook
    });

    if (user) {
      const token = generateToken(user._id, user.role, user.authVersion ?? 0);

      // Respond following API_SPEC
      return successResponse(
        res,
        'Đăng ký tài khoản thành công.',
        {
          user, // password is removed by toJSON in the model
          token,
        },
        201
      );
    } else {
      return errorResponse(res, 'Dữ liệu không hợp lệ.', [], 400);
    }
  } catch (error) {
    // The unique email index is authoritative when concurrent prechecks both pass.
    if (error.code === 11000 && error.keyPattern?.email === 1 &&
        Object.keys(error.keyPattern).length === 1) {
      return errorResponse(res, 'Email này đã được đăng ký.', [
        { field: 'email', message: 'Email already exists' }
      ], 409);
    }
    next(error);
  }
};

const LOGIN_FAILURE_MESSAGE = 'Không thể đăng nhập. Vui lòng kiểm tra thông tin hoặc liên hệ hỗ trợ.';
export const loginUser = async (req, res, next) => {
  try {
    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      return errorResponse(res, 'Dữ liệu đăng nhập không hợp lệ.', [], 400);
    }
    const { email, password } = req.body;

    // Validate types before any query or password comparison.
    if (typeof email !== 'string' || typeof password !== 'string' || !email || !password) {
      return errorResponse(res, 'Vui lòng nhập email và mật khẩu.', [
        { field: 'all', message: 'Email and password are required' }
      ], 400);
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return errorResponse(res, 'Email không đúng định dạng.', [], 400);
    }

    // Find user by email
    const user = await User.findOne({ email });

    // Always compare, before any other check: skipping it for an unknown or locked account would reveal
    // by response time which emails are registered. An empty user has no password and never matches.
    const isMatch = await (user ?? new User()).matchPassword(password);

    if (!user || user.isActive === false || !isMatch) {
      return errorResponse(res, LOGIN_FAILURE_MESSAGE, [], 401);
    }

    // Generate token
    const token = generateToken(user._id, user.role, user.authVersion ?? 0);

    return successResponse(
      res,
      'Đăng nhập thành công.',
      {
        user, // password will be removed by toJSON method
        token,
      },
      200
    );
  } catch (error) {
    next(error);
  }
};

export const getUserProfile = async (req, res, next) => {
  try {
    const user = req.user;
    if (user) {
      // protect() does not load the password; tell Google-only accounts apart for the change-password page.
      if (user.googleId && !(await User.exists({ _id: user._id, password: { $type: 'string' } }))) {
        return successResponse(res, 'Lấy thông tin thành công.', { user: { ...user.toJSON(), hasPassword: false } }, 200);
      }
      return successResponse(res, 'Lấy thông tin thành công.', { user }, 200);
    } else {
      return errorResponse(res, 'Không tìm thấy người dùng.', [], 404);
    }
  } catch (error) {
    next(error);
  }
};

import { uploadImageBuffer } from '../services/cloudinaryService.js';
import { prepareImages } from '../utils/imageValidation.js';
import { MAX_AVATAR_BYTES, AVATAR_SIZE_MESSAGE, managedAvatar, cleanupUnreferencedAvatar } from '../utils/profileAvatar.js';

export const updateUserProfile = async (req, res, next) => {
  try {
    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      return errorResponse(res, 'Dữ liệu yêu cầu không hợp lệ.', [], 400);
    }
    const { fullName, phone } = req.body;
    let trimmedFullName;
    let targetPhone;

    if (fullName !== undefined) {
      if (typeof fullName !== 'string') {
        return errorResponse(res, 'Họ tên không hợp lệ.', [], 400);
      }
      trimmedFullName = fullName.trim();
      if (!trimmedFullName) {
        return errorResponse(res, 'Vui lòng nhập họ tên.', [], 400);
      }
    }

    if (phone !== undefined) {
      if (typeof phone !== 'string') {
        return errorResponse(res, 'Số điện thoại không hợp lệ.', [], 400);
      }
      const trimmedPhone = phone.trim();
      targetPhone = trimmedPhone === '' ? '' : trimmedPhone;
    }


    if (req.file?.buffer?.length > MAX_AVATAR_BYTES) return errorResponse(res, AVATAR_SIZE_MESSAGE, [], 400);
    const prepared = req.file && await prepareImages([req.file]);
    if (prepared?.error) return errorResponse(res, prepared.error, [], prepared.status, prepared.code);
    let uploadResult = null;
    let newAsset = null;
    if (req.file) {
      uploadResult = await uploadImageBuffer(prepared.buffers[0], { folder: 'nongtro-ai/avatars', overwrite: false });
      newAsset = managedAvatar({ avatar: uploadResult?.secureUrl, avatarPublicId: uploadResult?.publicId });
      if (!newAsset) throw new Error('Invalid avatar storage metadata');
    }
    const updates = { updatedAt: new Date() };
    if (trimmedFullName !== undefined) updates.fullName = trimmedFullName;
    if (targetPhone !== undefined) updates.phone = targetPhone;
    if (newAsset) { updates.avatar = newAsset.url; updates.avatarPublicId = newAsset.publicId; }
    let previous;
    try {
      // Return the actual previous image in the same atomic write, even when uploads overlap.
      previous = await User.findOneAndUpdate({ _id: req.user._id }, { $set: updates }, {
        returnDocument: 'before', runValidators: true, timestamps: false,
      });
    } catch (error) {
      try { await cleanupUnreferencedAvatar(newAsset); } catch (cleanupError) { console.error('Avatar cleanup failed after DB error', cleanupError); }
      throw error;
    }
    if (!previous) {
      try { await cleanupUnreferencedAvatar(newAsset); } catch (cleanupError) { console.error('Avatar cleanup failed for missing user', cleanupError); }
      return errorResponse(res, 'Không tìm thấy người dùng.', [], 404);
    }
    if (newAsset) {
      try { await cleanupUnreferencedAvatar(managedAvatar(previous)); } catch (cleanupError) { console.error('Old avatar cleanup failed after commit', cleanupError); }
    }
    previous.set(updates);
    return successResponse(res, 'Cập nhật hồ sơ thành công.', { user: previous }, 200);
  } catch (error) {
    next(error);
  }
};

export const changePassword = async (req, res, next) => {
  try {
    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      return errorResponse(res, 'Dữ liệu đổi mật khẩu không hợp lệ.', [], 400);
    }
    const { currentPassword, newPassword, confirmPassword } = req.body;

    if (typeof currentPassword !== 'string' || typeof newPassword !== 'string' ||
        typeof confirmPassword !== 'string' || !currentPassword || !newPassword || !confirmPassword) {
      return errorResponse(res, 'Vui lòng điền đầy đủ thông tin mật khẩu.', [], 400);
    }

    if (newPassword !== confirmPassword) {
      return errorResponse(res, 'Mật khẩu mới và mật khẩu xác nhận không khớp.', [], 400);
    }

    if (newPassword.length < 6) {
      return errorResponse(res, 'Mật khẩu mới phải có ít nhất 6 ký tự.', [], 400);
    }

    if (Buffer.byteLength(newPassword, 'utf8') > 72) {
      return errorResponse(res, 'Mật khẩu mới không được vượt quá 72 byte UTF-8.', [], 400);
    }

    const user = await User.findById(req.user._id);
    if (!user) {
      return errorResponse(res, 'Không tìm thấy người dùng.', [], 404);
    }

    if (user.googleId && !user.password) {
      return errorResponse(res, 'Tài khoản đăng nhập bằng Google này chưa có mật khẩu. Hãy dùng chức năng Quên mật khẩu để tạo mật khẩu qua email.', [], 400, AUTH_ERROR_CODES.PASSWORD_NOT_SET);
    }

    const isMatch = await user.matchPassword(currentPassword);
    if (!isMatch) {
      return errorResponse(res, 'Mật khẩu hiện tại không đúng.', [], 401, AUTH_ERROR_CODES.CURRENT_PASSWORD_INVALID);
    }

    const isSamePassword = await user.matchPassword(newPassword);
    if (isSamePassword) {
      return errorResponse(res, 'Mật khẩu mới không được trùng với mật khẩu cũ.', [], 400);
    }

    user.password = newPassword;
    user.passwordChangedAt = Date.now();
    user.authVersion = (user.authVersion ?? 0) + 1;
    await user.save();

    return successResponse(res, 'Đổi mật khẩu thành công. Vui lòng đăng nhập lại.', {}, 200);
  } catch (error) {
    if (error.name === 'VersionError') {
      return errorResponse(res, 'Mật khẩu đã được thay đổi bởi một yêu cầu khác. Vui lòng đăng nhập lại.', [], 401, AUTH_ERROR_CODES.SESSION_INVALID);
    }
    next(error);
  }
};

// Reset links must point at the configured frontend, never at the request host.
function resetFrontendOrigin() {
  const local = ['development', 'test'].includes(process.env.NODE_ENV);
  const value = process.env.FRONTEND_URL?.trim();
  if (!value) return local ? 'http://localhost:5173' : null;
  if (!/^https?:\/\/[^/@?#\\\s]+\/*$/i.test(value)) return null;

  let url;
  try {
    url = new URL(value);
  } catch {
    return null;
  }

  if (!local) {
    const host = url.hostname.replace(/\.+$/, '');
    const loopback = host === 'localhost' || host.endsWith('.localhost') ||
      host.startsWith('127.') || host === '0.0.0.0' || host === '[::1]' ||
      host === '[::]' || host.startsWith('[::ffff:7f');
    if (url.protocol !== 'https:' || !host || loopback) return null;
  }
  return url.origin;
}

// Names are user input: anyone can register someone else's address with a crafted name.
const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export const forgotPassword = async (req, res, next) => {
  try {
    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      return errorResponse(res, 'Dữ liệu không hợp lệ.', [], 400);
    }

    const { email } = req.body;
    if (typeof email !== 'string' || !email.trim()) {
      return errorResponse(res, 'Vui lòng cung cấp email.', [], 400);
    }

    const user = await User.findOne({ email, isActive: true });
    
    // Always return the same message to prevent email enumeration
    const commonMessage = 'Yêu cầu đã được tiếp nhận. Nếu email khớp với tài khoản đủ điều kiện, vui lòng kiểm tra hộp thư để nhận hướng dẫn đặt lại mật khẩu.';

    if (!user) {
      return successResponse(res, commonMessage, {}, 200);
    }

    const frontendUrl = resetFrontendOrigin();
    if (!frontendUrl) {
      console.error('Reset email disabled: missing or invalid FRONTEND_URL');
      return successResponse(res, commonMessage, {}, 200);
    }

    const resetToken = user.createPasswordResetToken();
    const tokenHash = user.resetPasswordToken;
    await user.save({ validateBeforeSave: false });

    // Answer before contacting SMTP: waiting would reveal, by response time, that the account exists.
    successResponse(res, commonMessage, {}, 200);

    try {
      const actualResetUrl = `${frontendUrl}/reset-password/${resetToken}`;

      const message = `Bạn nhận được email này vì bạn (hoặc ai đó) đã yêu cầu đặt lại mật khẩu cho tài khoản của bạn tại Nông Trợ AI.\n\n` +
                      `Vui lòng nhấp vào liên kết sau hoặc dán vào trình duyệt để hoàn tất quá trình:\n\n` +
                      `${actualResetUrl}\n\n` +
                      `Lưu ý: Liên kết này chỉ có hiệu lực trong 15 phút.\n` +
                      `Nếu bạn không yêu cầu, vui lòng bỏ qua email này và mật khẩu của bạn sẽ không bị thay đổi.\n`;

      const html = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 10px;">
          <h2 style="color: #059669; text-align: center; margin-bottom: 5px;">Nông Trợ AI</h2>
          <h3 style="color: #1e293b; text-align: center; margin-top: 0;">Khôi phục mật khẩu của bạn</h3>
          <p style="color: #334155; font-size: 16px;">Xin chào ${escapeHtml(user.fullName || 'bạn')},</p>
          <p style="color: #334155; font-size: 16px;">Bạn vừa yêu cầu đặt lại mật khẩu cho tài khoản Nông Trợ AI. Nhấn nút bên dưới để tiếp tục.</p>
          <div style="text-align: center; margin: 30px 0;">
            <a href="${actualResetUrl}" style="background-color: #059669; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; font-weight: bold; display: inline-block;">ĐẶT LẠI MẬT KHẨU</a>
          </div>
          <p style="color: #64748b; font-size: 14px;">Hoặc copy đường link này vào trình duyệt:</p>
          <p style="color: #059669; font-size: 14px; word-break: break-all;">${actualResetUrl}</p>
          <p style="color: #ef4444; font-size: 14px; margin-top: 30px;">Link có hiệu lực trong 15 phút. Nếu bạn không yêu cầu, hãy bỏ qua email này.</p>
          <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
          <p style="color: #94a3b8; font-size: 12px; text-align: center;">© 2026 Nông Trợ AI. Tất cả các quyền được bảo lưu.</p>
        </div>
      `;

      await sendEmail({
        email: user.email,
        subject: 'Nông Trợ AI - Đặt lại mật khẩu',
        message,
        html
      });
      
      // A persisted pending hash is unusable, even if SMTP/cleanup fails.
      // Activate only our still-current request after SMTP has acknowledged delivery.
      await User.updateOne(
        { _id: user._id, resetPasswordToken: tokenHash, resetPasswordState: 'pending',
          isActive: true, resetPasswordExpire: { $gt: new Date(Date.now()) } },
        { $set: { resetPasswordState: 'active' } }
      );
    } catch (err) {
      console.error('Reset email send/activation failed', safeResetEmailError(err));
      try {
        await User.updateOne(
          { _id: user._id, resetPasswordToken: tokenHash, resetPasswordState: 'pending' },
          { $unset: { resetPasswordToken: 1, resetPasswordExpire: 1, resetPasswordState: 1 } }
        );
      } catch (cleanupErr) {
        // Cleanup is best effort, not the authorization barrier. Residual pending
        // tokens cannot reset passwords.
        console.error('Reset email cleanup failed', safeResetEmailError(cleanupErr));
      }
    }
  } catch (error) {
    next(error);
  }
};

export const resetPassword = async (req, res, next) => {
  try {
    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      return errorResponse(res, 'Dữ liệu không hợp lệ.', [], 400);
    }

    const { token } = req.params;
    if (typeof token !== 'string' || !token.trim()) {
      return errorResponse(res, 'Token không hợp lệ hoặc đã hết hạn.', [], 400, AUTH_ERROR_CODES.RESET_TOKEN_INVALID);
    }

    const { newPassword, confirmPassword } = req.body;

    if (typeof newPassword !== 'string' || typeof confirmPassword !== 'string' || !newPassword || !confirmPassword) {
      return errorResponse(res, 'Vui lòng nhập mật khẩu mới và xác nhận mật khẩu.', [], 400);
    }

    if (newPassword !== confirmPassword) {
      return errorResponse(res, 'Mật khẩu mới và mật khẩu xác nhận không khớp.', [], 400);
    }

    if (newPassword.length < 6) {
      return errorResponse(res, 'Mật khẩu mới phải có ít nhất 6 ký tự.', [], 400);
    }

    if (Buffer.byteLength(newPassword, 'utf8') > 72) {
      return errorResponse(res, 'Mật khẩu mới không được vượt quá 72 byte UTF-8.', [], 400);
    }

    // Hash the token from URL to compare with DB
    const resetPasswordToken = crypto.createHash('sha256').update(token).digest('hex');

    const user = await User.findOne({
      resetPasswordToken,
      resetPasswordState: 'active',
      isActive: true,
      resetPasswordExpire: { $gt: Date.now() },
    });

    if (!user) {
      return errorResponse(res, 'Token không hợp lệ hoặc đã hết hạn.', [], 400, AUTH_ERROR_CODES.RESET_TOKEN_INVALID);
    }

    // Set new password, advance authVersion, and consume reset token in the same atomic save
    user.password = newPassword;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;
    user.resetPasswordState = undefined;
    user.passwordChangedAt = Date.now();
    user.authVersion = (user.authVersion ?? 0) + 1;
    user.$locals.requiredResetTokenHash = resetPasswordToken;

    await user.save();

    return successResponse(res, 'Đặt lại mật khẩu thành công. Bạn có thể đăng nhập bằng mật khẩu mới.', {}, 200);
  } catch (error) {
    if (error.name === 'VersionError' || error.name === 'DocumentNotFoundError') {
      return errorResponse(res, 'Token không hợp lệ hoặc đã hết hạn.', [], 400, AUTH_ERROR_CODES.RESET_TOKEN_INVALID);
    }
    next(error);
  }
};


const SMS_COMMON_MESSAGE = 'N\u1ebfu s\u1ed1 \u0111i\u1ec7n tho\u1ea1i t\u1ed3n t\u1ea1i, m\u00e3 kh\u00f4i ph\u1ee5c s\u1ebd \u0111\u01b0\u1ee3c g\u1eedi.';
const SMS_INVALID_MESSAGE = 'M\u00e3 kh\u00f4i ph\u1ee5c kh\u00f4ng h\u1ee3p l\u1ec7 ho\u1eb7c \u0111\u00e3 h\u1ebft h\u1ea1n.';
const smsBody = body => body && typeof body === 'object' && !Array.isArray(body);
// Phone is not unique in the existing profile contract: never pick an arbitrary owner.
const smsAccount = async normalized => {
  // Match exactly the spellings accepted by normalizeVietnamPhone, including stored separators.
  // The regex is built only from already-validated digits and a literal plus, never raw input.
  const digits = normalized.slice(3), separator = '[\\s().-]*';
  const spellings = ['0' + digits, '84' + digits, '+84' + digits]
    .map(value => [...value].map(c => c === '+' ? '\\+' : c).join(separator));
  const phonePattern = new RegExp('^' + separator + '(?:' + spellings.join('|') + ')' + separator + '$');
  const users = await User.find({ phone: phonePattern }).limit(2);
  return users.length === 1 && users[0].isActive === true ? users[0] : null;
};

export const forgotPasswordPhone = async (req, res) => {
  if (process.env.ENABLE_SMS_OTP !== 'true') {
    return errorResponse(res, 'Ch\u1ee9c n\u0103ng kh\u00f4i ph\u1ee5c b\u1eb1ng SMS hi\u1ec7n ch\u01b0a \u0111\u01b0\u1ee3c b\u1eadt. Vui l\u00f2ng s\u1eed d\u1ee5ng email.', [], 503);
  }
  let normalized;
  try { normalized = normalizeVietnamPhone(smsBody(req.body) ? req.body.phone : undefined); }
  catch { return errorResponse(res, 'S\u1ed1 \u0111i\u1ec7n tho\u1ea1i kh\u00f4ng h\u1ee3p l\u1ec7.', [], 400); }
  try {
    const user = await smsAccount(normalized);
    if (!user) return successResponse(res, SMS_COMMON_MESSAGE, {}, 200);
    const now = Date.now(), otp = crypto.randomInt(100000, 1000000).toString();
    const hash = crypto.createHash('sha256').update(otp).digest('hex');
    // Atomic cooldown claim: simultaneous requests cannot both send.
    const claimed = await User.findOneAndUpdate({
      _id: user._id, phone: user.phone, isActive: true,
      $or: [{ resetOtpLastSentAt: { $exists: false } }, { resetOtpLastSentAt: null },
        { resetOtpLastSentAt: { $lte: new Date(now - 60000) } }],
    }, { $set: { resetOtpHash: hash, resetOtpState: 'pending', resetOtpExpire: new Date(now + 300000),
      resetOtpAttempts: 0, resetOtpLastSentAt: new Date(now) } }, { returnDocument: 'after' });
    if (!claimed) return successResponse(res, SMS_COMMON_MESSAGE, {}, 200);
    try {
      await sendSms({ to: normalized, message: 'M\u00e3 kh\u00f4i ph\u1ee5c m\u1eadt kh\u1ea9u N\u00f4ng Tr\u1ee3 AI c\u1ee7a b\u1ea1n l\u00e0: ' + otp + '. M\u00e3 c\u00f3 hi\u1ec7u l\u1ef1c trong 5 ph\u00fat.' });
      await User.updateOne({ _id: user._id, phone: user.phone, isActive: true, resetOtpHash: hash,
        resetOtpState: 'pending', resetOtpExpire: { $gt: new Date(Date.now()) } },
      { $set: { resetOtpState: 'active' } });
    } catch {
      // Residual pending hashes cannot authorize reset, even when cleanup fails.
      console.error('Reset SMS send/activation failed');
      try { await User.updateOne({ _id: user._id, resetOtpHash: hash, resetOtpState: 'pending' },
        { $unset: { resetOtpHash: 1, resetOtpExpire: 1, resetOtpState: 1, resetOtpLastSentAt: 1 },
          $set: { resetOtpAttempts: 0 } }); }
      catch { console.error('Reset SMS cleanup failed'); }
    }
  } catch { console.error('Reset SMS request failed'); }
  // Includes cooldown, ineligible/ambiguous owner, provider and DB failures.
  return successResponse(res, SMS_COMMON_MESSAGE, {}, 200);
};

export const resetPasswordPhone = async (req, res, next) => {
  if (process.env.ENABLE_SMS_OTP !== 'true') {
    return errorResponse(res, 'Ch\u1ee9c n\u0103ng kh\u00f4i ph\u1ee5c b\u1eb1ng SMS hi\u1ec7n ch\u01b0a \u0111\u01b0\u1ee3c b\u1eadt. Vui l\u00f2ng s\u1eed d\u1ee5ng email.', [], 503);
  }
  if (!smsBody(req.body)) return errorResponse(res, 'D\u1eef li\u1ec7u kh\u00f4ng h\u1ee3p l\u1ec7.', [], 400);
  const { phone, otp, password } = req.body;
  if (typeof otp !== 'string' || !/^\d{6}$/.test(otp) || typeof password !== 'string' || password.length < 6 || Buffer.byteLength(password, 'utf8') > 72) {
    return errorResponse(res, 'M\u00e3 OTP ph\u1ea3i g\u1ed3m 6 ch\u1eef s\u1ed1; m\u1eadt kh\u1ea9u t\u1eeb 6 k\u00fd t\u1ef1, t\u1ed1i \u0111a 72 byte UTF-8.', [], 400);
  }
  let normalized;
  try { normalized = normalizeVietnamPhone(phone); }
  catch { return errorResponse(res, 'S\u1ed1 \u0111i\u1ec7n tho\u1ea1i kh\u00f4ng h\u1ee3p l\u1ec7.', [], 400); }
  try {
    const user = await smsAccount(normalized);
    if (!user || !user.resetOtpHash || user.resetOtpState !== 'active' ||
        !user.resetOtpExpire || user.resetOtpExpire.getTime() <= Date.now() || user.resetOtpAttempts >= 5) {
      return errorResponse(res, SMS_INVALID_MESSAGE, [], 400);
    }
    const hash = crypto.createHash('sha256').update(otp).digest('hex');
    if (hash !== user.resetOtpHash) {
      await User.updateOne({ _id: user._id, phone: user.phone, isActive: true, resetOtpHash: user.resetOtpHash,
        resetOtpState: 'active', resetOtpExpire: { $gt: new Date(Date.now()) }, resetOtpAttempts: { $lt: 5 } },
      { $inc: { resetOtpAttempts: 1 } });
      return errorResponse(res, SMS_INVALID_MESSAGE, [], 400);
    }
    user.password = password;
    user.passwordChangedAt = Date.now();
    user.authVersion = (user.authVersion ?? 0) + 1;
    user.$locals.requiredResetOtpHash = hash;
    user.$locals.requiredResetOtpPhone = user.phone;
    user.resetOtpHash = undefined; user.resetOtpExpire = undefined; user.resetOtpState = undefined;
    user.resetOtpAttempts = 0; user.resetOtpLastSentAt = undefined;
    await user.save();
    return successResponse(res, '\u0110\u1eb7t l\u1ea1i m\u1eadt kh\u1ea9u th\u00e0nh c\u00f4ng.', {}, 200);
  } catch (error) {
    if (['VersionError', 'DocumentNotFoundError'].includes(error.name)) return errorResponse(res, SMS_INVALID_MESSAGE, [], 400);
    next(error);
  }
};
