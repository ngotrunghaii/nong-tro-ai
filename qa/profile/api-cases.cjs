'use strict';
const s = require('../independent-codex/session.cjs');

module.exports = async () => {
  // Helper to ensure clean baseline user for each case
  const makeUser = (attrs = {}) => s.createTestUser(attrs);

  // ==========================================
  // PART A: GET /api/auth/me (Retrieval)
  // ==========================================
  await s.caseRun('ME-VALID-FARMER', 'Valid JWT token for active farmer', 'GET /api/auth/me', '200 OK with sanitized user object', async () => {
    const user = await makeUser({ fullName: 'Nguyễn Văn Nông Dân', role: 'farmer', phone: '0901234567' });
    const token = s.createToken(user);
    const r = await s.request('GET', '/api/auth/me', undefined, token);
    s.assert.equal(r.status, 200);
    s.assert.equal(r.data.success, true);
    const u = r.data.data.user;
    s.assert.equal(u._id, user._id.toString());
    s.assert.equal(u.fullName, 'Nguyễn Văn Nông Dân');
    s.assert.equal(u.email, user.email);
    s.assert.equal(u.role, 'farmer');
    s.assert.equal(u.phone, '0901234567');
    s.assert.equal(u.password, undefined);
    s.assert.equal(u.authVersion, undefined);
    s.assert.equal(u.resetPasswordToken, undefined);
    return { status: r.status, role: u.role, sanitized: true };
  });

  await s.caseRun('ME-VALID-ADMIN', 'Valid JWT token for active admin', 'GET /api/auth/me', '200 OK with admin role', async () => {
    const user = await makeUser({ fullName: 'Trần Quản Trị', role: 'admin' });
    const token = s.createToken(user);
    const r = await s.request('GET', '/api/auth/me', undefined, token);
    s.assert.equal(r.status, 200);
    s.assert.equal(r.data.data.user.role, 'admin');
    return { status: r.status, role: r.data.data.user.role };
  });

  await s.caseRun('ME-NO-TOKEN', 'No Authorization header', 'GET /api/auth/me', '401 Unauthorized SESSION_INVALID', async () => {
    const r = await s.request('GET', '/api/auth/me', undefined, undefined);
    s.assert.equal(r.status, 401);
    s.assert.equal(r.data.success, false);
    s.assert.equal(r.data.code, 'SESSION_INVALID');
    return { status: r.status, code: r.data.code };
  });

  await s.caseRun('ME-INVALID-TOKEN', 'Malformed / tampered JWT token', 'GET /api/auth/me with bad token', '401 Unauthorized SESSION_INVALID', async () => {
    const r = await s.request('GET', '/api/auth/me', undefined, 'invalid.jwt.signature-here');
    s.assert.equal(r.status, 401);
    s.assert.equal(r.data.code, 'SESSION_INVALID');
    return { status: r.status, code: r.data.code };
  });

  await s.caseRun('ME-EXPIRED-TOKEN', 'Expired JWT token', 'GET /api/auth/me with expired token', '401 Unauthorized SESSION_INVALID', async () => {
    const user = await makeUser();
    const expiredToken = s.jwt.sign({ id: user._id.toString(), role: user.role, authVersion: 0 }, s.secret, { expiresIn: '-10s' });
    const r = await s.request('GET', '/api/auth/me', undefined, expiredToken);
    s.assert.equal(r.status, 401);
    s.assert.equal(r.data.code, 'SESSION_INVALID');
    return { status: r.status, code: r.data.code };
  });

  await s.caseRun('ME-LOCKED-ACCOUNT', 'Account has isActive: false', 'GET /api/auth/me for locked account', '403 Forbidden ACCOUNT_LOCKED', async () => {
    const user = await makeUser({ isActive: false });
    const token = s.createToken(user);
    const r = await s.request('GET', '/api/auth/me', undefined, token);
    s.assert.equal(r.status, 403);
    s.assert.equal(r.data.code, 'ACCOUNT_LOCKED');
    return { status: r.status, code: r.data.code };
  });

  await s.caseRun('ME-REVOKED-VERSION', 'JWT authVersion < DB user.authVersion', 'GET /api/auth/me with stale version token', '401 Unauthorized SESSION_INVALID', async () => {
    const user = await makeUser({ authVersion: 2 });
    const staleToken = s.createToken(user, { authVersion: 1 });
    const r = await s.request('GET', '/api/auth/me', undefined, staleToken);
    s.assert.equal(r.status, 401);
    s.assert.equal(r.data.code, 'SESSION_INVALID');
    return { status: r.status, code: r.data.code };
  });

  await s.caseRun('ME-POST-PASSWORD-CHANGE', 'JWT issued before passwordChangedAt', 'GET /api/auth/me with pre-change token', '401 Unauthorized SESSION_INVALID', async () => {
    const user = await makeUser({ passwordChangedAt: new Date(Date.now() + 5000) });
    const token = s.jwt.sign({ id: user._id.toString(), role: user.role, authVersion: 0, iat: Math.floor(Date.now() / 1000) - 10 }, s.secret);
    const r = await s.request('GET', '/api/auth/me', undefined, token);
    s.assert.equal(r.status, 401);
    s.assert.equal(r.data.code, 'SESSION_INVALID');
    return { status: r.status, code: r.data.code };
  });

  // ==========================================
  // PART B: PATCH /api/auth/profile (Valid updates)
  // ==========================================
  await s.caseRun('PROFILE-UPDATE-FULLNAME-ONLY', 'Update fullName only', 'PATCH /api/auth/profile with fullName', '200 OK, DB fullName updated, phone preserved', async () => {
    const user = await makeUser({ fullName: 'Tên Cũ', phone: '0988111222' });
    const token = s.createToken(user);
    const r = await s.request('PATCH', '/api/auth/profile', { fullName: 'Trần Văn Cày' }, token);
    s.assert.equal(r.status, 200);
    s.assert.equal(r.data.success, true);
    s.assert.equal(r.data.data.user.fullName, 'Trần Văn Cày');

    // DB verification
    const inDb = await s.User.findById(user._id);
    s.assert.equal(inDb.fullName, 'Trần Văn Cày');
    s.assert.equal(inDb.phone, '0988111222');
    return { status: r.status, updatedName: inDb.fullName, phonePreserved: inDb.phone === '0988111222' };
  });

  await s.caseRun('PROFILE-UPDATE-PHONE-ONLY', 'Update phone only', 'PATCH /api/auth/profile with phone', '200 OK, DB phone updated, fullName preserved', async () => {
    const user = await makeUser({ fullName: 'Lê Nông Dân', phone: '0988111222' });
    const token = s.createToken(user);
    const r = await s.request('PATCH', '/api/auth/profile', { phone: '0919999888' }, token);
    s.assert.equal(r.status, 200);
    s.assert.equal(r.data.data.user.phone, '0919999888');

    const inDb = await s.User.findById(user._id);
    s.assert.equal(inDb.phone, '0919999888');
    s.assert.equal(inDb.fullName, 'Lê Nông Dân');
    return { status: r.status, updatedPhone: inDb.phone, namePreserved: inDb.fullName === 'Lê Nông Dân' };
  });

  await s.caseRun('PROFILE-UPDATE-BOTH', 'Update both fullName and phone', 'PATCH /api/auth/profile with fullName and phone', '200 OK, both fields updated in DB', async () => {
    const user = await makeUser({ fullName: 'Cũ Một', phone: '0901' });
    const token = s.createToken(user);
    const r = await s.request('PATCH', '/api/auth/profile', { fullName: 'Võ Thị Lúa Vàng', phone: '0933445566' }, token);
    s.assert.equal(r.status, 200);

    const inDb = await s.User.findById(user._id);
    s.assert.equal(inDb.fullName, 'Võ Thị Lúa Vàng');
    s.assert.equal(inDb.phone, '0933445566');
    return { status: r.status, inDb: { name: inDb.fullName, phone: inDb.phone } };
  });

  await s.caseRun('PROFILE-UPDATE-CLEAR-PHONE', 'Send empty string for phone to clear it', 'PATCH /api/auth/profile with phone=""', '200 OK, DB phone set to empty string', async () => {
    const user = await makeUser({ phone: '0912345678' });
    const token = s.createToken(user);
    const r = await s.request('PATCH', '/api/auth/profile', { phone: '' }, token);
    s.assert.equal(r.status, 200);

    const inDb = await s.User.findById(user._id);
    s.assert.equal(inDb.phone, '');
    return { status: r.status, cleared: inDb.phone === '' };
  });

  await s.caseRun('PROFILE-UPDATE-WHITESPACE-PHONE', 'Send whitespace phone "   "', 'PATCH /api/auth/profile with phone="   "', '200 OK, phone trimmed to empty string', async () => {
    const user = await makeUser({ phone: '0912345678' });
    const token = s.createToken(user);
    const r = await s.request('PATCH', '/api/auth/profile', { phone: '   ' }, token);
    s.assert.equal(r.status, 200);

    const inDb = await s.User.findById(user._id);
    s.assert.equal(inDb.phone, '');
    return { status: r.status, trimmed: inDb.phone === '' };
  });

  await s.caseRun('PROFILE-READ-BACK-PERSISTENCE', 'Read back updated profile via GET /me', 'PATCH /profile then GET /me', 'GET /me returns newly persisted profile data', async () => {
    const user = await makeUser();
    const token = s.createToken(user);
    await s.request('PATCH', '/api/auth/profile', { fullName: 'Phan Bền Vững', phone: '0977889900' }, token);

    const me = await s.request('GET', '/api/auth/me', undefined, token);
    s.assert.equal(me.status, 200);
    s.assert.equal(me.data.data.user.fullName, 'Phan Bền Vững');
    s.assert.equal(me.data.data.user.phone, '0977889900');
    return { status: me.status, verified: true };
  });

  await s.caseRun('PROFILE-ISOLATION-OTHER-ACCOUNTS', 'Updating user 1 must not alter user 2', 'Create user 1 & user 2, patch user 1, inspect user 2', 'User 2 completely untouched', async () => {
    const user1 = await makeUser({ fullName: 'Người Dùng 1', phone: '0911111111' });
    const user2 = await makeUser({ fullName: 'Người Dùng 2', phone: '0922222222' });
    const token1 = s.createToken(user1);

    await s.request('PATCH', '/api/auth/profile', { fullName: 'Người Dùng 1 Đã Đổi', phone: '0999999999' }, token1);

    const check2 = await s.User.findById(user2._id);
    s.assert.equal(check2.fullName, 'Người Dùng 2');
    s.assert.equal(check2.phone, '0922222222');
    return { user2Untouched: true };
  });

  await s.caseRun('PROFILE-PRESERVE-AUTH-CREDENTIALS', 'Profile update must not change password, version or invalidate token', 'PATCH /profile then check password match and token usability', 'Password and version unchanged, token remains valid', async () => {
    const user = await makeUser({ fullName: 'Hồ Sơ An Toàn' });
    const token = s.createToken(user);
    const oldPasswordHash = user.password;
    const oldVersion = user.authVersion;

    await s.request('PATCH', '/api/auth/profile', { fullName: 'Hồ Sơ Cập Nhật' }, token);

    const inDb = await s.User.findById(user._id);
    s.assert.equal(inDb.password, oldPasswordHash);
    s.assert.equal(inDb.authVersion, oldVersion);
    s.assert.equal(await inDb.matchPassword(s.password), true);

    // Existing token still valid for GET /me
    const me = await s.request('GET', '/api/auth/me', undefined, token);
    s.assert.equal(me.status, 200);
    return { passwordMatches: true, versionMatches: true, sessionValid: true };
  });

  // ==========================================
  // PART C: Unicode & Boundary Strings
  // ==========================================
  await s.caseRun('PROFILE-UNICODE-VIETNAMESE', 'Full Vietnamese tonal marks in fullName', 'PATCH /profile with accented Vietnamese characters', '200 OK and stored exactly in DB', async () => {
    const user = await makeUser();
    const token = s.createToken(user);
    const vnName = 'Nguyễn Đắc Nông Dân Trường Sa Hoàng Sa';
    const r = await s.request('PATCH', '/api/auth/profile', { fullName: vnName }, token);
    s.assert.equal(r.status, 200);
    const inDb = await s.User.findById(user._id);
    s.assert.equal(inDb.fullName, vnName);
    return { status: r.status, exactMatch: inDb.fullName === vnName };
  });

  await s.caseRun('PROFILE-UNICODE-EMOJI', 'Emoji in fullName', 'PATCH /profile with emoji in name', '200 OK and stored accurately', async () => {
    const user = await makeUser();
    const token = s.createToken(user);
    const emojiName = 'Trần Nông Dân 🌾🧑‍🌾';
    const r = await s.request('PATCH', '/api/auth/profile', { fullName: emojiName }, token);
    s.assert.equal(r.status, 200);
    const inDb = await s.User.findById(user._id);
    s.assert.equal(inDb.fullName, emojiName);
    return { status: r.status, exactMatch: inDb.fullName === emojiName };
  });

  await s.caseRun('PROFILE-SPECIAL-CHARS-QUOTES', 'Quotes, apostrophes and html-like chars in fullName', 'PATCH /profile with O\'Connor and quotes', '200 OK, saved without escaping issues', async () => {
    const user = await makeUser();
    const token = s.createToken(user);
    const specialName = 'O\'Connor "Nông Học" <Farm>';
    const r = await s.request('PATCH', '/api/auth/profile', { fullName: specialName }, token);
    s.assert.equal(r.status, 200);
    const inDb = await s.User.findById(user._id);
    s.assert.equal(inDb.fullName, specialName);
    return { status: r.status, stored: inDb.fullName };
  });

  await s.caseRun('PROFILE-NEWLINE-IN-NAME', 'Newlines inside fullName', 'PATCH /profile with newline', '200 OK, stored with newlines preserved', async () => {
    const user = await makeUser();
    const token = s.createToken(user);
    const r = await s.request('PATCH', '/api/auth/profile', { fullName: 'Nguyễn\nVăn\nNam' }, token);
    s.assert.equal(r.status, 200);
    const inDb = await s.User.findById(user._id);
    s.assert.equal(inDb.fullName, 'Nguyễn\nVăn\nNam');
    return { status: r.status, stored: inDb.fullName };
  });

  await s.caseRun('PROFILE-LONG-STRING', 'Long fullName (300 characters)', 'PATCH /profile with 300 char name', '200 OK, stored without silent clipping', async () => {
    const user = await makeUser();
    const token = s.createToken(user);
    const longName = 'A'.repeat(300);
    const r = await s.request('PATCH', '/api/auth/profile', { fullName: longName }, token);
    s.assert.equal(r.status, 200);
    const inDb = await s.User.findById(user._id);
    s.assert.equal(inDb.fullName.length, 300);
    return { status: r.status, length: inDb.fullName.length };
  });

  await s.caseRun('PROFILE-PHONE-FORMAT-VARIANTS', 'International and formatted phone numbers', 'PATCH /profile with +84 and formatted phone', '200 OK, stored verbatim', async () => {
    const user = await makeUser();
    const token = s.createToken(user);
    const r = await s.request('PATCH', '/api/auth/profile', { phone: '+84 987-654-321' }, token);
    s.assert.equal(r.status, 200);
    const inDb = await s.User.findById(user._id);
    s.assert.equal(inDb.phone, '+84 987-654-321');
    return { status: r.status, phone: inDb.phone };
  });

  // ==========================================
  // PART D: Security & Mass Assignment Protection
  // ==========================================
  await s.caseRun('PROFILE-INTERNAL-ROLE-ESCALATION', 'Attempt to escalate role to admin', 'PATCH /profile with role="admin"', 'Role ignored; DB user.role remains farmer', async () => {
    const user = await makeUser({ role: 'farmer' });
    const token = s.createToken(user);
    const r = await s.request('PATCH', '/api/auth/profile', { role: 'admin', fullName: 'Hacker' }, token);
    s.assert.equal(r.status, 200);
    const inDb = await s.User.findById(user._id);
    s.assert.equal(inDb.role, 'farmer');
    return { status: r.status, roleRemainsFarmer: inDb.role === 'farmer' };
  });

  await s.caseRun('PROFILE-INTERNAL-ISACTIVE', 'Attempt to modify isActive status', 'PATCH /profile with isActive=false', 'isActive ignored; DB user.isActive remains true', async () => {
    const user = await makeUser({ isActive: true });
    const token = s.createToken(user);
    const r = await s.request('PATCH', '/api/auth/profile', { isActive: false }, token);
    s.assert.equal(r.status, 200);
    const inDb = await s.User.findById(user._id);
    s.assert.equal(inDb.isActive, true);
    return { status: r.status, isActiveUnchanged: inDb.isActive === true };
  });

  await s.caseRun('PROFILE-INTERNAL-PASSWORD', 'Attempt to overwrite password via profile patch', 'PATCH /profile with password="newHackedPassword"', 'password ignored; DB password hash unchanged', async () => {
    const user = await makeUser();
    const token = s.createToken(user);
    const oldHash = user.password;
    const r = await s.request('PATCH', '/api/auth/profile', { password: 'newHackedPassword123' }, token);
    s.assert.equal(r.status, 200);
    const inDb = await s.User.findById(user._id);
    s.assert.equal(inDb.password, oldHash);
    s.assert.equal(await inDb.matchPassword(s.password), true);
    return { status: r.status, passwordProtected: true };
  });

  await s.caseRun('PROFILE-INTERNAL-AUTHVERSION', 'Attempt to tamper authVersion', 'PATCH /profile with authVersion=999', 'authVersion ignored; DB authVersion unchanged', async () => {
    const user = await makeUser({ authVersion: 0 });
    const token = s.createToken(user);
    const r = await s.request('PATCH', '/api/auth/profile', { authVersion: 999 }, token);
    s.assert.equal(r.status, 200);
    const inDb = await s.User.findById(user._id);
    s.assert.equal(inDb.authVersion, 0);
    return { status: r.status, authVersionUnchanged: inDb.authVersion === 0 };
  });

  await s.caseRun('PROFILE-INTERNAL-PASSWORD-CHANGED-AT', 'Attempt to tamper passwordChangedAt', 'PATCH /profile with passwordChangedAt', 'passwordChangedAt ignored', async () => {
    const user = await makeUser({ passwordChangedAt: null });
    const token = s.createToken(user);
    const r = await s.request('PATCH', '/api/auth/profile', { passwordChangedAt: '2020-01-01T00:00:00.000Z' }, token);
    s.assert.equal(r.status, 200);
    const inDb = await s.User.findById(user._id);
    s.assert.equal(inDb.passwordChangedAt, null);
    return { status: r.status, passwordChangedAtUnchanged: true };
  });

  await s.caseRun('PROFILE-INTERNAL-RESET-TOKEN', 'Attempt to inject resetPasswordToken and expire', 'PATCH /profile with reset token fields', 'Reset fields ignored', async () => {
    const user = await makeUser();
    const token = s.createToken(user);
    const r = await s.request('PATCH', '/api/auth/profile', {
      resetPasswordToken: 'injected_hash',
      resetPasswordExpire: new Date(Date.now() + 3600000).toISOString()
    }, token);
    s.assert.equal(r.status, 200);
    const inDb = await s.User.findById(user._id);
    s.assert.equal(inDb.resetPasswordToken, undefined);
    return { status: r.status, resetTokenProtected: true };
  });

  await s.caseRun('PROFILE-INTERNAL-ID-OVERWRITE', 'Attempt to overwrite user._id or userId', 'PATCH /profile with _id and userId', '_id cannot be overwritten', async () => {
    const user = await makeUser();
    const token = s.createToken(user);
    const r = await s.request('PATCH', '/api/auth/profile', { _id: '60c72b2f9b1d8b0015b6d999', userId: 'hacked' }, token);
    s.assert.equal(r.status, 200);
    const inDb = await s.User.findById(user._id);
    s.assert.equal(inDb._id.toString(), user._id.toString());
    return { status: r.status, idProtected: true };
  });

  await s.caseRun('PROFILE-UNDECLARED-FIELDS', 'Inject undeclared schema fields', 'PATCH /profile with adminNote, balance', 'Undeclared fields ignored and not stored in document', async () => {
    const user = await makeUser();
    const token = s.createToken(user);
    const r = await s.request('PATCH', '/api/auth/profile', { adminNote: 'secret note', balance: 999999 }, token);
    s.assert.equal(r.status, 200);
    const inDb = await s.User.findById(user._id);
    s.assert.equal(inDb.adminNote, undefined);
    s.assert.equal(inDb.balance, undefined);
    return { status: r.status, undeclaredIgnored: true };
  });

  await s.caseRun('PROFILE-SERIALIZATION-LEAKS', 'Response serialization audit', 'PATCH /profile and inspect response keys', 'Response user does NOT leak password, authVersion, reset tokens', async () => {
    const user = await makeUser();
    const token = s.createToken(user);
    const r = await s.request('PATCH', '/api/auth/profile', { fullName: 'Kiểm Tra Rò Rỉ' }, token);
    s.assert.equal(r.status, 200);
    const respUser = r.data.data.user;
    s.assert.equal(respUser.password, undefined);
    s.assert.equal(respUser.authVersion, undefined);
    s.assert.equal(respUser.resetPasswordToken, undefined);
    s.assert.equal(respUser.resetOtpHash, undefined);
    return { status: r.status, noSensitiveLeaks: true };
  });

  // ==========================================
  // PART E: Email Readonly Verification
  // ==========================================
  await s.caseRun('PROFILE-EMAIL-READONLY-API', 'Email field is read-only and ignored by API', 'PATCH /profile with email="newemail@codex-qa.invalid"', 'Email ignored; DB email unchanged, login works only with old email', async () => {
    const originalEmail = 'original-email-' + Date.now() + '@codex-qa.invalid';
    const user = await makeUser({ email: originalEmail });
    const token = s.createToken(user);

    const r = await s.request('PATCH', '/api/auth/profile', { email: 'attempted-new@codex-qa.invalid', fullName: 'Giữ Email' }, token);
    s.assert.equal(r.status, 200);

    const inDb = await s.User.findById(user._id);
    s.assert.equal(inDb.email, originalEmail);

    // Old email login works
    const loginOld = await s.request('POST', '/api/auth/login', { email: originalEmail, password: s.password });
    s.assert.equal(loginOld.status, 200);

    // Attempted new email login fails
    const loginNew = await s.request('POST', '/api/auth/login', { email: 'attempted-new@codex-qa.invalid', password: s.password });
    s.assert.equal(loginNew.status, 401);

    return { status: r.status, emailUnchanged: inDb.email === originalEmail, oldLoginWorks: loginOld.status === 200 };
  });

  // ==========================================
  // PART F: Validation & Error Handling
  // ==========================================
  await s.caseRun('PROFILE-VALIDATION-EMPTY-BODY', 'Send empty JSON body {}', 'PATCH /profile with {}', '200 OK, no changes made to user', async () => {
    const user = await makeUser({ fullName: 'Nguyễn Cũ', phone: '0911' });
    const token = s.createToken(user);
    const r = await s.request('PATCH', '/api/auth/profile', {}, token);
    s.assert.equal(r.status, 200);
    const inDb = await s.User.findById(user._id);
    s.assert.equal(inDb.fullName, 'Nguyễn Cũ');
    s.assert.equal(inDb.phone, '0911');
    return { status: r.status, unchanged: true };
  });

  await s.caseRun('PROFILE-VALIDATION-NAME-WHITESPACE', 'Send whitespace-only fullName "   "', 'PATCH /profile with fullName="   "', 'Model rejects empty fullName, returns 400 Bad Request', async () => {
    const user = await makeUser({ fullName: 'Tên Ban Đầu' });
    const token = s.createToken(user);
    const r = await s.request('PATCH', '/api/auth/profile', { fullName: '   ' }, token);
    // Mongoose ValidationError -> errorMiddleware maps to 400
    s.assert.equal(r.status, 400);
    s.assert.equal(r.data.success, false);
    const inDb = await s.User.findById(user._id);
    s.assert.equal(inDb.fullName, 'Tên Ban Đầu');
    return { status: r.status, message: r.data.message, rollback: inDb.fullName === 'Tên Ban Đầu' };
  });

  await s.caseRun('PROFILE-VALIDATION-NAME-EMPTY', 'Send empty string fullName ""', 'PATCH /profile with fullName=""', 'Falsy check skips assignment; existing name preserved', async () => {
    const user = await makeUser({ fullName: 'Tên Cũ Giữ Lại' });
    const token = s.createToken(user);
    const r = await s.request('PATCH', '/api/auth/profile', { fullName: '' }, token);
    s.assert.equal(r.status, 200);
    const inDb = await s.User.findById(user._id);
    s.assert.equal(inDb.fullName, 'Tên Cũ Giữ Lại');
    return { status: r.status, observedBehavior: 'if (fullName) falsy check skipped empty string, returned 200' };
  });

  await s.caseRun('PROFILE-VALIDATION-NAME-NONSTRING-NUMBER', 'Send non-string number for fullName', 'PATCH /profile with fullName=12345', 'Expect 400 Bad Request (Current app throws TypeError 500)', async () => {
    const user = await makeUser();
    const token = s.createToken(user);
    const r = await s.request('PATCH', '/api/auth/profile', { fullName: 12345 }, token);
    // Contract requirement: Invalid input types should return 400 Bad Request.
    // However, code does fullName.trim() -> TypeError -> 500!
    // Assert 400: will accurately FAIL if app returns 500!
    s.assert.equal(r.status, 400, 'Expected 400 Bad Request for non-string fullName, got ' + r.status);
    return { status: r.status };
  });

  await s.caseRun('PROFILE-VALIDATION-NAME-NONSTRING-BOOLEAN', 'Send non-string boolean for fullName', 'PATCH /profile with fullName=true', 'Expect 400 Bad Request (Current app throws TypeError 500)', async () => {
    const user = await makeUser();
    const token = s.createToken(user);
    const r = await s.request('PATCH', '/api/auth/profile', { fullName: true }, token);
    s.assert.equal(r.status, 400, 'Expected 400 Bad Request for boolean fullName, got ' + r.status);
    return { status: r.status };
  });

  await s.caseRun('PROFILE-VALIDATION-NAME-NONSTRING-OBJECT', 'Send object for fullName', 'PATCH /profile with fullName={}', 'Expect 400 Bad Request (Current app throws TypeError 500)', async () => {
    const user = await makeUser();
    const token = s.createToken(user);
    const r = await s.request('PATCH', '/api/auth/profile', { fullName: { nested: 'obj' } }, token);
    s.assert.equal(r.status, 400, 'Expected 400 Bad Request for object fullName, got ' + r.status);
    return { status: r.status };
  });

  await s.caseRun('PROFILE-VALIDATION-NAME-NONSTRING-ARRAY', 'Send array for fullName', 'PATCH /profile with fullName=["a"]', 'Expect 400 Bad Request (Current app throws TypeError 500)', async () => {
    const user = await makeUser();
    const token = s.createToken(user);
    const r = await s.request('PATCH', '/api/auth/profile', { fullName: ['a', 'b'] }, token);
    s.assert.equal(r.status, 400, 'Expected 400 Bad Request for array fullName, got ' + r.status);
    return { status: r.status };
  });

  await s.caseRun('PROFILE-VALIDATION-PHONE-NULL', 'Send null for phone field', 'PATCH /profile with phone=null', 'Expect 400 or 200 (Current app does null.trim() -> 500 TypeError)', async () => {
    const user = await makeUser({ phone: '0912345678' });
    const token = s.createToken(user);
    const r = await s.request('PATCH', '/api/auth/profile', { phone: null }, token);
    // In code: phone !== undefined is true -> null.trim() crashes with 500 TypeError!
    s.assert.notEqual(r.status, 500, 'App crashed with 500 TypeError on phone: null');
    return { status: r.status };
  });

  await s.caseRun('PROFILE-VALIDATION-PHONE-NUMBER', 'Send number for phone field', 'PATCH /profile with phone=987654321', 'Expect 400 Bad Request (Current app throws phone.trim TypeError 500)', async () => {
    const user = await makeUser();
    const token = s.createToken(user);
    const r = await s.request('PATCH', '/api/auth/profile', { phone: 987654321 }, token);
    s.assert.equal(r.status, 400, 'Expected 400 Bad Request for numeric phone, got ' + r.status);
    return { status: r.status };
  });

  await s.caseRun('PROFILE-VALIDATION-PHONE-BOOLEAN', 'Send boolean for phone field', 'PATCH /profile with phone=true', 'Expect 400 Bad Request (Current app throws phone.trim TypeError 500)', async () => {
    const user = await makeUser();
    const token = s.createToken(user);
    const r = await s.request('PATCH', '/api/auth/profile', { phone: true }, token);
    s.assert.equal(r.status, 400, 'Expected 400 Bad Request for boolean phone, got ' + r.status);
    return { status: r.status };
  });

  await s.caseRun('PROFILE-VALIDATION-PHONE-OBJECT', 'Send object for phone field', 'PATCH /profile with phone={}', 'Expect 400 Bad Request (Current app throws phone.trim TypeError 500)', async () => {
    const user = await makeUser();
    const token = s.createToken(user);
    const r = await s.request('PATCH', '/api/auth/profile', { phone: { num: '09' } }, token);
    s.assert.equal(r.status, 400, 'Expected 400 Bad Request for object phone, got ' + r.status);
    return { status: r.status };
  });

  await s.caseRun('PROFILE-VALIDATION-PHONE-ARRAY', 'Send array for phone field', 'PATCH /profile with phone=["091"]', 'Expect 400 Bad Request (Current app throws phone.trim TypeError 500)', async () => {
    const user = await makeUser();
    const token = s.createToken(user);
    const r = await s.request('PATCH', '/api/auth/profile', { phone: ['0912', '0934'] }, token);
    s.assert.equal(r.status, 400, 'Expected 400 Bad Request for array phone, got ' + r.status);
    return { status: r.status };
  });

  await s.caseRun('PROFILE-VALIDATION-BODY-ARRAY', 'Send top-level JSON array as body', 'PATCH /profile with [1,2,3]', 'Expect 400 Bad Request or safe rejection', async () => {
    const user = await makeUser();
    const token = s.createToken(user);
    const r = await s.request('PATCH', '/api/auth/profile', '[1, 2, 3]', token);
    // When body is an array: { fullName, phone } = [1,2,3] -> undefined. Treated as empty body.
    s.assert.ok([200, 400].includes(r.status));
    return { status: r.status };
  });

  await s.caseRun('PROFILE-VALIDATION-NO-PARTIAL-WRITE-ON-ERROR', 'No partial write when request throws error during processing', 'PATCH /profile with fullName="Tên Mới" and phone=null', 'DB is not partially updated with fullName when phone crashes', async () => {
    const user = await makeUser({ fullName: 'Tên Ban Đầu Gốc', phone: '0900000000' });
    const token = s.createToken(user);
    // Sending valid fullName and invalid phone (phone: null)
    const r = await s.request('PATCH', '/api/auth/profile', { fullName: 'Tên Mới Một', phone: null }, token);
    // Since phone.trim() throws before user.save(), DB must still have original fullName!
    const inDb = await s.User.findById(user._id);
    s.assert.equal(inDb.fullName, 'Tên Ban Đầu Gốc', 'Partial write occurred: fullName was updated despite error!');
    return { status: r.status, partialWritePrevented: inDb.fullName === 'Tên Ban Đầu Gốc' };
  });

  // ==========================================
  // PART G: Authentication on PATCH /profile
  // ==========================================
  await s.caseRun('PROFILE-AUTH-MISSING-TOKEN', 'PATCH /profile without token', 'PATCH /profile without Authorization', '401 Unauthorized SESSION_INVALID', async () => {
    const r = await s.request('PATCH', '/api/auth/profile', { fullName: 'No Token' }, undefined);
    s.assert.equal(r.status, 401);
    s.assert.equal(r.data.code, 'SESSION_INVALID');
    return { status: r.status, code: r.data.code };
  });

  await s.caseRun('PROFILE-AUTH-INVALID-TOKEN', 'PATCH /profile with invalid token', 'PATCH /profile with forged JWT', '401 Unauthorized SESSION_INVALID', async () => {
    const r = await s.request('PATCH', '/api/auth/profile', { fullName: 'Bad Token' }, 'fake.jwt.token');
    s.assert.equal(r.status, 401);
    s.assert.equal(r.data.code, 'SESSION_INVALID');
    return { status: r.status, code: r.data.code };
  });

  await s.caseRun('PROFILE-AUTH-EXPIRED-TOKEN', 'PATCH /profile with expired token', 'PATCH /profile with expired JWT', '401 Unauthorized SESSION_INVALID', async () => {
    const user = await makeUser();
    const expiredToken = s.jwt.sign({ id: user._id.toString(), role: user.role, authVersion: 0 }, s.secret, { expiresIn: '-10s' });
    const r = await s.request('PATCH', '/api/auth/profile', { fullName: 'Expired' }, expiredToken);
    s.assert.equal(r.status, 401);
    s.assert.equal(r.data.code, 'SESSION_INVALID');
    return { status: r.status, code: r.data.code };
  });

  await s.caseRun('PROFILE-AUTH-LOCKED-USER', 'PATCH /profile from locked user', 'PATCH /profile when user.isActive is false', '403 Forbidden ACCOUNT_LOCKED', async () => {
    const user = await makeUser({ isActive: false });
    const token = s.createToken(user);
    const r = await s.request('PATCH', '/api/auth/profile', { fullName: 'Locked' }, token);
    s.assert.equal(r.status, 403);
    s.assert.equal(r.data.code, 'ACCOUNT_LOCKED');
    return { status: r.status, code: r.data.code };
  });

  await s.caseRun('PROFILE-AUTH-REVOKED-VERSION', 'PATCH /profile with revoked authVersion', 'PATCH /profile with old version token', '401 Unauthorized SESSION_INVALID', async () => {
    const user = await makeUser({ authVersion: 3 });
    const staleToken = s.createToken(user, { authVersion: 2 });
    const r = await s.request('PATCH', '/api/auth/profile', { fullName: 'Revoked' }, staleToken);
    s.assert.equal(r.status, 401);
    s.assert.equal(r.data.code, 'SESSION_INVALID');
    return { status: r.status, code: r.data.code };
  });

  // ==========================================
  // PART H: Avatar / Upload Mechanics
  // ==========================================
  await s.caseRun('PROFILE-AVATAR-VALID-UPLOAD', 'Valid image file upload via FormData', 'PATCH /profile with avatar blob', '200 OK, Cloudinary upload called, avatar URL saved in DB', async () => {
    const user = await makeUser({ avatar: '' });
    const token = s.createToken(user);

    const fd = new FormData();
    fd.append('fullName', 'Ảnh Mới');
    fd.append('avatar', new Blob([Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==','base64')], { type: 'image/png' }), 'avatar.png');

    const r = await s.request('PATCH', '/api/auth/profile', fd, token, true);
    s.assert.equal(r.status, 200);
    s.assert.equal(r.data.success, true);
    s.assert.ok(r.data.data.user.avatar.includes('cloudinary'));

    const inDb = await s.User.findById(user._id);
    s.assert.ok(inDb.avatar.includes('cloudinary'));
    s.assert.equal(s.cloudinaryUploadCalls.length >= 1, true);
    return { status: r.status, savedAvatar: inDb.avatar, uploadCalls: s.cloudinaryUploadCalls.length };
  });

  await s.caseRun('PROFILE-AVATAR-REPLACE-OLD', 'Upload new avatar when user already has old Cloudinary avatar', 'PATCH /profile with new avatar', '200 OK, deleteImageByPublicId invoked with old publicId', async () => {
    const user = await makeUser({ avatar: 'https://res.cloudinary.com/synthetic/image/upload/v1/nongtro-ai/avatars/old-avatar-123.jpg' });
    const token = s.createToken(user);

    const fd = new FormData();
    fd.append('avatar', new Blob([Buffer.from('second-image-data')], { type: 'image/jpeg' }), 'new-avatar.jpg');

    const initialDeletes = s.cloudinaryDeleteCalls.length;
    const r = await s.request('PATCH', '/api/auth/profile', fd, token, true);
    s.assert.equal(r.status, 200);

    s.assert.equal(s.cloudinaryDeleteCalls.length, initialDeletes + 1);
    const lastDelete = s.cloudinaryDeleteCalls.at(-1);
    s.assert.equal(lastDelete.publicId, 'nongtro-ai/avatars/old-avatar-123');
    return { status: r.status, oldPublicIdDeleted: lastDelete.publicId };
  });

  await s.caseRun('PROFILE-AVATAR-STORAGE-ERROR', 'Simulate Cloudinary storage error', 'PATCH /profile with failing upload', 'Transfers to error middleware, DB avatar remains safe', async () => {
    const user = await makeUser({ avatar: 'https://existing-safe-avatar.png' });
    const token = s.createToken(user);
    s.cloudinaryMode = 'failure';

    const fd = new FormData();
    fd.append('avatar', new Blob([Buffer.from('bad-image')], { type: 'image/png' }), 'avatar.png');

    const r = await s.request('PATCH', '/api/auth/profile', fd, token, true);
    s.assert.equal(r.status, 500);
    s.assert.equal(r.data.success, false);

    const inDb = await s.User.findById(user._id);
    s.assert.equal(inDb.avatar, 'https://existing-safe-avatar.png');
    return { status: r.status, safeAvatarRetained: inDb.avatar };
  });

  await s.caseRun('PROFILE-AVATAR-NON-IMAGE-FILE', 'Upload non-image file (.txt script)', 'PATCH /profile with text/plain file', 'Observation: Multer accepts without fileFilter restriction', async () => {
    const user = await makeUser();
    const token = s.createToken(user);

    const fd = new FormData();
    fd.append('avatar', new Blob([Buffer.from('echo "malicious script"')], { type: 'text/plain' }), 'script.sh');

    const r = await s.request('PATCH', '/api/auth/profile', fd, token, true);
    // Observation: Backend multer has no fileFilter; file is accepted and passed to uploadImageBuffer.
    return { status: r.status, acceptedByMulter: r.status === 200 };
  });

  await s.caseRun('PROFILE-AVATAR-NO-FILE-TEXT-ONLY', 'Multipart form submission without file attached', 'PATCH /profile multipart with only text fields', '200 OK, avatar in DB remains unchanged', async () => {
    const user = await makeUser({ fullName: 'Tên Text', avatar: 'https://kept-avatar.jpg' });
    const token = s.createToken(user);

    const fd = new FormData();
    fd.append('fullName', 'Tên Mới Text');
    fd.append('phone', '0933333333');

    const r = await s.request('PATCH', '/api/auth/profile', fd, token, true);
    s.assert.equal(r.status, 200);

    const inDb = await s.User.findById(user._id);
    s.assert.equal(inDb.avatar, 'https://kept-avatar.jpg');
    s.assert.equal(inDb.fullName, 'Tên Mới Text');
    return { status: r.status, avatarUntouched: inDb.avatar === 'https://kept-avatar.jpg' };
  });

  // ==========================================
  // PART I: Concurrency & Database Error
  // ==========================================
  await s.caseRun('PROFILE-CONCURRENT-UPDATES', 'Two concurrent profile updates on same user', 'Dispatch two PATCH requests simultaneously', 'Both complete, final state is valid', async () => {
    const user = await makeUser({ fullName: 'Ban Đầu', phone: '0900' });
    const token = s.createToken(user);

    const [r1, r2] = await Promise.all([
      s.request('PATCH', '/api/auth/profile', { fullName: 'Tên Cạnh Tranh 1' }, token),
      s.request('PATCH', '/api/auth/profile', { fullName: 'Tên Cạnh Tranh 2', phone: '0999888777' }, token)
    ]);

    s.assert.ok([200, 400, 500].includes(r1.status));
    s.assert.ok([200, 400, 500].includes(r2.status));

    const inDb = await s.User.findById(user._id);
    s.assert.ok(['Tên Cạnh Tranh 1', 'Tên Cạnh Tranh 2'].includes(inDb.fullName));
    return { r1Status: r1.status, r2Status: r2.status, finalFullName: inDb.fullName, finalPhone: inDb.phone };
  });

  await s.caseRun('PROFILE-DB-SAVE-FAILURE', 'Simulate database update failure using Mongo failCommand', 'PATCH /profile with failCommand enabled', '500 Server Error without exposing stack trace', async () => {
    const user = await makeUser();
    const token = s.createToken(user);

    // Configure 1-time failCommand on update
    await s.mongoose.connection.db.admin().command({
      configureFailPoint: 'failCommand',
      mode: { times: 1 },
      data: { failCommands: ['update'], errorCode: 2 }
    });

    const r = await s.request('PATCH', '/api/auth/profile', { fullName: 'Sẽ Thất Bại' }, token);
    s.assert.equal(r.status, 500);
    s.assert.equal(r.data.success, false);
    // Stack trace must not be exposed to user
    s.assert.equal(r.data.stack, undefined);
    return { status: r.status, message: r.data.message, stackExposed: !!r.data.stack };
  });
};
