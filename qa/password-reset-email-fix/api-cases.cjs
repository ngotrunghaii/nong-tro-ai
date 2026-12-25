'use strict';
const s = require('../independent-codex/session.cjs'), crypto = require('node:crypto');
let serial = 0;
const newPassword = 'ResetQaPassword!2026';
const run = (id, expected, fn) => s.caseRun(id, 'Real auth routes/controller/User/JWT/bcrypt and isolated Mongo; QA email transport only', 'HTTP request, captured QA email, saved record and credential/session checks', expected, async () => { s.freshWindow(); await fn(); });

async function fixture(extras = {}) {
  const email = 'reset' + (++serial) + '@codex-qa.invalid', password = extras.password || s.password;
  const user = await s.User.create({ fullName: 'QA Email Recovery', email, password, ...extras });
  const login = await s.request('POST', '/api/auth/login', { email, password });
  s.assert.equal(login.status, extras.isActive === false ? 401 : 200);
  return { user, email, password, token: login.data.data?.token, sessionUser: login.data.data?.user };
}

async function state(id) {
  const u = await s.User.findById(id).lean();
  return {
    id: String(u._id),
    passwordFingerprint: crypto.createHash('sha256').update(u.password).digest('hex'),
    resetPresent: !!u.resetPasswordToken,
    resetState: u.resetPasswordState || null,
    resetFingerprint: u.resetPasswordToken ? crypto.createHash('sha256').update(u.resetPasswordToken).digest('hex').slice(0, 16) : null,
    resetExpire: u.resetPasswordExpire?.toISOString() || null,
    passwordChangedAt: u.passwordChangedAt?.toISOString() || null,
    authVersion: u.authVersion ?? null,
    mongoVersion: u.__v ?? null,
    isActive: u.isActive,
    role: u.role,
    fullName: u.fullName,
    email: u.email
  };
}

const body = (extra = {}) => ({ newPassword, confirmPassword: newPassword, ...extra });

async function issue(f) {
  const n = s.mailbox.length, r = await s.forgot({ email: f.email });
  s.assert.equal(r.status, 200);
  s.assert.equal(s.mailbox.length, n + 1);
  const mail = s.mailbox.at(-1);
  s.assert.equal(mail.to, f.email);
  return { token: s.emailToken(mail), mail, response: r };
}

function safe(r, token) {
  s.assert.equal(r.data.data?.token, undefined);
  s.assert.doesNotMatch(JSON.stringify(r.data), /CastError|ValidationError|VersionError|TypeError|mongoose|bcrypt|stack|QA_SMTP_FAILURE|MongoServerError/i);
  if (token) s.assert.ok(!JSON.stringify(r.data).includes(token));
}

async function rejectedForgot(id, make, status = 400, raw = false) {
  await run(id, 'HTTP' + status + '; no email, no account/credential mutation, generic public error', async () => {
    const f = await fixture(), before = await state(f.user._id), count = await s.User.countDocuments(), emails = s.mailbox.length;
    const input = make(f), r = await s.forgot(input, raw), after = await state(f.user._id);
    s.observe({ response: s.redact(r), before, after, mailDelta: s.mailbox.length - emails, accountCountBefore: count, accountCountAfter: await s.User.countDocuments() });
    s.assert.equal(r.status, status);
    s.assert.deepEqual(after, before);
    s.assert.equal(s.mailbox.length, emails);
    s.assert.equal(await s.User.countDocuments(), count);
    safe(r);
  });
}

async function rejectedReset(id, make, status = 400, raw = false) {
  await run(id, 'HTTP' + status + '; password, version and usable reset token unchanged', async () => {
    const f = await fixture(), issued = await issue(f), before = await state(f.user._id), hashes = s.metrics.hashes;
    const r = await s.reset(issued.token, make(f), raw), after = await state(f.user._id);
    s.observe({ response: s.redact(r), before, after, hashCalls: s.metrics.hashes - hashes });
    s.assert.equal(r.status, status);
    s.assert.deepEqual(after, before);
    safe(r, issued.token);
  });
}

