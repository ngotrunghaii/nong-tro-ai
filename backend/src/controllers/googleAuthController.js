import User from '../models/User.js';
import generateToken from '../utils/generateToken.js';
import { AUTH_ERROR_CODES } from '../utils/authErrorCodes.js';
import { successResponse, errorResponse } from '../utils/apiResponse.js';
import { GoogleAuthError, verifyGoogleCredential } from '../services/googleAuthService.js';

const requestBody = (req) =>
  (req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {});

const startSession = (res, user, message, status = 200) => {
  if (user.isActive === false) {
    return errorResponse(res, 'Tài khoản của bạn đã bị khóa. Vui lòng liên hệ quản trị viên.', [], 403, AUTH_ERROR_CODES.ACCOUNT_LOCKED);
  }
  // Role always comes from the stored account, never from the request or from Google.
  const token = generateToken(user._id, user.role, user.authVersion ?? 0);
  return successResponse(res, message, { user, token }, status);
};

const emailInUse = (res, user) => {
  if (user.googleId) {
    return errorResponse(res, 'Email này đã liên kết với một tài khoản Google khác. Vui lòng liên hệ hỗ trợ.', [], 409, AUTH_ERROR_CODES.GOOGLE_ACCOUNT_CONFLICT);
  }
  return errorResponse(res, `Email ${user.email} đã có tài khoản Nông Trợ AI. Nhập mật khẩu hiện tại của tài khoản đó để liên kết với Google.`, [], 409, AUTH_ERROR_CODES.GOOGLE_LINK_REQUIRED);
};

// The account found by email may be this Google user's own, created by a simultaneous request.
const sameEmail = (res, user, googleId) => (user.googleId === googleId
  ? startSession(res, user, 'Đăng nhập thành công.')
  : emailInUse(res, user));

const handleError = (error, res, next) => (error instanceof GoogleAuthError
  ? errorResponse(res, error.message, [], error.status, error.code)
  : next(error));

export const googleLogin = async (req, res, next) => {
  try {
    const { googleId, email, fullName } = await verifyGoogleCredential(requestBody(req).credential);

    const linked = await User.findOne({ googleId });
    if (linked) return startSession(res, linked, 'Đăng nhập thành công.');

    const existing = await User.findOne({ email });
    if (existing) return sameEmail(res, existing, googleId);

    try {
      const user = await User.create({ googleId, email, fullName });
      return startSession(res, user, 'Tạo tài khoản bằng Google thành công.', 201);
    } catch (error) {
      if (error.code !== 11000) throw error;
      // A simultaneous request won one of the unique indexes: use the account it created.
      const winner = await User.findOne({ googleId });
      if (winner) return startSession(res, winner, 'Đăng nhập thành công.');
      const owner = await User.findOne({ email });
      if (owner) return sameEmail(res, owner, googleId);
      throw error;
    }
  } catch (error) {
    return handleError(error, res, next);
  }
};

// Never link by email alone: the owner must also prove the existing account's password.
export const linkGoogleAccount = async (req, res, next) => {
  try {
    const { credential, password } = requestBody(req);
    if (typeof password !== 'string' || !password) {
      return errorResponse(res, 'Vui lòng nhập mật khẩu hiện tại.', [], 400);
    }
    const { googleId, email } = await verifyGoogleCredential(credential);

    const user = await User.findOne({ email });
    if (!user || !(await user.matchPassword(password))) {
      return errorResponse(res, 'Mật khẩu hiện tại không đúng.', [], 401, AUTH_ERROR_CODES.CURRENT_PASSWORD_INVALID);
    }
    if (user.isActive === false) return startSession(res, user);
    if (user.googleId) {
      return sameEmail(res, user, googleId);
    }

    let result;
    try {
      // The filter rechecks everything just verified, so a concurrent lock, reset or link wins.
      result = await User.findOneAndUpdate(
        { _id: user._id, email, password: user.password, isActive: { $ne: false }, googleId: { $exists: false } },
        { $set: { googleId } },
        { returnDocument: 'after' }
      );
    } catch (error) {
      if (error.code !== 11000) throw error;
    }
    if (!result) {
      return errorResponse(res, 'Không thể liên kết tài khoản Google này. Vui lòng thử đăng nhập lại.', [], 409, AUTH_ERROR_CODES.GOOGLE_ACCOUNT_CONFLICT);
    }
    return startSession(res, result, 'Liên kết Google thành công.');
  } catch (error) {
    return handleError(error, res, next);
  }
};
