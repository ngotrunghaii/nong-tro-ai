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