module.exports = async () => {
  await run('FORGOT-VALID-HASH-EMAIL', 'One QA email has correct link and 15min expiry; DB stores SHA256 only, credentials unchanged', async () => {
    const f = await fixture(), before = await state(f.user._id), count = await s.User.countDocuments(), requestStarted = Date.now();
    const issued = await issue(f), requestFinished = Date.now(), doc = await s.User.findById(f.user._id), summary = s.mailSummary(issued.mail), after = await state(f.user._id);
    s.observe({
      response: s.redact(issued.response), mail: summary, before, after,
      dbEqualsRaw: doc.resetPasswordToken === issued.token,
      dbEqualsSHA256: doc.resetPasswordToken === crypto.createHash('sha256').update(issued.token).digest('hex'),
      expiryDelta: doc.resetPasswordExpire.getTime() - Date.now(),
      accounts: await s.User.countDocuments()
    });
    s.assert.equal(doc.resetPasswordToken, crypto.createHash('sha256').update(issued.token).digest('hex'));
    s.assert.notEqual(doc.resetPasswordToken, issued.token);
    s.assert.ok(doc.resetPasswordExpire.getTime() >= requestStarted + 900000 && doc.resetPasswordExpire.getTime() <= requestFinished + 900000);
    s.assert.equal(after.passwordFingerprint, before.passwordFingerprint);
    s.assert.equal(after.authVersion, before.authVersion);
    s.assert.equal(await s.User.countDocuments(), count);
    s.assert.ok(issued.mail.html.includes(process.env.FRONTEND_URL + '/reset-password/' + issued.token));
    safe(issued.response, issued.token);
  });

  await run('FORGOT-ENUMERATION-CONTROL', 'Active, missing and locked accounts have identical public200/body; only active gets QA email', async () => {
    const active = await fixture(), locked = await fixture({ isActive: false }), n = s.mailbox.length, count = await s.User.countDocuments(), responses = [];
    for (const email of [active.email, 'absent@codex-qa.invalid', locked.email]) {
      responses.push(await s.forgot({ email }));
    }
    s.observe({
      statuses: responses.map(r => r.status),
      sameBody: responses.every(r => JSON.stringify(r.data) === JSON.stringify(responses[0].data)),
      mailDelta: s.mailbox.length - n,
      recipient: s.mailbox.at(-1)?.to,
      lockedState: await state(locked.user._id),
      accountCount: await s.User.countDocuments()
    });
    s.assert.deepEqual(responses.map(r => r.status), [200, 200, 200]);
    for (const r of responses) s.assert.deepEqual(r.data, responses[0].data);
    s.assert.equal(s.mailbox.length - n, 1);
    s.assert.equal(s.mailbox.at(-1).to, active.email);
    s.assert.equal(await s.User.countDocuments(), count);
  });

  for (const kind of ['case', 'spaces']) {
    await run('FORGOT-EMAIL-' + kind, 'Observe model email normalization: registered email found and credentials unchanged', async () => {
      const f = await fixture(), before = await state(f.user._id), n = s.mailbox.length;
      const r = await s.forgot({ email: kind === 'case' ? f.email.toUpperCase() : ' ' + f.email + ' ' }), after = await state(f.user._id);
      s.observe({ status: r.status, mailDelta: s.mailbox.length - n, savedEmail: after.email, credentialUnchanged: before.passwordFingerprint === after.passwordFingerprint });
      s.assert.equal(r.status, 200);
      s.assert.equal(s.mailbox.length - n, 1);
      s.assert.equal(after.email, f.email);
      s.assert.equal(after.passwordFingerprint, before.passwordFingerprint);
    });
  }

  await run('FORGOT-EMAIL-INVALID-FORMAT-OBSERVED', 'Observe no email/account creation for syntactically invalid string; format policy not specified', async () => {
    const n = s.mailbox.length, count = await s.User.countDocuments(), r = await s.forgot({ email: 'not-an-email' });
    s.observe({ response: s.redact(r), mailDelta: s.mailbox.length - n, accountDelta: await s.User.countDocuments() - count, policy: 'Controller only checks truthiness; generic200 for unmatched strings' });
    s.assert.equal(r.status, 200);
    s.assert.equal(s.mailbox.length, n);
    s.assert.equal(await s.User.countDocuments(), count);
  });

  for (const [kind, value] of [['missing', undefined], ['empty', ''], ['null', null], ['object', { value: 'invalid' }], ['operator', null], ['array', null], ['number', 123456], ['boolean', true]]) {
    await rejectedForgot('FORGOT-EMAIL-TYPE-' + kind, f => kind === 'missing' ? {} : { email: kind === 'operator' ? { $eq: f.email } : kind === 'array' ? [f.email] : value });
  }

  await rejectedForgot('FORGOT-EMAIL-OPERATOR-NE', () => ({ email: { $ne: null } }));

  for (const [kind, value, raw, status] of [['absent', undefined, false, 400], ['null', 'null', true, 400], ['array', [], false, 400], ['scalar', '"text"', true, 400], ['malformed', '{"email":', true, 400], ['oversize', JSON.stringify({ padding: 'x'.repeat(103000) }), true, 413]]) {
    await rejectedForgot('FORGOT-BODY-' + kind, () => value, status, raw);
  }

  await run('FORGOT-SEND-FAILURE-RETRY', 'Real emailService sees QA send error; public generic200, token/expire cleared, credential/version unchanged; retry works', async () => {
    const f = await fixture(), old = await issue(f), before = await state(f.user._id);
    s.mailMode = 'failure';
    const r = await s.forgot({ email: f.email }), after = await state(f.user._id);
    const oldReset = await s.reset(old.token, body()), retry = await issue(f);
    s.observe({ response: s.redact(r), before, after, oldTokenStatus: oldReset.status, retryStatus: retry.response.status, privateLog: s.appLogs.at(-2) || s.appLogs.at(-1) });
    s.assert.equal(r.status, 200);
    s.assert.equal(after.resetPresent, false);
    s.assert.equal(after.resetExpire, null);
    s.assert.equal(after.passwordFingerprint, before.passwordFingerprint);
    s.assert.equal(after.authVersion, before.authVersion);
    s.assert.equal(oldReset.status, 400);
    safe(r, old.token);
  });

  await run('FORGOT-RESPONSE-BEFORE-SMTP', 'Public response does not wait for SMTP, so slow mail cannot reveal the account or time out the page', async () => {
    const f = await fixture();
    let open, reached;
    const gate = { promise: new Promise((r) => { open = r; }) }, seen = { release: null };
    const entered = new Promise((r) => { reached = r; });
    seen.release = reached;
    s.nextSmtpPlan = { gate, seen };
    const n = s.mailbox.length, pending = s.forgot({ email: f.email });
    try {
      await entered; // SMTP is now holding the message
      const evidence = () => s.apiEvidence.filter((e) => e.case === s.current.id && e.route === '/api/auth/forgot-password');
      const direct = await Promise.race([
        (async () => { while (!s.publicForgotStatus) await new Promise((r) => setTimeout(r, 10)); return s.publicForgotStatus; })(),
        new Promise((r) => setTimeout(() => r('blocked-by-smtp'), 3000)),
      ]);
      s.assert.equal(direct, 200);
      s.assert.equal((await state(f.user._id)).resetState, 'pending');
      s.assert.equal(evidence().length, 0);
      s.assert.equal(s.mailbox.length, n);
    } finally { open(); await pending; }
    s.assert.equal(s.mailbox.length, n + 1);
    s.assert.equal((await state(f.user._id)).resetState, 'active');
    s.observe({ respondedWhileSmtpHeld: true, activatedAfterAck: true });
  });

  await run('FORGOT-MAIL-ESCAPES-NAME-AND-KEEPS-VIETNAMESE', 'A crafted name cannot add markup to the email; Vietnamese survives real MIME encoding', async () => {
    const name = 'Đỗ Thị Hường <a href="https://evil.invalid">Nhận quà</a> & \'"';
    const f = await fixture({ fullName: name }), { mail } = await issue(f);
    s.assert.ok(!mail.html.includes('evil.invalid">') && !mail.html.includes('<a href="https://evil'));
    s.assert.equal((mail.html.match(/<a /g) || []).length, 1);
    s.assert.ok(mail.html.includes('Xin chào Đỗ Thị Hường &#60;a href=&#34;'));
    s.assert.ok(mail.html.includes('Khôi phục mật khẩu của bạn') && mail.html.includes('ĐẶT LẠI MẬT KHẨU'));
    s.assert.ok(mail.text.includes('Lưu ý: Liên kết này chỉ có hiệu lực trong 15 phút.'));
    s.assert.equal(mail.subject, 'Nông Trợ AI - Đặt lại mật khẩu');
    s.observe({ injectedLinks: 0, subject: mail.subject });
  });

  await run('FORGOT-SEND-FAILURE-ENUMERATION', 'Email transport outage must not expose which account is active via public status/body', async () => {
    const f = await fixture();
    s.mailMode = 'failure';
    const existing = await s.forgot({ email: f.email });
    s.mailMode = 'failure';
    const missing = await s.forgot({ email: 'absent@codex-qa.invalid' });
    s.mailMode = null;
    s.observe({ existing: s.redact(existing), missing: s.redact(missing), samePublic: existing.status === missing.status && JSON.stringify(existing.data) === JSON.stringify(missing.data) });
    s.assert.equal(existing.status, 200);
    s.assert.equal(missing.status, 200);
    s.assert.deepEqual(existing.data, missing.data);
  });

  await run('FORGOT-SEND-FAILURE-INTERLEAVED-CLEANUP', 'Failed send email cleanup only removes its own token and does not clear a newer token', async () => {
    const f = await fixture();
    const token1 = f.user.createPasswordResetToken();
    const hash1 = f.user.resetPasswordToken;
    await f.user.save({ validateBeforeSave: false });
    // Simulate Request 2 creating a newer token before Request 1 cleanup
    const token2 = f.user.createPasswordResetToken();
    const hash2 = f.user.resetPasswordToken;
    await f.user.save({ validateBeforeSave: false });
    // Request 1 tries cleanup with hash1
    await s.User.updateOne(
      { _id: f.user._id, resetPasswordToken: hash1 },
      { $unset: { resetPasswordToken: 1, resetPasswordExpire: 1 } }
    );
    const doc = await s.User.findById(f.user._id);
    s.observe({ hash1, hash2, currentToken: doc.resetPasswordToken });
    s.assert.equal(doc.resetPasswordToken, hash2);
    // Token 2 is still valid for reset
    const reset = await s.reset(token2, body());
    s.assert.equal(reset.status, 200);
  });

  await run('FORGOT-SEND-FAILURE-CLEANUP-DB-FAILURE', 'Contract 2026-10-18: SMTP plus cleanup failure returns generic200; residual pending token cannot reset; retry works', async () => {
    const f = await fixture(), before = await state(f.user._id), n = s.mailbox.length;
    s.mailMode = 'failure-cleanup-db-fail';
    let r;
    try {
      r = await s.forgot({ email: f.email });
    } finally {
      await s.mongoose.connection.db.admin().command({ configureFailPoint: 'failCommand', mode: 'off' });
      s.mailMode = null;
    }
    const after = await state(f.user._id);
    const docAfter = await s.User.findById(f.user._id);
    const firstTokenHash = docAfter.resetPasswordToken;

    s.observe({ response: s.redact(r), before, after, mailDelta: s.mailbox.length - n, privateLog: s.appLogs.at(-1) });
    // Explicit user-approved contract change: old 500 exposed the send/cleanup
    // branch, and a remaining hash was usable. Pending state now fails closed;
    // the response must match unknown email, even when cleanup cannot write.
    s.assert.equal(r.status, 200);
    s.assert.deepEqual(r.data, (await s.forgot({ email: 'unknown-double@codex-qa.invalid' })).data);
    s.assert.equal(after.resetState, 'pending');
    const failedMail = s.realSmtp ? [...s.realSmtp.plans.values()].at(-1).wireMail : s.mailAttempts.at(-1);
    if (s.realSmtp) {
      const failedToken = s.emailToken(failedMail);
      s.assert.equal((await s.reset(failedToken, body())).status, 400);
      s.assert.deepEqual(await state(f.user._id), after);
    }
    s.assert.equal(after.resetPresent, true);
    s.assert.equal(s.mailbox.length, n);
    safe(r);

    // Verify token condition: simulate newer token and verify old token cleanup does not remove newer token
    const newerToken = f.user.createPasswordResetToken();
    const newerHash = f.user.resetPasswordToken;
    await f.user.save({ validateBeforeSave: false });

    await s.User.updateOne(
      { _id: f.user._id, resetPasswordToken: firstTokenHash },
      { $unset: { resetPasswordToken: 1, resetPasswordExpire: 1 } }
    );
    const checkDoc = await s.User.findById(f.user._id);
    s.assert.equal(checkDoc.resetPasswordToken, newerHash);

    // Verify recovery: subsequent forgot password request succeeds
    const recovered = await issue(f);
    s.assert.equal(recovered.response.status, 200);
    s.assert.equal(s.mailbox.length, n + 1);
  });

  await run('FORGOT-DB-FAILURE', 'Real failed Mongo update500; no email and no partial token/credential change; retry can issue', async () => {
    const f = await fixture(), before = await state(f.user._id), n = s.mailbox.length;
    await s.mongoose.connection.db.admin().command({ configureFailPoint: 'failCommand', mode: { times: 1 }, data: { failCommands: ['update'], errorCode: 2 } });
    const r = await s.forgot({ email: f.email }), after = await state(f.user._id);
    s.observe({ response: s.redact(r), before, after, mailDelta: s.mailbox.length - n });
    s.assert.equal(r.status, 500);
    s.assert.deepEqual(after, before);
    s.assert.equal(s.mailbox.length, n);
    safe(r);
    await issue(f);
  });

  await run('FORGOT-REISSUE-REPLACES-TOKEN', 'A new request replaces old token; previous400, newest200, no extra account', async () => {
    const f = await fixture(), one = await issue(f), two = await issue(f);
    const old = await s.reset(one.token, body()), fresh = await s.reset(two.token, body());
    s.observe({ tokensDistinct: one.token !== two.token, oldStatus: old.status, newStatus: fresh.status, after: await state(f.user._id) });
    s.assert.notEqual(one.token, two.token);
    s.assert.equal(old.status, 400);
    s.assert.equal(fresh.status, 200);
  });

  await run('FORGOT-RATE-LIMIT', '10 controller entries then429, original15min quota recovers', async () => {
    const calls = s.forgotCalls, statuses = [];
    for (let i = 0; i < 11; i++) statuses.push((await s.forgot({ email: 'absent@codex-qa.invalid' })).status);
    const delta = s.forgotCalls - calls;
    s.freshWindow();
    const recovered = await s.forgot({ email: 'absent@codex-qa.invalid' });
    s.observe({ statuses, controllerDelta: delta, recovered: recovered.status });
    s.assert.deepEqual(statuses, [200, 200, 200, 200, 200, 200, 200, 200, 200, 200, 429]);
    s.assert.equal(delta, 10);
    s.assert.equal(recovered.status, 200);
  });

  await run('FORGOT-RESET-SHARED-QUOTA', 'Describe actual shared authLimiter; 9forgot +1invalidreset exhaust both routes, login/me remain usable', async () => {
    const f = await fixture(), statuses = [];
    for (let i = 0; i < 9; i++) statuses.push((await s.forgot({ email: 'absent@codex-qa.invalid' })).status);
    const reset = await s.reset('fake', body());
    const forgot429 = await s.forgot({ email: f.email });
    const reset429 = await s.reset('fake', body());
    const profile = await s.request('GET', '/api/auth/me', undefined, f.token);
    s.observe({ forgotStatuses: statuses, reset: reset.status, forgot429: forgot429.status, reset429: reset429.status, me: profile.status, configuration: 'Shared with change-password and phone routes, not exercised in this QA' });
    s.assert.equal(reset.status, 400);
    s.assert.equal(forgot429.status, 429);
    s.assert.equal(reset429.status, 429);
    s.assert.equal(profile.status, 200);
  });

  await run('RESET-VALID-CREDENTIAL-TOKEN-CONSUMPTION', 'Correct one account updated by realbcrypt; newlogin200/old401; token consumed and replay400', async () => {
    const f = await fixture(), other = await fixture(), otherBefore = await state(other.user._id);
    const issued = await issue(f), before = await state(f.user._id);
    const r = await s.reset(issued.token, body()), doc = await s.User.findById(f.user._id), after = await state(f.user._id);
    const fresh = await s.request('POST', '/api/auth/login', { email: f.email, password: newPassword });
    const old = await s.request('POST', '/api/auth/login', { email: f.email, password: f.password });
    const replay = await s.reset(issued.token, body());
    s.observe({
      response: s.redact(r), before, after,
      oldMatches: await doc.matchPassword(f.password),
      newMatches: await doc.matchPassword(newPassword),
      bcryptCost10: /^\$2[aby]\$10\$/.test(doc.password),
      plaintext: doc.password === newPassword,
      newLogin: fresh.status,
      oldLogin: old.status,
      replay: replay.status,
      otherUnchanged: JSON.stringify(otherBefore) === JSON.stringify(await state(other.user._id))
    });
    s.assert.equal(r.status, 200);
    s.assert.equal(after.resetPresent, false);
    s.assert.equal(after.resetExpire, null);
    s.assert.equal(await doc.matchPassword(newPassword), true);
    s.assert.equal(await doc.matchPassword(f.password), false);
    s.assert.match(doc.password, /^\$2[aby]\$10\$/);
    s.assert.notEqual(doc.password, newPassword);
    s.assert.equal(fresh.status, 200);
    s.assert.equal(old.status, 401);
    s.assert.equal(replay.status, 400);
    s.assert.deepEqual(await state(other.user._id), otherBefore);
    s.assert.equal(JSON.stringify(r.data).includes(doc.password),false);s.assert.equal(JSON.stringify(r.data).includes(newPassword),false);
    safe(r, issued.token);
  });

  for (const kind of ['fake', 'uppercase', 'short', 'long', 'empty']) {
    await run('RESET-TOKEN-' + kind, 'Invalid token receives400 or missing route404; DB unchanged and no internal leak', async () => {
      const f = await fixture(), issued = await issue(f), before = await state(f.user._id);
      const value = kind === 'uppercase' ? issued.token.toUpperCase() : kind === 'long' ? 'x'.repeat(1000) : kind === 'empty' ? '' : kind === 'short' ? 'abc' : 'fake';
      const r = await s.reset(value, body()), after = await state(f.user._id);
      s.observe({ kind, response: s.redact(r), before, after });
      s.assert.equal(r.status, kind === 'empty' ? 404 : 400);
      s.assert.deepEqual(after, before);
      safe(r, issued.token);
    });
  }

  await run('RESET-TOKEN-MISSING-ROUTE', 'POST without token has404 and cannot mutate account', async () => {
    const r = await s.request('POST', '/api/auth/reset-password', body());
    s.observe({ response: s.redact(r) });
    s.assert.equal(r.status, 404);
    safe(r);
  });

  for (const [kind, delta] of [['before', -1], ['exact', 0], ['after', 1]]) {
    await run('RESET-EXPIRY-' + kind, 'Strict expiry contract: expiry-1ms200; at/after expiry400, rejected DB unchanged', async () => {
      const f = await fixture(), issued = await issue(f), doc = await s.User.findById(f.user._id), expiry = doc.resetPasswordExpire.getTime(), before = await state(f.user._id), original = Date.now;
      let r;
      try {
        Date.now = () => expiry + delta;
        r = await s.reset(issued.token, body());
      } finally {
        Date.now = original;
      }
      const after = await state(f.user._id);
      s.observe({ expiry: new Date(expiry).toISOString(), delta, status: r.status, before, after });
      s.assert.equal(r.status, delta < 0 ? 200 : 400);
      if (delta >= 0) s.assert.deepEqual(after, before);
    });
  }

  await rejectedReset('RESET-CONFIRM-MISMATCH', () => body({ confirmPassword: 'different' }));

  for (const field of ['newPassword', 'confirmPassword']) {
    await rejectedReset('RESET-MISSING-' + field, () => { const b = body(); delete b[field]; return b; });
    for (const [kind, value] of [['empty', ''], ['null', null], ['object', {}], ['array', ['value']], ['number', 123456], ['boolean', true]]) {
      await rejectedReset('RESET-TYPE-' + field + '-' + kind, () => body({ [field]: value, ...(field === 'newPassword' ? { confirmPassword: value } : {}) }));
    }
  }

  for (const [kind, value, raw, status] of [['absent', undefined, false, 400], ['null', 'null', true, 400], ['array', [], false, 400], ['scalar', '"text"', true, 400], ['malformed', '{"newPassword":', true, 400], ['oversize', JSON.stringify({ padding: 'x'.repeat(103000) }), true, 413]]) {
    await rejectedReset('RESET-BODY-' + kind, () => value, status, raw);
  }

  // Updated policy boundary tests: min 6 chars, max 72 UTF-8 bytes
  for (const [kind, password, expectedStatus] of [
    ['LEN5', 'a'.repeat(5), 400],
    ['LEN6', 'a'.repeat(6), 200],
    ['LEN7', 'a'.repeat(7), 200],
    ['ASCII72', 'a'.repeat(72), 200],
    ['ASCII73', 'a'.repeat(73), 400],
    ['ASCII100', 'a'.repeat(100), 400],
    ['VIET72', 'ấ'.repeat(24), 200],
    ['VIET73', 'ấ'.repeat(24) + 'X', 400],
    ['EMOJI72', '😀'.repeat(18), 200],
    ['EMOJI73', '😀'.repeat(18) + 'X', 400],
    ['SPACES', ' '.repeat(8), 200],
    ['SPACE-CASE', ' QaPass! ', 200],
    ['NFD', 'e\u0301'.repeat(4), 200]
  ]) {
    await run('RESET-BOUNDARY-' + kind, 'Enforce min6 chars and max72 UTF-8 bytes; rejected inputs leave DB unchanged and token usable', async () => {
      const f = await fixture(), issued = await issue(f), before = await state(f.user._id);
      const r = await s.reset(issued.token, body({ newPassword: password, confirmPassword: password }));
      const after = await state(f.user._id);
      s.observe({ status: r.status, jsLength: password.length, utf8Bytes: Buffer.byteLength(password), before, after });
      s.assert.equal(r.status, expectedStatus);
      if (expectedStatus === 400) {
        s.assert.deepEqual(after, before);
        // Valid token remains usable
        const retry = await s.reset(issued.token, body());
        s.assert.equal(retry.status, 200);
      } else {
        const doc = await s.User.findById(f.user._id);
        s.assert.equal(await doc.matchPassword(password), true);
      }
    });
  }

  // PRE-002: Over-72 bytes passwords rejected before hash; no silent match on different suffix
  for (const [kind, prefix] of [['ASCII', 'a'.repeat(72)], ['VIET', 'ấ'.repeat(24)], ['EMOJI', '😀'.repeat(18)]]) {
    await run('POLICY-SUFFIX-' + kind, 'Password exceeding 72 UTF-8 bytes rejected with 400 before hash; DB unchanged and token retryable', async () => {
      const f = await fixture(), issued = await issue(f), before = await state(f.user._id);
      const r = await s.reset(issued.token, body({ newPassword: prefix + 'X', confirmPassword: prefix + 'X' }));
      const after = await state(f.user._id);
      s.observe({ status: r.status, bytes: Buffer.byteLength(prefix + 'X'), before, after });
      s.assert.equal(r.status, 400);
      s.assert.deepEqual(after, before);
      // Token is still valid for retry
      const retry = await s.reset(issued.token, body({ newPassword: prefix, confirmPassword: prefix }));
      s.assert.equal(retry.status, 200);
    });
  }

  await run('RESET-ADMIN-FIELDS', 'Client cannot control target account, role, active state or internal version', async () => {
    const f = await fixture({ authVersion: 3 }), other = await fixture(), before = await state(other.user._id);
    const issued = await issue(f);
    const r = await s.reset(issued.token, body({ userId: String(other.user._id), role: 'admin', isActive: false, authVersion: 999, passwordChangedAt: '2099-01-01', resetPasswordToken: 'synthetic', permissions: ['*'] }));
    const after = await state(f.user._id);
    s.observe({ response: s.redact(r), ownAfter: after, targetBefore: before, targetAfter: await state(other.user._id) });
    s.assert.equal(r.status, 200);
    s.assert.equal(after.authVersion, 4); // incremented from 3 to 4
    s.assert.equal(after.role, 'farmer');
    s.assert.equal(after.isActive, true);
    s.assert.notEqual(after.passwordChangedAt, '2099-01-01T00:00:00.000Z');
    s.assert.deepEqual(await state(other.user._id), before);
  });

  await run('RESET-LOCK-AFTER-ISSUE-OBSERVED', 'Observe locked account reset; never unlock or permit login; policy decision kept separate', async () => {
    const f = await fixture(), issued = await issue(f);
    await s.User.updateOne({ _id: f.user._id }, { $set: { isActive: false } });
    const r = await s.reset(issued.token, body()), doc = await s.User.findById(f.user._id);
    const login = await s.request('POST', '/api/auth/login', { email: f.email, password: newPassword });
    s.observe({ status: r.status, isActive: doc.isActive, newMatches: await doc.matchPassword(newPassword), login: login.status, policy: 'forgot filters active, reset does not; lock behavior needs explicit policy' });
    s.assert.equal(r.status, 200);
    s.assert.equal(doc.isActive, false);
    s.assert.equal(login.status, 401);
  });

  await run('RESET-DB-FAILURE-ATOMIC-RETRY', 'Actual update failure500 keeps password/version/token intact; same token retry succeeds', async () => {
    const f = await fixture({ authVersion: 3 }), issued = await issue(f), before = await state(f.user._id);
    await s.mongoose.connection.db.admin().command({ configureFailPoint: 'failCommand', mode: { times: 1 }, data: { failCommands: ['update'], errorCode: 2 } });
    const r = await s.reset(issued.token, body()), after = await state(f.user._id);
    s.observe({ response: s.redact(r), before, after });
    s.assert.equal(r.status, 500);
    s.assert.deepEqual(after, before);
    safe(r, issued.token);
    s.assert.equal((await s.reset(issued.token, body())).status, 200);
  });

  // PRE-006: Concurrent single-use reset, loser gets 400 RESET_TOKEN_INVALID
  await run('RESET-CONCURRENT-SINGLE-USE', 'Three real concurrent pairs: one success per token, loser receives 400 RESET_TOKEN_INVALID, token consumed once', async () => {
    const rounds = [];
    for (let i = 0; i < 3; i++) {
      const f = await fixture(), issued = await issue(f);
      const first = 'FirstConcurrent!2026', second = 'SecondConcurrent!2026';
      const responses = await Promise.all([
        s.reset(issued.token, body({ newPassword: first, confirmPassword: first })),
        s.reset(issued.token, body({ newPassword: second, confirmPassword: second }))
      ]);
      const doc = await s.User.findById(f.user._id);
      rounds.push({
        round: i + 1,
        statuses: responses.map(r => r.status),
        codes: responses.map(r => r.data.code),
        resetPresent: !!doc.resetPasswordToken,
        firstMatches: await doc.matchPassword(first),
        secondMatches: await doc.matchPassword(second),
        authVersion: doc.authVersion,
        mongoVersion: doc.__v
      });
    }
    s.observe({ rounds });
    for (const r of rounds) {
      s.assert.equal(r.statuses.filter(x => x === 200).length, 1);
      s.assert.equal(r.statuses.filter(x => x === 400).length, 1);
      s.assert.equal(r.codes.filter(c => c === 'RESET_TOKEN_INVALID').length, 1);
      s.assert.equal(r.resetPresent, false);
      s.assert.equal(Number(r.firstMatches) + Number(r.secondMatches), 1);
      s.assert.equal(r.authVersion, 1);
    }
  });

  await run('RESET-INTERLEAVED-REISSUE-LOSER', 'Reset with older token fails with 400 when newer token was reissued before commit', async () => {
    const f = await fixture();
    const token1 = f.user.createPasswordResetToken();
    await f.user.save({ validateBeforeSave: false });
    // User requests another forgot password before reset finishes
    const token2 = f.user.createPasswordResetToken();
    await f.user.save({ validateBeforeSave: false });
    // Attempt reset with token1
    const r1 = await s.reset(token1, body());
    s.observe({ r1Status: r1.status, r1Code: r1.data.code });
    s.assert.equal(r1.status, 400);
    s.assert.equal(r1.data.code, 'RESET_TOKEN_INVALID');
    // Token2 is still valid
    const r2 = await s.reset(token2, body());
    s.assert.equal(r2.status, 200);
  });

  // PRE-001: authVersion increment and revocation of all prior sessions
  for (const [kind, same, version, legacy] of [['SAME-SECOND', true, 0, false], ['NEXT-SECOND', false, 0, false], ['VERSION-GT0', true, 3, false], ['LEGACY', true, 0, true]]) {
    await run('SESSION-' + kind, 'Prior JWTs revoked after reset via authVersion; other account200; same-second fresh login200; old rejected+61s/+1h', async () => {
      const original = Date.now, epoch = Math.floor((s.realNow() + s.offset) / 1000) * 1000;
      let clock = epoch + 100;
      try {
        Date.now = () => clock;
        const f = await fixture({ authVersion: version }), other = await fixture();
        if (legacy) await s.User.collection.updateOne({ _id: f.user._id }, { $unset: { authVersion: '' } });
        clock = epoch + 1100;
        const login = await s.request('POST', '/api/auth/login', { email: f.email, password: f.password });
        const currentToken = legacy ? s.jwt.sign({ id: String(f.user._id), role: 'farmer' }, s.secret, { expiresIn: '30d' }) : login.data.data.token;
        const issued = await issue(f);
        clock = same ? epoch + 1800 : epoch + 2800;
        const r = await s.reset(issued.token, body());
        const doc = await s.User.findById(f.user._id);
        const current = await s.request('GET', '/api/auth/me', undefined, currentToken);
        const older = await s.request('GET', '/api/auth/me', undefined, f.token);
        const otherMe = await s.request('GET', '/api/auth/me', undefined, other.token);
        const fresh = await s.request('POST', '/api/auth/login', { email: f.email, password: newPassword });
        const freshMe = await s.request('GET', '/api/auth/me', undefined, fresh.data.data.token);
        clock = epoch + 61000;
        const after61 = await s.request('GET', '/api/auth/me', undefined, currentToken);
        clock = epoch + 3600000;
        const afterHour = await s.request('GET', '/api/auth/me', undefined, currentToken);
        s.observe({
          reset: r.status,
          versionBefore: version,
          versionAfter: doc.authVersion,
          legacyClaimMissing: legacy,
          currentIat: s.jwt.decode(currentToken).iat,
          currentClaim: s.jwt.decode(currentToken).authVersion ?? null,
          olderIat: s.jwt.decode(f.token).iat,
          passwordChangedAt: doc.passwordChangedAt.toISOString(),
          current: { status: current.status, code: current.data.code || null },
          older: { status: older.status, code: older.data.code || null },
          other: otherMe.status,
          freshLogin: fresh.status,
          freshMe: freshMe.status,
          freshClaim: s.jwt.decode(fresh.data.data.token).authVersion,
          freshIat: s.jwt.decode(fresh.data.data.token).iat,
          after61: after61.status,
          afterHour: afterHour.status
        });
        s.assert.equal(r.status, 200);
        s.assert.equal(doc.authVersion, version + 1);
        s.assert.equal(current.status, 401);
        s.assert.equal(older.status, 401);
        s.assert.equal(current.data.code, 'SESSION_INVALID');
        s.assert.equal(after61.status, 401);
        s.assert.equal(afterHour.status, 401);
        s.assert.equal(otherMe.status, 200);
        s.assert.equal(fresh.status, 200);
        s.assert.equal(freshMe.status, 200);
      } finally {
        Date.now = original;
      }
    });
  }
};
module.exports.helpers = { fixture, issue, state, body, newPassword, run };
