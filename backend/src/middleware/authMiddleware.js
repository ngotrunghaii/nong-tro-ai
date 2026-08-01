import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { errorResponse } from '../utils/apiResponse.js';
import { env } from '../config/env.js';

export const protect = async (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    try {
      token = req.headers.authorization.split(' ')[1];
      const decoded = jwt.verify(token, env.jwtSecret);

      req.user = await User.findById(decoded.id).select('-password');

      if (!req.user) {
        return errorResponse(res, 'Không tìm thấy người dùng.', [], 401);
      }

      if (req.user.isActive === false) {
        return errorResponse(res, 'Tài khoản của bạn đã bị khóa. Vui lòng liên hệ quản trị viên.', [], 403);
      }

      // Check if user changed password after the token was issued
      if (req.user.passwordChangedAt) {
        const changedTimestamp = parseInt(req.user.passwordChangedAt.getTime() / 1000, 10);
        if (decoded.iat < changedTimestamp) {
          return errorResponse(res, 'Mật khẩu đã được thay đổi. Vui lòng đăng nhập lại.', [], 401);
        }
      }

      next();
    } catch (error) {
      return errorResponse(res, 'Không có quyền truy cập, token không hợp lệ.', [], 401);
    }
  }

  if (!token) {
    return errorResponse(res, 'Không có quyền truy cập, không có token.', [], 401);
  }
};

export const authorizeAdmin = (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    next();
  } else {
    return errorResponse(res, 'Không có quyền truy cập, yêu cầu quyền quản trị.', [], 403);
  }
};
