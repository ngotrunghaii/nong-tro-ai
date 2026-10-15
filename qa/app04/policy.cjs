'use strict';
const s = require('../independent-codex/session.cjs');
const publicFailure = {
  success: false,
  message: 'Không thể đăng nhập. Vui lòng kiểm tra thông tin hoặc liên hệ hỗ trợ.',
  errors: [],
};
module.exports = async (before = false) => {
  const responses = [];
  for (const [suffix, email, password] of [
    ['NONEXISTENT', 'missing@codex-qa.invalid', s.password],
    ['ACTIVE-WRONG-PASSWORD', 'farmer@codex-qa.invalid', 'wrong'],
    ['LOCKED-WRONG-PASSWORD', 'locked@codex-qa.invalid', 'wrong'],
    ['LOCKED-CORRECT-PASSWORD', 'locked@codex-qa.invalid', s.password],
  ]) await s.caseRun((before ? 'APP04-BEFORE-' : 'APP04-') + suffix,
    'synthetic QA account; real router/model/bcrypt/JWT',
    'POST login and inspect entire public JSON',
    before ? 'Record pre-change401/403 distinction; no token' : 'User-requested policy: identical401 and exact public body; no code/data/token',
    async () => {
      s.freshWindow();
      const r = await s.request('POST', '/api/auth/login', { email, password });
      const actual = { status: r.status, body: r.data, tokenIssued: !!(r.data.token || r.data.data?.token) };
      s.observe(actual); responses.push(actual);
      s.assert.equal(actual.tokenIssued, false);
      if (before) {
        s.assert.equal(r.status, suffix.startsWith('LOCKED') ? 403 : 401);
      } else {
        s.assert.equal(r.status, 401);
        s.assert.deepEqual(r.data, publicFailure);
        s.assert.equal(r.data.code, undefined);
        s.assert.equal(r.data.data, undefined);
      }
      return actual;
    });
  await s.caseRun(before ? 'APP04-BEFORE-DISTINCTION' : 'APP04-PUBLIC-RESPONSES-IDENTICAL',
    'four separately executed login conditions', 'Compare status and entire JSON response across four cases',
    before ? 'Historical policy distinguishes locked login; observation only' : 'New policy explicitly required by user; four public responses identical',
    async () => {
      const identical = responses.every(r => r.status === responses[0].status && JSON.stringify(r.body) === JSON.stringify(responses[0].body));
      s.assert.equal(identical, !before);
      return { identical, cases: responses.length, policy: before ? 'before requested APP04 change' : 'user-requested unified401', timingMeasured: false };
    });
};
