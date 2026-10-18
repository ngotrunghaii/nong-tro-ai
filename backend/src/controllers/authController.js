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

    if (!user) {
      return errorResponse(res, LOGIN_FAILURE_MESSAGE, [], 401);
    }

    // Check if account is active
    if (user.isActive === false) {
      return errorResponse(res, LOGIN_FAILURE_MESSAGE, [], 401);
    }

    // Compare password
    const isMatch = await user.matchPassword(password);

    if (!isMatch) {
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
      return successResponse(res, 'Lấy thông tin thành công.', { user }, 200);
    } else {
      return errorResponse(res, 'Không tìm thấy người dùng.', [], 404);
    }
  } catch (error) {
    next(error);
  }
};

import { uploadImageBuffer } from '../services/cloudinaryService.js';
import { MAX_AVATAR_BYTES, AVATAR_SIZE_MESSAGE, isDecodableAvatar, managedAvatar, cleanupUnreferencedAvatar } from '../utils/profileAvatar.js';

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
    if (req.file && !(await isDecodableAvatar(req.file.buffer))) {
      return errorResponse(res, 'Định dạng tệp ảnh không hợp lệ hoặc bị hỏng.', [], 400);
    }
    let uploadResult = null;
    let newAsset = null;
    if (req.file) {
      uploadResult = await uploadImageBuffer(req.file.buffer, { folder: 'nongtro-ai/avatars', overwrite: false });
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

    const resetToken = user.createPasswordResetToken();
    const tokenHash = user.resetPasswordToken;
    await user.save({ validateBeforeSave: false });

    try {
      let frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
      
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
          <p style="color: #334155; font-size: 16px;">Xin chào ${user.fullName || 'bạn'},</p>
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
      return successResponse(res, commonMessage, {}, 200);
    } catch (err) {
      console.error('Reset email send/activation failed', safeResetEmailError(err));
      try {
        await User.updateOne(
          { _id: user._id, resetPasswordToken: tokenHash, resetPasswordState: 'pending' },
          { $unset: { resetPasswordToken: 1, resetPasswordExpire: 1, resetPasswordState: 1 } }
        );
      } catch (cleanupErr) {
        // Cleanup is best effort, not the authorization barrier. Residual pending
        // tokens cannot reset passwords; keep the public response non-enumerating.
        console.error('Reset email cleanup failed', safeResetEmailError(cleanupErr));
      }

      return successResponse(res, commonMessage, {}, 200);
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

export const forgotPasswordPhone = async (req, res, next) => {
  try {
    if (process.env.ENABLE_SMS_OTP !== 'true') {
      return errorResponse(res, 'Chức năng khôi phục bằng SMS hiện chưa được bật. Vui lòng sử dụng email.', [], 503);
    }

    const { phone } = req.body;
    if (!phone) {
      return errorResponse(res, 'Vui lòng cung cấp số điện thoại.', [], 400);
    }

    let normalizedPhone;
    try {
      normalizedPhone = normalizeVietnamPhone(phone);
    } catch (err) {
      return errorResponse(res, 'Số điện thoại không hợp lệ.', [], 400);
    }

    const phoneOriginal = phone.trim();
    let phoneStartWith0 = normalizedPhone;
    if (normalizedPhone.startsWith('+84')) {
      phoneStartWith0 = '0' + normalizedPhone.slice(3);
    }

    const user = await User.findOne({
      $or: [
        { phone: phoneOriginal },
        { phone: normalizedPhone },
        { phone: phoneStartWith0 }
      ],
      isActive: true
    });

    const commonMessage = 'Nếu số điện thoại tồn tại, mã khôi phục sẽ được gửi.';

    if (!user) {
      return successResponse(res, commonMessage, {}, 200);
    }

    if (user.resetOtpLastSentAt && Date.now() - user.resetOtpLastSentAt.getTime() < 60000) {
      return errorResponse(res, 'Vui lòng đợi trước khi gửi lại mã.', [], 429);
    }

    const otp = crypto.randomInt(100000, 1000000).toString();
    const otpHash = crypto.createHash('sha256').update(otp).digest('hex');

    user.resetOtpHash = otpHash;
    user.resetOtpExpire = Date.now() + 5 * 60 * 1000;
    user.resetOtpAttempts = 0;
    user.resetOtpLastSentAt = Date.now();
    await user.save({ validateBeforeSave: false });

    try {
      const message = `Mã khôi phục mật khẩu Nông Trợ AI của bạn là: ${otp}. Mã có hiệu lực trong 5 phút.`;
      await sendSms({ to: normalizedPhone, message });
      
      if (process.env.NODE_ENV !== 'production') {
        console.log('Password reset OTP SMS sent');
      }

      return successResponse(res, commonMessage, {}, 200);
    } catch (err) {
      user.resetOtpHash = undefined;
      user.resetOtpExpire = undefined;
      user.resetOtpAttempts = 0;
      user.resetOtpLastSentAt = undefined;
      await user.save({ validateBeforeSave: false });
      return errorResponse(res, 'Không thể gửi mã khôi phục. Vui lòng thử lại sau.', [], 500);
    }
  } catch (error) {
    next(error);
  }
};

export const resetPasswordPhone = async (req, res, next) => {
  try {
    if (process.env.ENABLE_SMS_OTP !== 'true') {
      return errorResponse(res, 'Chức năng khôi phục bằng SMS hiện chưa được bật. Vui lòng sử dụng email.', [], 503);
    }

    const { phone, otp, password } = req.body;

    if (!phone || !otp || !password) {
      return errorResponse(res, 'Vui lòng cung cấp đủ thông tin.', [], 400);
    }

    if (password.length < 6) {
      return errorResponse(res, 'Mật khẩu phải có ít nhất 6 ký tự.', [], 400);
    }

    let normalizedPhone;
    try {
      normalizedPhone = normalizeVietnamPhone(phone);
    } catch (err) {
      return errorResponse(res, 'Số điện thoại không hợp lệ.', [], 400);
    }

    const phoneOriginal = phone.trim();
    let phoneStartWith0 = normalizedPhone;
    if (normalizedPhone.startsWith('+84')) {
      phoneStartWith0 = '0' + normalizedPhone.slice(3);
    }

    const user = await User.findOne({
      $or: [
        { phone: phoneOriginal },
        { phone: normalizedPhone },
        { phone: phoneStartWith0 }
      ],
      isActive: true
    });

    if (!user || !user.resetOtpHash) {
      return errorResponse(res, 'Mã khôi phục không hợp lệ hoặc đã hết hạn.', [], 400);
    }

    if (user.resetOtpExpire < Date.now()) {
      user.resetOtpHash = undefined;
      user.resetOtpExpire = undefined;
      user.resetOtpAttempts = 0;
      user.resetOtpLastSentAt = undefined;
      await user.save({ validateBeforeSave: false });
      return errorResponse(res, 'Mã khôi phục đã hết hạn.', [], 400);
    }

    if (user.resetOtpAttempts >= 5) {
      user.resetOtpHash = undefined;
      user.resetOtpExpire = undefined;
      user.resetOtpAttempts = 0;
      user.resetOtpLastSentAt = undefined;
      await user.save({ validateBeforeSave: false });
      return errorResponse(res, 'Bạn đã nhập sai quá nhiều lần. Vui lòng gửi lại mã mới.', [], 400);
    }

    const inputOtpHash = crypto.createHash('sha256').update(otp).digest('hex');
    if (inputOtpHash !== user.resetOtpHash) {
      user.resetOtpAttempts += 1;
      await user.save({ validateBeforeSave: false });
      return errorResponse(res, 'Mã khôi phục không đúng.', [], 400);
    }

    user.password = password;
    user.passwordChangedAt = Date.now();
    user.resetOtpHash = undefined;
    user.resetOtpExpire = undefined;
    user.resetOtpAttempts = 0;
    user.resetOtpLastSentAt = undefined;
    await user.save();

    return successResponse(res, 'Đặt lại mật khẩu thành công.', {}, 200);
  } catch (error) {
    next(error);
  }
};
