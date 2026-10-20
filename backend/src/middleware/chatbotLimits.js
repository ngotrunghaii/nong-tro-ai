import rateLimit from 'express-rate-limit';

const positiveInteger = (name, fallback) => {
  const value = process.env[name];
  if (value === undefined) return fallback;
  if (!/^[1-9][0-9]*$/.test(value) || !Number.isSafeInteger(Number(value)) || Number(value) > 2147483647) {
    throw new Error('Invalid chatbot limit configuration: ' + name);
  }
  return Number(value);
};

// Independent chat budget, not the diagnosis quota. Memory store is per process.
export const chatLimits = Object.freeze({
  windowMs: positiveInteger('CHAT_RATE_WINDOW_MS', 60000),
  requests: positiveInteger('CHAT_RATE_MAX_REQUESTS', 20),
  perAccount: positiveInteger('CHAT_MAX_CONCURRENT_PER_USER', 1),
  total: positiveInteger('CHAT_MAX_CONCURRENT_TOTAL', 8),
});
export const chatRateLimit = rateLimit({
  windowMs: chatLimits.windowMs,
  limit: chatLimits.requests,
  keyGenerator: req => String(req.user._id),
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler: (_req, res) => res.status(429).json({
    success: false, code: 'CHAT_RATE_LIMIT',
    message: 'Bạn đã đạt giới hạn gửi chat. Vui lòng thử lại sau.',
  }),
});

const active = new Map();
let total = 0;
// Release only when the underlying SDK operation actually settles, not on HTTP close.
export const claimChatWork = userId => {
  const key = String(userId);
  const count = active.get(key) || 0;
  if (count >= chatLimits.perAccount || total >= chatLimits.total) return null;
  active.set(key, count + 1); total++;
  let released = false;
  return () => {
    if (released) return;
    released = true; total--;
    const remaining = active.get(key) - 1;
    if (remaining) active.set(key, remaining); else active.delete(key);
  };
};
