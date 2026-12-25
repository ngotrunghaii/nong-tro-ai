import crypto from 'crypto';
import rateLimit, { ipKeyGenerator } from 'express-rate-limit';

// Counters live in the memory of this process: a restart clears them, and each PM2 process has its own.
const MINUTE = 60 * 1000;

export const AUTH_LIMITS = Object.freeze({
  login: Object.freeze({
    windowMs: 15 * MINUTE,
    requestsPerIp: 100, // every request, also successful ones: bounds the cost of password checks
    failuresPerIp: 30, // many accounts tried from one address; a household or office shares one public IP
    failuresPerIpAndAccount: 10,
    failuresPerAccount: 50, // one account tried from many addresses
  }),
  register: Object.freeze({
    windowMs: 60 * MINUTE,
    requestsPerIp: 60, // also invalid input and addresses already in use
    accountsPerIp: 20, // enough for a training class on one Wi-Fi network
  }),
});

const ipKey = (req) => ipKeyGenerator(req.ip); // groups IPv6 by /56 and treats ::ffff:1.2.3.4 as IPv4

const limiter = (text, windowMs, limit, options) => rateLimit({
  windowMs,
  limit,
  keyGenerator: ipKey,
  // No remaining-attempts headers: they would tell strangers about sign-in activity on an account.
  standardHeaders: false,
  legacyHeaders: false,
  handler: (req, res) => {
    const seconds = Math.max(1, Math.ceil((req.rateLimit.resetTime.getTime() - Date.now()) / 1000));
    res.set('Retry-After', String(seconds)).status(429).json({
      success: false,
      message: `${text}, vui lòng thử lại sau ${Math.ceil(seconds / 60)} phút.`,
    });
  },
  ...options,
});

// Every request takes a place before the controller runs, so parallel requests cannot pass the limit together. The
// place is given back only once a response without the counted status was sent; disconnecting early does not return it.
const countOnly = (status) => ({
  skipSuccessfulRequests: true,
  requestWasSuccessful: (_req, res) => res.statusCode !== status,
});

/* ── Sign-in, also shared by linking Google with the account's password ── */
const normalizeEmail = (email) => (typeof email === 'string' ? email.trim().toLowerCase() : ''); // as stored by User

// Unverified on purpose: a changed token fails its signature check before the password is compared.
const credentialEmail = (credential) => {
  try {
    return JSON.parse(Buffer.from(credential.split('.')[1], 'base64url').toString('utf8')).email;
  } catch {
    return '';
  }
};

const identifyAccount = (readEmail) => (req, _res, next) => {
  const email = normalizeEmail(readEmail(req.body ?? {}));
  // Hashed so that long input cannot fill the memory. Unknown accounts are counted exactly like existing ones.
  req.loginAccount = email && crypto.createHash('sha256').update(email).digest('hex');
  next();
};
const pairKey = (req) => `${ipKey(req)} ${req.loginAccount}`;

// Addresses where an account recently signed in. They skip the limit across all addresses, so an attacker elsewhere
// cannot keep the owner out. Their own failures stay limited.
const KNOWN_MS = 30 * 24 * 60 * MINUTE;
const KNOWN_MAX = 10_000;
const knownAddresses = new Map();
const isKnown = (key) => knownAddresses.get(key) > Date.now();
const rememberAddress = (req, res, next) => {
  const key = pairKey(req);
  res.once('finish', () => {
    if (res.statusCode !== 200 || !req.loginAccount) return;
    knownAddresses.delete(key); // move to the end: entries stay ordered by expiry
    knownAddresses.set(key, Date.now() + KNOWN_MS);
    for (const oldest of knownAddresses.keys()) {
      if (isKnown(oldest) && knownAddresses.size <= KNOWN_MAX) break;
      knownAddresses.delete(oldest);
    }
  });
  next();
};

const { login, register } = AUTH_LIMITS;
const loginLimiter = (limit, options) => limiter('Bạn đã thử đăng nhập quá nhiều lần', login.windowMs, limit, options);
const passwordLimits = [
  loginLimiter(login.requestsPerIp),
  loginLimiter(login.failuresPerIp, countOnly(401)),
  loginLimiter(login.failuresPerIpAndAccount, { ...countOnly(401), keyGenerator: pairKey, skip: (req) => !req.loginAccount }),
  loginLimiter(login.failuresPerAccount, {
    ...countOnly(401),
    keyGenerator: (req) => req.loginAccount,
    skip: (req) => !req.loginAccount || isKnown(pairKey(req)),
  }),
  rememberAddress,
];

export const loginLimits = [identifyAccount((body) => body.email), ...passwordLimits];
export const googleLinkLimits = [identifyAccount((body) => credentialEmail(body.credential)), ...passwordLimits];

/* ── Registration ── */
const registerLimiter = (limit, options) => limiter('Mạng này đã gửi quá nhiều yêu cầu đăng ký', register.windowMs, limit, options);
export const registerLimits = [
  registerLimiter(register.requestsPerIp),
  registerLimiter(register.accountsPerIp, countOnly(201)),
];
