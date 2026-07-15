import User from '../models/User.js';
import generateToken from '../utils/generateToken.js';
import { successResponse, errorResponse } from '../utils/apiResponse.js';
import crypto from 'crypto';
import sendEmail from '../services/emailService.js';

export const registerUser = async (req, res, next) => {
  try {
    const { fullName, email, phone, password } = req.body;

    // Basic validation
    if (!fullName || !email || !password) {
      return errorResponse(res, 'Vui lòng điền đầy đủ các thông tin bắt buộc.', [
        { field: 'all', message: 'fullName, email, and password are required.' }
      ], 400);
    }

    if (password.length < 6) {
      return errorResponse(res, 'Mật khẩu phải có ít nhất 6 ký tự.', [
        { field: 'password', message: 'Password too short' }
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
      const token = generateToken(user._id, user.role);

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
    next(error);
  }
};

export const loginUser = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // Validate request
    if (!email || !password) {
      return errorResponse(res, 'Vui lòng nhập email và mật khẩu.', [
        { field: 'all', message: 'Email and password are required' }
      ], 400);
    }

    // Find user by email
    const user = await User.findOne({ email });

    if (!user) {
      return errorResponse(res, 'Email hoặc mật khẩu không đúng.', [], 401);
    }

    // Check if account is active
    if (user.isActive === false) {
      return errorResponse(res, 'Tài khoản của bạn đã bị khóa.', [], 403);
    }

    // Compare password
    const isMatch = await user.matchPassword(password);

    if (!isMatch) {
      return errorResponse(res, 'Email hoặc mật khẩu không đúng.', [], 401);
    }

    // Generate token
    const token = generateToken(user._id, user.role);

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

import { uploadImageBuffer, deleteImageByPublicId } from '../services/cloudinaryService.js';

export const updateUserProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return errorResponse(res, 'Không tìm thấy người dùng.', [], 404);
    }

    const { fullName, phone } = req.body;
    
    if (fullName) user.fullName = fullName.trim();
    if (phone !== undefined) user.phone = phone.trim();
    
    if (req.file) {
      const uploadResult = await uploadImageBuffer(req.file.buffer, { folder: 'nongtro-ai/avatars' });
      // Delete old avatar if it exists and is from cloudinary
      if (user.avatar && user.avatar.includes('cloudinary')) {
        const publicId = user.avatar.split('/').pop().split('.')[0];
        if (publicId) {
          await deleteImageByPublicId(`nongtro-ai/avatars/${publicId}`);
        }
      }
      user.avatar = uploadResult.secureUrl;
    }

    const updatedUser = await user.save();
    return successResponse(res, 'Cập nhật hồ sơ thành công.', { user: updatedUser }, 200);
  } catch (error) {
    next(error);
  }
};

export const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword, confirmPassword } = req.body;

    if (!currentPassword || !newPassword || !confirmPassword) {
      return errorResponse(res, 'Vui lòng điền đầy đủ thông tin mật khẩu.', [], 400);
    }

    if (newPassword !== confirmPassword) {
      return errorResponse(res, 'Mật khẩu mới và mật khẩu xác nhận không khớp.', [], 400);
    }

    if (newPassword.length < 8) {
      return errorResponse(res, 'Mật khẩu mới phải có ít nhất 8 ký tự.', [], 400);
    }

    const user = await User.findById(req.user._id);
    if (!user) {
      return errorResponse(res, 'Không tìm thấy người dùng.', [], 404);
    }

    const isMatch = await user.matchPassword(currentPassword);
    if (!isMatch) {
      return errorResponse(res, 'Mật khẩu hiện tại không đúng.', [], 401);
    }

    const isSamePassword = await user.matchPassword(newPassword);
    if (isSamePassword) {
      return errorResponse(res, 'Mật khẩu mới không được trùng với mật khẩu cũ.', [], 400);
    }

    user.password = newPassword;
    user.passwordChangedAt = Date.now();
    await user.save();

    return successResponse(res, 'Đổi mật khẩu thành công. Vui lòng đăng nhập lại.', {}, 200);
  } catch (error) {
    next(error);
  }
};

