'use strict';
const s = require('../independent-codex/session.cjs');

module.exports = async () => {
  const makeUser = (attrs = {}) => s.createTestUser(attrs);

// Valid 1x1 decodable image buffers verified in Chromium
const validPngBuffer = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const validJpegBuffer = Buffer.from('/9j/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAX/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAABgf/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwCQAMJk/9k=', 'base64');
const validWebpBuffer = Buffer.from('UklGRiQAAABXRUJQVlA4IBgAAAAwAQCdASoBAAEAAwA0JaQAA3AA/vuUAAA=', 'base64');

  const fakeMimeBuffer = Buffer.from('console.log("malicious fake text script");\n'.repeat(10), 'utf8');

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

  await s.caseRun('ME-LOCKED-USER', 'User account with isActive=false', 'GET /api/auth/me for inactive user', '403 Forbidden ACCOUNT_LOCKED', async () => {
    const user = await makeUser({ isActive: false });
    const token = s.createToken(user);
    const r = await s.request('GET', '/api/auth/me', undefined, token);
    s.assert.equal(r.status, 403);
    s.assert.equal(r.data.code, 'ACCOUNT_LOCKED');
    return { status: r.status, code: r.data.code };
  });

  await s.caseRun('ME-REVOKED-VERSION', 'JWT with older authVersion after password reset', 'GET /api/auth/me with authVersion=0 when user in DB has authVersion=1', '401 Unauthorized SESSION_INVALID', async () => {
    const user = await makeUser({ authVersion: 1 });
    const staleToken = s.createToken(user, { authVersion: 0 });
    const r = await s.request('GET', '/api/auth/me', undefined, staleToken);
    s.assert.equal(r.status, 401);
    s.assert.equal(r.data.code, 'SESSION_INVALID');
    return { status: r.status, code: r.data.code };
  });

  // ==========================================
  // PART B: PATCH /api/auth/profile - Standard Flow
  // ==========================================
  await s.caseRun('PROFILE-UPDATE-FULLNAME-ONLY', 'Update only fullName via JSON', 'PATCH /profile { fullName: "Họ Tên Mới" }', '200 OK, fullName updated, phone preserved', async () => {
    const user = await makeUser({ fullName: 'Tên Cũ', phone: '0987654321' });
    const token = s.createToken(user);
    const r = await s.request('PATCH', '/api/auth/profile', { fullName: 'Họ Tên Mới' }, token);
    s.assert.equal(r.status, 200);
    s.assert.equal(r.data.success, true);
    s.assert.equal(r.data.data.user.fullName, 'Họ Tên Mới');
    s.assert.equal(r.data.data.user.phone, '0987654321');
    const inDb = await s.User.findById(user._id);
    s.assert.equal(inDb.fullName, 'Họ Tên Mới');
    s.assert.equal(inDb.phone, '0987654321');
    return { status: r.status, fullName: inDb.fullName, phone: inDb.phone };
  });

  await s.caseRun('PROFILE-UPDATE-PHONE-ONLY', 'Update only phone via JSON', 'PATCH /profile { phone: "0911223344" }', '200 OK, phone updated, fullName preserved', async () => {
    const user = await makeUser({ fullName: 'Giữ Tên Này', phone: '0987654321' });
    const token = s.createToken(user);
    const r = await s.request('PATCH', '/api/auth/profile', { phone: '0911223344' }, token);
    s.assert.equal(r.status, 200);
    s.assert.equal(r.data.data.user.phone, '0911223344');
    s.assert.equal(r.data.data.user.fullName, 'Giữ Tên Này');
    const inDb = await s.User.findById(user._id);
    s.assert.equal(inDb.phone, '0911223344');
    s.assert.equal(inDb.fullName, 'Giữ Tên Này');
    return { status: r.status, phone: inDb.phone, fullName: inDb.fullName };
  });

  await s.caseRun('PROFILE-UPDATE-BOTH-FIELDS', 'Update both fullName and phone simultaneously', 'PATCH /profile { fullName: "Cả Hai Mới", phone: "0999888777" }', '200 OK, both updated in single atomic write', async () => {
    const user = await makeUser();
    const token = s.createToken(user);
    const r = await s.request('PATCH', '/api/auth/profile', { fullName: 'Cả Hai Mới', phone: '0999888777' }, token);
    s.assert.equal(r.status, 200);
    const inDb = await s.User.findById(user._id);
    s.assert.equal(inDb.fullName, 'Cả Hai Mới');
    s.assert.equal(inDb.phone, '0999888777');
    return { status: r.status, fullName: inDb.fullName, phone: inDb.phone };
  });

  await s.caseRun('PROFILE-TRIM-WHITESPACE-INPUTS', 'Inputs with leading and trailing whitespaces', 'PATCH /profile with "   Trần Văn Trim   " and "  0912345678  "', '200 OK, trimmed strings saved in DB', async () => {
    const user = await makeUser();
    const token = s.createToken(user);
    const r = await s.request('PATCH', '/api/auth/profile', { fullName: '   Trần Văn Trim   ', phone: '  0912345678  ' }, token);
    s.assert.equal(r.status, 200);
    const inDb = await s.User.findById(user._id);
    s.assert.equal(inDb.fullName, 'Trần Văn Trim');
    s.assert.equal(inDb.phone, '0912345678');
    return { status: r.status, fullName: inDb.fullName, phone: inDb.phone };
  });

  await s.caseRun('PROFILE-PHONE-CLEAR-EMPTY-STRING', 'Send phone="" to clear phone number', 'PATCH /profile with phone=""', '200 OK, phone is cleared to "" in DB', async () => {
    const user = await makeUser({ phone: '0987654321' });
    const token = s.createToken(user);
    const r = await s.request('PATCH', '/api/auth/profile', { phone: '' }, token);
    s.assert.equal(r.status, 200);
    const inDb = await s.User.findById(user._id);
    s.assert.equal(inDb.phone, '');
    return { status: r.status, phoneCleared: inDb.phone === '' };
  });

  await s.caseRun('PROFILE-PHONE-CLEAR-WHITESPACE', 'Send phone="   " to clear phone number', 'PATCH /profile with phone="   "', '200 OK, phone is cleared to "" in DB', async () => {
    const user = await makeUser({ phone: '0987654321' });
    const token = s.createToken(user);
    const r = await s.request('PATCH', '/api/auth/profile', { phone: '   ' }, token);
    s.assert.equal(r.status, 200);
    const inDb = await s.User.findById(user._id);
    s.assert.equal(inDb.phone, '');
    return { status: r.status, phoneCleared: inDb.phone === '' };
  });

  await s.caseRun('PROFILE-BODY-EMPTY-OBJECT', 'Send empty object {}', 'PATCH /profile with {}', '200 OK, user document unchanged', async () => {
    const user = await makeUser({ fullName: 'Nguyễn Không Đổi', phone: '0912333444' });
    const token = s.createToken(user);
    const r = await s.request('PATCH', '/api/auth/profile', {}, token);
    s.assert.equal(r.status, 200);
    const inDb = await s.User.findById(user._id);
    s.assert.equal(inDb.fullName, 'Nguyễn Không Đổi');
    s.assert.equal(inDb.phone, '0912333444');
    return { status: r.status, unchanged: true };
  });

  // ==========================================
  // PART C: Data Robustness & UTF-8
  // ==========================================
  await s.caseRun('PROFILE-UNICODE-VIETNAMESE', 'Full Vietnamese tonal diacritics', 'PATCH /profile with fullName="Lê Hoàng Đỗ Hải Triều"', '200 OK, UTF-8 tonal characters preserved verbatim', async () => {
    const user = await makeUser();
    const token = s.createToken(user);
    const r = await s.request('PATCH', '/api/auth/profile', { fullName: 'Lê Hoàng Đỗ Hải Triều' }, token);
    s.assert.equal(r.status, 200);
    const inDb = await s.User.findById(user._id);
    s.assert.equal(inDb.fullName, 'Lê Hoàng Đỗ Hải Triều');
    return { status: r.status, fullName: inDb.fullName };
  });

  await s.caseRun('PROFILE-SPECIAL-CHARACTERS', 'Quotes, hyphens, parentheses in input', 'PATCH /profile with fullName="Nguyễn-Phan O\'Connor (Bác Ba)"', '200 OK, special chars preserved safely', async () => {
    const user = await makeUser();
    const token = s.createToken(user);
    const r = await s.request('PATCH', '/api/auth/profile', { fullName: "Nguyễn-Phan O'Connor (Bác Ba)" }, token);
    s.assert.equal(r.status, 200);
    const inDb = await s.User.findById(user._id);
    s.assert.equal(inDb.fullName, "Nguyễn-Phan O'Connor (Bác Ba)");
    return { status: r.status, fullName: inDb.fullName };
  });

  await s.caseRun('PROFILE-NEWLINES-IN-INPUTS', 'Input containing newline characters', 'PATCH /profile with "Tên Dòng 1\\nTên Dòng 2"', '200 OK, stored with newline preserved safely', async () => {
    const user = await makeUser();
    const token = s.createToken(user);
    const r = await s.request('PATCH', '/api/auth/profile', { fullName: 'Tên Dòng 1\nTên Dòng 2' }, token);
    s.assert.equal(r.status, 200);
    const inDb = await s.User.findById(user._id);
    s.assert.equal(inDb.fullName, 'Tên Dòng 1\nTên Dòng 2');
    return { status: r.status, fullName: inDb.fullName };
  });

  await s.caseRun('PROFILE-SAFE-LONG-INPUTS', 'Safe boundary length name (300 chars)', 'PATCH /profile with 300 characters string', '200 OK, accepted and stored without truncating', async () => {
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

    const loginOld = await s.request('POST', '/api/auth/login', { email: originalEmail, password: s.password });
    s.assert.equal(loginOld.status, 200);

    const loginNew = await s.request('POST', '/api/auth/login', { email: 'attempted-new@codex-qa.invalid', password: s.password });
    s.assert.equal(loginNew.status, 401);

    return { status: r.status, emailUnchanged: inDb.email === originalEmail, oldLoginWorks: loginOld.status === 200 };
  });

  // ==========================================
  // PART F: Validation & Error Handling (Fixed PRF-001, PRF-002, PRF-003)
  // ==========================================
  await s.caseRun('PROFILE-VALIDATION-NAME-WHITESPACE', 'Send whitespace-only fullName "   "', 'PATCH /profile with fullName="   "', 'Controller rejects empty trimmed fullName, returns 400 Bad Request', async () => {
    const user = await makeUser({ fullName: 'Tên Ban Đầu' });
    const token = s.createToken(user);
    const r = await s.request('PATCH', '/api/auth/profile', { fullName: '   ' }, token);
    s.assert.equal(r.status, 400);
    s.assert.equal(r.data.success, false);
    const inDb = await s.User.findById(user._id);
    s.assert.equal(inDb.fullName, 'Tên Ban Đầu');
    return { status: r.status, message: r.data.message, rollback: inDb.fullName === 'Tên Ban Đầu' };
  });

  await s.caseRun('PROFILE-VALIDATION-NAME-EMPTY', 'Send empty string fullName ""', 'PATCH /profile with fullName=""', 'Controller returns 400 Bad Request Vui lòng nhập họ tên', async () => {
    const user = await makeUser({ fullName: 'Tên Cũ Giữ Lại' });
    const token = s.createToken(user);
    const r = await s.request('PATCH', '/api/auth/profile', { fullName: '' }, token);
    s.assert.equal(r.status, 400);
    s.assert.equal(r.data.success, false);
    const inDb = await s.User.findById(user._id);
    s.assert.equal(inDb.fullName, 'Tên Cũ Giữ Lại');
    return { status: r.status, message: r.data.message };
  });

  await s.caseRun('PROFILE-VALIDATION-NAME-NONSTRING-NUMBER', 'Send non-string number for fullName', 'PATCH /profile with fullName=12345', '400 Bad Request with friendly message', async () => {
    const user = await makeUser();
    const token = s.createToken(user);
    const r = await s.request('PATCH', '/api/auth/profile', { fullName: 12345 }, token);
    s.assert.equal(r.status, 400);
    s.assert.equal(r.data.success, false);
    return { status: r.status, message: r.data.message };
  });

  await s.caseRun('PROFILE-VALIDATION-NAME-NONSTRING-BOOLEAN', 'Send non-string boolean for fullName', 'PATCH /profile with fullName=true', '400 Bad Request with friendly message', async () => {
    const user = await makeUser();
    const token = s.createToken(user);
    const r = await s.request('PATCH', '/api/auth/profile', { fullName: true }, token);
    s.assert.equal(r.status, 400);
    s.assert.equal(r.data.success, false);
    return { status: r.status, message: r.data.message };
  });

  await s.caseRun('PROFILE-VALIDATION-NAME-NONSTRING-OBJECT', 'Send object for fullName', 'PATCH /profile with fullName={}', '400 Bad Request with friendly message', async () => {
    const user = await makeUser();
    const token = s.createToken(user);
    const r = await s.request('PATCH', '/api/auth/profile', { fullName: { nested: 'obj' } }, token);
    s.assert.equal(r.status, 400);
    s.assert.equal(r.data.success, false);
    return { status: r.status, message: r.data.message };
  });

  await s.caseRun('PROFILE-VALIDATION-NAME-NONSTRING-ARRAY', 'Send array for fullName', 'PATCH /profile with fullName=["Alice", "Bob"]', '400 Bad Request with friendly message', async () => {
    const user = await makeUser();
    const token = s.createToken(user);
    const r = await s.request('PATCH', '/api/auth/profile', { fullName: ['Alice', 'Bob'] }, token);
    s.assert.equal(r.status, 400);
    s.assert.equal(r.data.success, false);
    return { status: r.status, message: r.data.message };
  });

  await s.caseRun('PROFILE-VALIDATION-PHONE-NULL', 'Send phone: null (PRF-001)', 'PATCH /profile with phone: null', '400 Bad Request without throwing TypeError / 500', async () => {
    const user = await makeUser({ phone: '0987654321' });
    const token = s.createToken(user);
    const r = await s.request('PATCH', '/api/auth/profile', { phone: null }, token);
    s.assert.equal(r.status, 400);
    s.assert.equal(r.data.success, false);
    const inDb = await s.User.findById(user._id);
    s.assert.equal(inDb.phone, '0987654321');
    return { status: r.status, message: r.data.message, phonePreserved: inDb.phone };
  });

  await s.caseRun('PROFILE-VALIDATION-PHONE-NUMBER', 'Send number for phone', 'PATCH /profile with phone: 987654321', '400 Bad Request', async () => {
    const user = await makeUser();
    const token = s.createToken(user);
    const r = await s.request('PATCH', '/api/auth/profile', { phone: 987654321 }, token);
    s.assert.equal(r.status, 400);
    s.assert.equal(r.data.success, false);
    return { status: r.status, message: r.data.message };
  });

  await s.caseRun('PROFILE-VALIDATION-PHONE-BOOLEAN', 'Send boolean for phone', 'PATCH /profile with phone: true', '400 Bad Request', async () => {
    const user = await makeUser();
    const token = s.createToken(user);
    const r = await s.request('PATCH', '/api/auth/profile', { phone: true }, token);
    s.assert.equal(r.status, 400);
    s.assert.equal(r.data.success, false);
    return { status: r.status, message: r.data.message };
  });

  await s.caseRun('PROFILE-VALIDATION-PHONE-OBJECT', 'Send object for phone', 'PATCH /profile with phone: {}', '400 Bad Request', async () => {
    const user = await makeUser();
    const token = s.createToken(user);
    const r = await s.request('PATCH', '/api/auth/profile', { phone: {} }, token);
    s.assert.equal(r.status, 400);
    s.assert.equal(r.data.success, false);
    return { status: r.status, message: r.data.message };
  });

  await s.caseRun('PROFILE-VALIDATION-PHONE-ARRAY', 'Send array for phone', 'PATCH /profile with phone: []', '400 Bad Request', async () => {
    const user = await makeUser();
    const token = s.createToken(user);
    const r = await s.request('PATCH', '/api/auth/profile', { phone: [] }, token);
    s.assert.equal(r.status, 400);
    s.assert.equal(r.data.success, false);
    return { status: r.status, message: r.data.message };
  });

  await s.caseRun('PROFILE-VALIDATION-BODY-ARRAY', 'Send JSON array as request body', 'PATCH /profile with [1, 2, 3]', '400 Bad Request', async () => {
    const user = await makeUser();
    const token = s.createToken(user);
    const r = await s.request('PATCH', '/api/auth/profile', [1, 2, 3], token);
    s.assert.equal(r.status, 400);
    s.assert.equal(r.data.success, false);
    return { status: r.status, message: r.data.message };
  });

  await s.caseRun('PROFILE-VALIDATION-BODY-SCALAR', 'Send JSON scalar string as request body', 'PATCH /profile with "just a scalar string"', '400 Bad Request', async () => {
    const user = await makeUser();
    const token = s.createToken(user);
    const r = await s.request('PATCH', '/api/auth/profile', '"just a scalar string"', token);
    s.assert.equal(r.status, 400);
    s.assert.equal(r.data.success, false);
    return { status: r.status, message: r.data.message };
  });

  await s.caseRun('PROFILE-VALIDATION-NO-PARTIAL-WRITE-ON-ERROR', 'Validation failure must not perform partial write to DB', 'PATCH /profile with { fullName: "Họ Tên Thử Nghiệm", phone: null }', 'Returns 400, neither fullName nor phone modified in DB', async () => {
    const user = await makeUser({ fullName: 'Tên Gốc', phone: '0900000000' });
    const token = s.createToken(user);
    const r = await s.request('PATCH', '/api/auth/profile', { fullName: 'Họ Tên Thử Nghiệm', phone: null }, token);
    s.assert.equal(r.status, 400);
    const inDb = await s.User.findById(user._id);
    s.assert.equal(inDb.fullName, 'Tên Gốc');
    s.assert.equal(inDb.phone, '0900000000');
    return { status: r.status, fullNameUnchanged: inDb.fullName, phoneUnchanged: inDb.phone };
  });

  // ==========================================
  // PART G: Authentication on PATCH /profile
  // ==========================================
  await s.caseRun('PROFILE-AUTH-MISSING-TOKEN', 'No token provided on PATCH /profile', 'PATCH /profile without token', '401 Unauthorized SESSION_INVALID', async () => {
    const r = await s.request('PATCH', '/api/auth/profile', { fullName: 'Không Token' }, undefined);
    s.assert.equal(r.status, 401);
    s.assert.equal(r.data.code, 'SESSION_INVALID');
    return { status: r.status, code: r.data.code };
  });

  await s.caseRun('PROFILE-AUTH-INVALID-TOKEN', 'Bad token provided on PATCH /profile', 'PATCH /profile with invalid signature token', '401 Unauthorized SESSION_INVALID', async () => {
    const r = await s.request('PATCH', '/api/auth/profile', { fullName: 'Token Sai' }, 'bad.token.signature');
    s.assert.equal(r.status, 401);
    s.assert.equal(r.data.code, 'SESSION_INVALID');
    return { status: r.status, code: r.data.code };
  });

  await s.caseRun('PROFILE-AUTH-EXPIRED-TOKEN', 'Expired token provided on PATCH /profile', 'PATCH /profile with expired token', '401 Unauthorized SESSION_INVALID', async () => {
    const user = await makeUser();
    const expiredToken = s.jwt.sign({ id: user._id.toString(), role: user.role, authVersion: 0 }, s.secret, { expiresIn: '-10s' });
    const r = await s.request('PATCH', '/api/auth/profile', { fullName: 'Token Hết Hạn' }, expiredToken);
    s.assert.equal(r.status, 401);
    s.assert.equal(r.data.code, 'SESSION_INVALID');
    return { status: r.status, code: r.data.code };
  });

  await s.caseRun('PROFILE-AUTH-LOCKED-USER', 'Inactive user on PATCH /profile', 'PATCH /profile for user with isActive=false', '403 Forbidden ACCOUNT_LOCKED', async () => {
    const user = await makeUser({ isActive: false });
    const token = s.createToken(user);
    const r = await s.request('PATCH', '/api/auth/profile', { fullName: 'Tài Khoản Khóa' }, token);
    s.assert.equal(r.status, 403);
    s.assert.equal(r.data.code, 'ACCOUNT_LOCKED');
    return { status: r.status, code: r.data.code };
  });

  await s.caseRun('PROFILE-AUTH-REVOKED-VERSION', 'Stale authVersion on PATCH /profile', 'PATCH /profile with revoked session token', '401 Unauthorized SESSION_INVALID', async () => {
    const user = await makeUser({ authVersion: 2 });
    const staleToken = s.createToken(user, { authVersion: 1 });
    const r = await s.request('PATCH', '/api/auth/profile', { fullName: 'Phiên Cũ' }, staleToken);
    s.assert.equal(r.status, 401);
    s.assert.equal(r.data.code, 'SESSION_INVALID');
    return { status: r.status, code: r.data.code };
  });

  // ==========================================
  // PART H: Avatar & Multipart Upload Flow (Fixed PRF-006)
  // ==========================================
  await s.caseRun('PROFILE-AVATAR-VALID-JPEG', 'Upload valid JPEG image', 'PATCH /profile multipart with JPEG magic bytes', '200 OK, Cloudinary upload triggered and URL saved', async () => {
    const user = await makeUser();
    const token = s.createToken(user);

    const fd = new FormData();
    fd.append('fullName', 'Ảnh JPEG Hợp Lệ');
    fd.append('avatar', new Blob([validJpegBuffer], { type: 'image/jpeg' }), 'avatar.jpg');

    const r = await s.request('PATCH', '/api/auth/profile', fd, token, true);
    s.assert.equal(r.status, 200);
    s.assert.equal(r.data.success, true);
    s.assert.ok(r.data.data.user.avatar.includes('cloudinary'));

    const inDb = await s.User.findById(user._id);
    s.assert.equal(inDb.avatar, r.data.data.user.avatar);
    s.assert.equal(inDb.fullName, 'Ảnh JPEG Hợp Lệ');
    return { status: r.status, avatarUrl: inDb.avatar };
  });

  await s.caseRun('PROFILE-AVATAR-VALID-PNG', 'Upload valid PNG image', 'PATCH /profile multipart with PNG magic bytes', '200 OK, Cloudinary upload triggered and URL saved', async () => {
    const user = await makeUser();
    const token = s.createToken(user);

    const fd = new FormData();
    fd.append('fullName', 'Ảnh PNG Hợp Lệ');
    fd.append('avatar', new Blob([validPngBuffer], { type: 'image/png' }), 'avatar.png');

    const r = await s.request('PATCH', '/api/auth/profile', fd, token, true);
    s.assert.equal(r.status, 200);
    s.assert.equal(r.data.success, true);

    const inDb = await s.User.findById(user._id);
    s.assert.ok(inDb.avatar.includes('cloudinary'));
    return { status: r.status, avatarUrl: inDb.avatar };
  });

  await s.caseRun('PROFILE-AVATAR-VALID-WEBP', 'Upload valid WebP image', 'PATCH /profile multipart with WebP magic bytes', '200 OK, Cloudinary upload triggered and URL saved', async () => {
    const user = await makeUser();
    const token = s.createToken(user);

    const fd = new FormData();
    fd.append('fullName', 'Ảnh WebP Hợp Lệ');
    fd.append('avatar', new Blob([validWebpBuffer], { type: 'image/webp' }), 'avatar.webp');

    const r = await s.request('PATCH', '/api/auth/profile', fd, token, true);
    s.assert.equal(r.status, 200);
    s.assert.equal(r.data.success, true);

    const inDb = await s.User.findById(user._id);
    s.assert.ok(inDb.avatar.includes('cloudinary'));
    return { status: r.status, avatarUrl: inDb.avatar };
  });

  await s.caseRun('PROFILE-AVATAR-REPLACE-OLD', 'Upload new avatar replaces old Cloudinary avatar', 'PATCH /profile with new avatar when user already has old Cloudinary avatar', '200 OK, old publicId deleted after DB commit', async () => {
    const oldAvatar = 'https://res.cloudinary.com/synthetic/image/upload/v1234/nongtro-ai/avatars/old-public-id.png';
    const user = await makeUser({ avatar: oldAvatar });
    const token = s.createToken(user);

    const fd = new FormData();
    fd.append('avatar', new Blob([validPngBuffer], { type: 'image/png' }), 'new-avatar.png');

    const preDeletions = s.cloudinaryDeleteCalls.length;
    const r = await s.request('PATCH', '/api/auth/profile', fd, token, true);
    s.assert.equal(r.status, 200);

    const inDb = await s.User.findById(user._id);
    s.assert.notEqual(inDb.avatar, oldAvatar);
    s.assert.equal(s.cloudinaryDeleteCalls.length, preDeletions + 1);
    s.assert.equal(s.cloudinaryDeleteCalls[preDeletions].publicId, 'nongtro-ai/avatars/old-public-id');

    return { status: r.status, oldDeleted: true, newAvatar: inDb.avatar };
  });

  await s.caseRun('PROFILE-AVATAR-STORAGE-ERROR', 'Cloudinary upload stream failure', 'Simulate Cloudinary storage error during upload', '500 error returned, old avatar preserved in DB', async () => {
    const oldAvatar = 'https://res.cloudinary.com/synthetic/image/upload/v1234/nongtro-ai/avatars/preserved.png';
    const user = await makeUser({ avatar: oldAvatar });
    const token = s.createToken(user);

    s.cloudinaryMode = 'failure';
    const fd = new FormData();
    fd.append('avatar', new Blob([validPngBuffer], { type: 'image/png' }), 'fail.png');

    const r = await s.request('PATCH', '/api/auth/profile', fd, token, true);
    s.assert.equal(r.status, 500);

    const inDb = await s.User.findById(user._id);
    s.assert.equal(inDb.avatar, oldAvatar);
    return { status: r.status, oldAvatarIntact: inDb.avatar === oldAvatar };
  });

  await s.caseRun('PROFILE-AVATAR-NON-IMAGE-FILE', 'Upload text file disguised as avatar', 'PATCH /profile multipart with text/plain mime', 'Rejected by Multer fileFilter with 400 Bad Request', async () => {
    const user = await makeUser();
    const token = s.createToken(user);

    const fd = new FormData();
    fd.append('fullName', 'Tên Thử File Txt');
    fd.append('avatar', new Blob(['console.log("hello world");'], { type: 'text/plain' }), 'script.txt');

    const r = await s.request('PATCH', '/api/auth/profile', fd, token, true);
    s.assert.equal(r.status, 400);
    s.assert.equal(r.data.success, false);
    s.assert.ok(r.data.message.includes('Định dạng tệp không được hỗ trợ'));
    return { status: r.status, message: r.data.message };
  });

  await s.caseRun('PROFILE-AVATAR-FAKE-MIME', 'Upload text file disguised with image/png MIME', 'PATCH /profile multipart with image/png mime but fake text bytes', 'Rejected by magic bytes check with 400 Bad Request', async () => {
    const user = await makeUser();
    const token = s.createToken(user);

    const fd = new FormData();
    fd.append('fullName', 'Tên Thử Fake Mime');
    fd.append('avatar', new Blob([fakeMimeBuffer], { type: 'image/png' }), 'fake.png');

    const r = await s.request('PATCH', '/api/auth/profile', fd, token, true);
    s.assert.equal(r.status, 400);
    s.assert.equal(r.data.success, false);
    s.assert.ok(r.data.message.includes('Định dạng tệp ảnh không hợp lệ hoặc bị hỏng'));
    return { status: r.status, message: r.data.message };
  });

  await s.caseRun('PROFILE-AVATAR-OVERSIZED', 'Upload avatar exceeding 5 MiB (5.242.880 byte) limit', 'PATCH /profile multipart with 6MB image file', 'Rejected by Multer fileSize limit with 400 Bad Request', async () => {
    const user = await makeUser();
    const token = s.createToken(user);

    const largeBuffer = Buffer.alloc(6 * 1024 * 1024, 0xFF);
    const fd = new FormData();
    fd.append('avatar', new Blob([largeBuffer], { type: 'image/jpeg' }), 'large.jpg');

    const r = await s.request('PATCH', '/api/auth/profile', fd, token, true);
    s.assert.equal(r.status, 400);
    s.assert.equal(r.data.success, false);
    s.assert.ok(r.data.message.includes('Kích thước ảnh không được vượt quá 5 MiB (5.242.880 byte)'));
    return { status: r.status, message: r.data.message };
  });

  await s.caseRun('PROFILE-AVATAR-NO-FILE-TEXT-ONLY', 'Multipart form with text fields only, no avatar file attached', 'PATCH /profile multipart with fullName and phone only', '200 OK, text fields updated, old avatar preserved', async () => {
    const oldAvatar = 'https://res.cloudinary.com/synthetic/image/upload/v1234/nongtro-ai/avatars/keep-this.png';
    const user = await makeUser({ fullName: 'Tên Multipart Cũ', avatar: oldAvatar });
    const token = s.createToken(user);

    const fd = new FormData();
    fd.append('fullName', 'Tên Multipart Mới');
    fd.append('phone', '0933445566');

    const r = await s.request('PATCH', '/api/auth/profile', fd, token, true);
    s.assert.equal(r.status, 200);

    const inDb = await s.User.findById(user._id);
    s.assert.equal(inDb.fullName, 'Tên Multipart Mới');
    s.assert.equal(inDb.phone, '0933445566');
    s.assert.equal(inDb.avatar, oldAvatar);
    return { status: r.status, avatarPreserved: inDb.avatar === oldAvatar };
  });

  await s.caseRun('PROFILE-AVATAR-DB-SAVE-FAIL-ROLLBACK', 'DB save failure after successful Cloudinary upload cleans up new image', 'PATCH /profile with real Mongo write error', '500 returned, newly uploaded image deleted, old DB avatar intact', async () => {
    const oldAvatar = 'https://res.cloudinary.com/synthetic/image/upload/v1234/nongtro-ai/avatars/old-safe.png';
    const user = await makeUser({ avatar: oldAvatar });
    const token = s.createToken(user);

    // Real Mongo failCommand at the atomic profile write
    const preDeletions = s.cloudinaryDeleteCalls.length;
    const fd = new FormData();
    fd.append('avatar', new Blob([validPngBuffer], { type: 'image/png' }), 'rollback-test.png');

    await s.mongoose.connection.db.admin().command({configureFailPoint:'failCommand',mode:{times:1},data:{failCommands:['findAndModify'],errorCode:2}});
    let r;
    try { r = await s.request('PATCH', '/api/auth/profile', fd, token, true);
    } finally { await s.mongoose.connection.db.admin().command({configureFailPoint:'failCommand',mode:'off'}); }

    s.assert.equal(r.status, 500);

    // Verify cleanup was invoked for the new image
    s.assert.equal(s.cloudinaryDeleteCalls.length, preDeletions + 1);

    const inDb = await s.User.findById(user._id);
    s.assert.equal(inDb.avatar, oldAvatar);
    return { status: r.status, newImageRolledBack: true, oldAvatarPreserved: inDb.avatar === oldAvatar };
  });

  // ==========================================
  // PART I: Concurrency & Database Error Handling
  // ==========================================
  await s.caseRun('PROFILE-CONCURRENT-UPDATES', 'Two concurrent profile update requests', 'Run two PATCH requests in parallel for same user', 'Both requests complete safely; final state is consistent', async () => {
    const user = await makeUser({ fullName: 'Gốc' });
    const token = s.createToken(user);

    const [r1, r2] = await Promise.all([
      s.request('PATCH', '/api/auth/profile', { fullName: 'Cập Nhật A' }, token),
      s.request('PATCH', '/api/auth/profile', { fullName: 'Cập Nhật B' }, token)
    ]);

    s.assert.ok([200, 400, 409].includes(r1.status));
    s.assert.ok([200, 400, 409].includes(r2.status));

    const inDb = await s.User.findById(user._id);
    s.assert.ok(['Cập Nhật A', 'Cập Nhật B'].includes(inDb.fullName));
    return { r1Status: r1.status, r2Status: r2.status, finalName: inDb.fullName };
  });

  await s.caseRun('PROFILE-DB-SAVE-FAILURE', 'Database connection / write error during user.save()', 'Fail actual findAndModify using failCommand', '500 Internal Server Error without leaking internal stack trace', async () => {
    const user = await makeUser();
    const token = s.createToken(user);

    await s.mongoose.connection.db.admin().command({configureFailPoint:'failCommand',mode:{times:1},data:{failCommands:['findAndModify'],errorCode:2}});
    let r;
    try { r = await s.request('PATCH', '/api/auth/profile', { fullName: 'Ghi Lỗi DB' }, token);
    } finally { await s.mongoose.connection.db.admin().command({configureFailPoint:'failCommand',mode:'off'}); }

    s.assert.equal(r.status, 500);
    s.assert.equal(r.data.success, false);
    s.assert.equal(r.data.message, 'Máy chủ đang gặp sự cố. Vui lòng thử lại sau.');
    s.assert.equal(r.data.stack, undefined);
    return { status: r.status, safeMessage: r.data.message };
  });

  // ==========================================
  // PART J: Targeted Auth Regressions
  // ==========================================
  await s.caseRun('REGRESSION-AUTH-GET-ME', 'Targeted regression: verify GET /me continues to function correctly', 'Call GET /me after profile updates', '200 OK with sanitized user', async () => {
    const user = await makeUser({ fullName: 'Nông Dân Kiểm Tra', phone: '0977889900' });
    const token = s.createToken(user);
    const r = await s.request('GET', '/api/auth/me', undefined, token);
    s.assert.equal(r.status, 200);
    s.assert.equal(r.data.data.user.fullName, 'Nông Dân Kiểm Tra');
    s.assert.equal(r.data.data.user.phone, '0977889900');
    return { status: r.status, regressionPassed: true };
  });

  await s.caseRun('REGRESSION-AUTH-CHANGE-PASSWORD', 'Targeted regression: verify PATCH /change-password endpoint works', 'Call /api/auth/change-password with valid passwords', '200 OK password changed successfully', async () => {
    const user = await makeUser({ password: s.password });
    const token = s.createToken(user);
    const r = await s.request('PATCH', '/api/auth/change-password', {
      currentPassword: s.password,
      newPassword: 'newPassword123!',
      confirmPassword: 'newPassword123!'
    }, token);
    s.assert.equal(r.status, 200);
    s.assert.equal(r.data.success, true);
    return { status: r.status, passwordChanged: true };
  });
};
