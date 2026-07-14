import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { errorResponse } from '../utils/apiResponse.js';

export const protect = async (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    try {
      token = req.headers.authorization.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback_secret_for_dev');

      req.user = await User.findById(decoded.id).select('-password');

      if (!req.user) {
        return errorResponse(res, 'Không tìm thấy người dùng.', [], 401);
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
