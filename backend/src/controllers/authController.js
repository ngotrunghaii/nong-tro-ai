import User from '../models/User.js';
import generateToken from '../utils/generateToken.js';
import { successResponse, errorResponse } from '../utils/apiResponse.js';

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
      const token = generateToken(user._id);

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

    // Check if account is active (placeholder for future use)
    // if (user.isActive === false) {
    //   return errorResponse(res, 'Tài khoản của bạn đã bị khóa.', [], 403);
    // }

    // Compare password
    const isMatch = await user.matchPassword(password);

    if (!isMatch) {
      return errorResponse(res, 'Email hoặc mật khẩu không đúng.', [], 401);
    }

    // Generate token
    const token = generateToken(user._id);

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
