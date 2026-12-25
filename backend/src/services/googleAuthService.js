import { OAuth2Client } from 'google-auth-library';
import { AUTH_ERROR_CODES } from '../utils/authErrorCodes.js';

// Only Google's public signing keys are fetched; no client secret is involved.
const client = new OAuth2Client({ transporterOptions: { timeout: 5000 } });

export class GoogleAuthError extends Error {
  constructor(message, status, code) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

const invalidToken = () => new GoogleAuthError(
  'Phiên đăng nhập Google không hợp lệ hoặc đã hết hạn. Vui lòng chọn lại tài khoản Google.',
  401, AUTH_ERROR_CODES.GOOGLE_TOKEN_INVALID);

/** Verify a Google ID token and return only the claims this app trusts. */
export const verifyGoogleCredential = async (credential) => {
  // Without an audience the library would accept tokens issued to any other app.
  const audience = process.env.GOOGLE_CLIENT_ID?.trim();
  if (!audience) {
    throw new GoogleAuthError('Đăng nhập Google chưa được bật. Vui lòng dùng email và mật khẩu.',
      503, AUTH_ERROR_CODES.GOOGLE_UNAVAILABLE);
  }
  if (typeof credential !== 'string' || credential.length > 4096 ||
      !/^[\w-]+\.[\w-]+\.[\w-]+$/.test(credential)) {
    throw invalidToken();
  }

  try {
    await client.getFederatedSignonCertsAsync(); // cached by the library
  } catch {
    throw new GoogleAuthError('Chưa thể kết nối tới Google để xác minh. Vui lòng thử lại sau.',
      503, AUTH_ERROR_CODES.GOOGLE_UNAVAILABLE);
  }

  let claims;
  try {
    // Checks signature, audience, issuer and expiry.
    claims = (await client.verifyIdToken({ idToken: credential, audience })).getPayload();
  } catch {
    // Library errors can contain the token itself: never log or return them.
    throw invalidToken();
  }

  const { sub, email, email_verified: emailVerified, name } = claims || {};
  if (typeof sub !== 'string' || !sub || sub.length > 255 ||
      typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw invalidToken();
  }
  if (emailVerified !== true) {
    throw new GoogleAuthError('Email của tài khoản Google này chưa được xác minh. Vui lòng xác minh email với Google rồi thử lại.',
      403, AUTH_ERROR_CODES.GOOGLE_EMAIL_UNVERIFIED);
  }

  const normalizedEmail = email.trim().toLowerCase();
  const displayName = typeof name === 'string' ? name.trim().slice(0, 100) : '';
  return { googleId: sub, email: normalizedEmail, fullName: displayName || normalizedEmail.split('@')[0] };
};