export const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email) {
      return errorResponse(res, 'Vui lòng cung cấp email.', [], 400);
    }

    const user = await User.findOne({ email, isActive: true });
    
    // Always return the same message to prevent email enumeration
    const commonMessage = 'Nếu email tồn tại trong hệ thống, chúng tôi đã gửi hướng dẫn đặt lại mật khẩu.';

    if (!user) {
      return successResponse(res, commonMessage, {}, 200);
    }

    const resetToken = user.createPasswordResetToken();
    await user.save({ validateBeforeSave: false });

    // In dev mode, log token so user can test without SMTP
    if (process.env.NODE_ENV !== 'production') {
      console.log(`[DEV] Reset Token for ${email}: ${resetToken}`);
    }

    // Attempt to send email, but don't fail the request if it fails
    // Instead we could log the error. But the user should still get the common message.
    try {
      // Typically URL format depends on frontend.
      const resetUrl = `${req.protocol}://${req.get('host')}/reset-password/${resetToken}`; 
      
      let frontendUrl = process.env.FRONTEND_URL;
      
      if (!frontendUrl) {
        if (process.env.NODE_ENV === 'production') {
          console.error('Lỗi: Thiếu biến môi trường FRONTEND_URL trên production.');
          return errorResponse(res, 'Cấu hình máy chủ bị lỗi. Vui lòng liên hệ quản trị viên.', [], 500);
        }
        // Fallback for development only
        frontendUrl = 'http://localhost:5173';
      }
      
      const actualResetUrl = `${frontendUrl}/reset-password/${resetToken}`;

      const message = `Bạn nhận được email này vì bạn (hoặc ai đó) đã yêu cầu đặt lại mật khẩu cho tài khoản của bạn tại Nông Trợ AI.\n\n` +
                      `Vui lòng nhấp vào liên kết sau hoặc dán vào trình duyệt để hoàn tất quá trình:\n\n` +
                      `${actualResetUrl}\n\n` +
                      `Lưu ý: Liên kết này chỉ có hiệu lực trong 15 phút.\n` +
                      `Nếu bạn không yêu cầu, vui lòng bỏ qua email này và mật khẩu của bạn sẽ không bị thay đổi.\n`;

      await sendEmail({
        email: user.email,
        subject: 'Nông Trợ AI - Đặt lại mật khẩu',
        message
      });
      return successResponse(res, commonMessage, {}, 200);
    } catch (err) {
      console.error('Lỗi khi gửi email đặt lại mật khẩu:', err);
      user.resetPasswordToken = undefined;
      user.resetPasswordExpire = undefined;
      await user.save({ validateBeforeSave: false });
      // Even if email fails, respond with common message or error.
      // But typically, if email is properly configured, it sends.
      // For now, return generic message or explicit error.
      return errorResponse(res, 'Không thể gửi email. Vui lòng thử lại sau.', [], 500);
    }
  } catch (error) {
    next(error);
  }
};

export const resetPassword = async (req, res, next) => {
  try {
    const { token } = req.params;
    const { newPassword, confirmPassword } = req.body;

    if (!newPassword || !confirmPassword) {
      return errorResponse(res, 'Vui lòng nhập mật khẩu mới và xác nhận mật khẩu.', [], 400);
    }

    if (newPassword !== confirmPassword) {
      return errorResponse(res, 'Mật khẩu mới và mật khẩu xác nhận không khớp.', [], 400);
    }

    if (newPassword.length < 8) {
      return errorResponse(res, 'Mật khẩu mới phải có ít nhất 8 ký tự.', [], 400);
    }

    // Hash the token from URL to compare with DB
    const resetPasswordToken = crypto.createHash('sha256').update(token).digest('hex');

    const user = await User.findOne({
      resetPasswordToken,
      resetPasswordExpire: { $gt: Date.now() },
    });

    if (!user) {
      return errorResponse(res, 'Token không hợp lệ hoặc đã hết hạn.', [], 400);
    }

    // Set new password
    user.password = newPassword;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;
    user.passwordChangedAt = Date.now();
    
    await user.save();

    return successResponse(res, 'Đặt lại mật khẩu thành công. Bạn có thể đăng nhập bằng mật khẩu mới.', {}, 200);
  } catch (error) {
    next(error);
  }
};
