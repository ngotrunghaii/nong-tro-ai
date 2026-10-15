'use strict';
const s = require('../independent-codex/session.cjs');
module.exports = async () => {
  let passwordCalls = 0;
  const compare = s.User.prototype.matchPassword;
  s.User.prototype.matchPassword = function (...args) { passwordCalls++; return compare.apply(this, args); };
  try {
    for (const [id, body, raw] of [
      ['EMAIL-OPERATOR', { email: { $ne: null }, password: s.password }],
      ['OPERATOR-WRONG-PASSWORD', { email: { $ne: null }, password: 'wrong' }],
      ['EMAIL-OBJECT', { email: { value: 'farmer@codex-qa.invalid' }, password: s.password }],
      ['EMAIL-ARRAY', { email: ['farmer@codex-qa.invalid'], password: s.password }],
      ['PASSWORD-OBJECT', { email: 'farmer@codex-qa.invalid', password: { value: s.password } }],
      ['PASSWORD-ARRAY', { email: 'farmer@codex-qa.invalid', password: [s.password] }],
      ['BODY-NULL', null], ['BODY-ARRAY', []], ['BODY-STRING', 'bad'],
      ['JSON-MALFORMED', '{"email":', true],
      ['INVALID-EMAIL', { email: 'invalid-email', password: s.password }],
    ]) await s.caseRun('APP01-' + id, 'original production backend', 'POST invalid login; count DB and password calls', '400, no token/query/password comparison/internal details', async () => {
      s.freshWindow();
      const beforeQuery = s.queryCount, beforeCompare = passwordCalls;
      const response = await s.request('POST', '/api/auth/login', body, undefined, raw);
      const actual = { status: response.status, body: response.data, queryDelta: s.queryCount - beforeQuery, passwordDelta: passwordCalls - beforeCompare };
      s.observe(actual);
      s.assert.equal(response.status, 400);
      s.assert.equal(response.data.data?.token, undefined);
      s.assert.equal(actual.queryDelta, 0); s.assert.equal(actual.passwordDelta, 0);
      s.assert.ok(!/Cast|Mongoose|bcrypt|Unexpected|stack|Illegal arguments/.test(response.data.message));
      return actual;
    });
    await s.caseRun('APP01-PASSWORD-UNCHANGED', 'QA password with leading/trailing spaces and case', 'Create via actual User hook; login with exact/modified password', 'Exact password accepted, transformed versions rejected; short legacy password permitted', async () => {
      const password = ' QaPass! ';
      const user = await s.User.create({ fullName: 'QA spaces', email: 'spaces@codex-qa.invalid', password });
      const statuses = [];
      for (const value of [password, password.trim(), password.toLowerCase()]) {
        s.freshWindow();
        statuses.push((await s.request('POST', '/api/auth/login', { email: user.email, password: value })).status);
      }
      // Existing short hashes are valid login credentials; do not impose registration policy.
      await s.User.updateOne({ _id: user._id }, { $set: { password: await s.bcrypt.hash('a', 10) } });
      s.freshWindow();
      const legacy = await s.request('POST', '/api/auth/login', { email: user.email, password: 'a' });
      s.assert.deepEqual(statuses, [200, 401, 401]); s.assert.equal(legacy.status, 200);
      return { statuses, legacyShortPasswordStatus: legacy.status };
    });
    await s.caseRun('APP01-UNEXPECTED-ERROR', 'explicit QA DB fault injection', 'Original login receives DB failure', '500 generic public message, no stack/details', async () => {
      s.freshWindow(); const find = s.User.findOne;
      try {
        s.User.findOne = async () => { throw new Error('QA internal DB failure with model details'); };
        const r = await s.request('POST', '/api/auth/login', { email: 'farmer@codex-qa.invalid', password: s.password });
        s.observe({ status: r.status, body: r.data });
        s.assert.equal(r.status, 500); s.assert.equal(r.data.errors, null);
        s.assert.ok(!r.data.message.includes('DB failure')); return s.current.actual;
      } finally { s.User.findOne = find; }
    });
    // APP-04 expected changed by the user's explicit unified login policy.
    // Historical observation remains in immutable pre-change runtime evidence.
    await s.caseRun('APP04-POLICY-UNIFIED', 'locked QA account, incorrect password', 'Login locked and nonexistent account', 'Requested policy: identical401 and generic public response', async () => {
      s.freshWindow(); const locked = await s.request('POST', '/api/auth/login', { email: 'locked@codex-qa.invalid', password: 'wrong' });
      const missing = await s.request('POST', '/api/auth/login', { email: 'missing@codex-qa.invalid', password: 'wrong' });
      s.assert.equal(locked.status, 401); s.assert.equal(missing.status, 401);
      s.assert.deepEqual(locked.data, missing.data);
      s.assert.deepEqual(locked.data, { success: false, message: 'Không thể đăng nhập. Vui lòng kiểm tra thông tin hoặc liên hệ hỗ trợ.', errors: [] });
      return { lockedStatus: locked.status, missingStatus: missing.status, identicalPublicBody: true, policyRequestedByUser: true };
    });
  } finally { s.User.prototype.matchPassword = compare; }
};
