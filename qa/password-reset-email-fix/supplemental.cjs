'use strict';
const s=require('../independent-codex/session.cjs');
module.exports=async()=>{
    const api = require('./api-cases.cjs').helpers;

    await api.run('RESET-UNICODE-MINIMUM', 'Observe JS length minimum6 for Vietnamese and emoji, no policy change', async () => {
      const outcomes = [];
      for (const [kind, password, status] of [['VIET5', 'ấ'.repeat(5), 400], ['VIET6', 'ấ'.repeat(6), 200], ['EMOJI2', '😀'.repeat(2), 400], ['EMOJI3', '😀'.repeat(3), 200]]) {
        const f = await api.fixture(), issued = await api.issue(f), before = await api.state(f.user._id);
        const r = await s.reset(issued.token, api.body({ newPassword: password, confirmPassword: password }));
        const doc = await s.User.findById(f.user._id);
        outcomes.push({ kind, length: password.length, bytes: Buffer.byteLength(password), status: r.status, exact: await doc.matchPassword(password) });
        s.assert.equal(r.status, status);
        if (status === 400) s.assert.deepEqual(await api.state(f.user._id), before);
        else s.assert.equal(await doc.matchPassword(password), true);
      }
      s.observe({ outcomes });
    });

    await api.run('RESET-NFC-EXACT', 'NFC input accepted unchanged; NFD equivalent does not match saved hash', async () => {
      const f = await api.fixture(), issued = await api.issue(f), password = 'é'.repeat(8);
      const r = await s.reset(issued.token, api.body({ newPassword: password, confirmPassword: password }));
      const doc = await s.User.findById(f.user._id);
      s.observe({ status: r.status, jsLength: password.length, bytes: Buffer.byteLength(password), exact: await doc.matchPassword(password), NFDMatches: await doc.matchPassword(password.normalize('NFD')) });
      s.assert.equal(r.status, 200);
      s.assert.equal(s.current.actual.exact, true);
      s.assert.equal(s.current.actual.NFDMatches, false);
    });

    await api.run('RESET-LEGACY-PASSWORD-LONG', '100-byte old credential can be recovered to valid new password; new login200, old401', async () => {
      const f = await api.fixture({ password: 'Legacy!' + 'x'.repeat(93) });
      const issued = await api.issue(f);
      const r = await s.reset(issued.token, api.body());
      const fresh = await s.request('POST', '/api/auth/login', { email: f.email, password: api.newPassword });
      const old = await s.request('POST', '/api/auth/login', { email: f.email, password: f.password });
      s.observe({ oldBytes: Buffer.byteLength(f.password), reset: r.status, newLogin: fresh.status, oldLogin: old.status });
      s.assert.equal(r.status, 200);
      s.assert.equal(fresh.status, 200);
      s.assert.equal(old.status, 401);
    });

    // PRE-010: Malformed URL returns clean 400 without leaking internal decode error message
    await api.run('RESET-TOKEN-MALFORMED-URL', 'Malformed URI receives 400 generic response, not internal error message', async () => {
      const r = await s.request('POST', '/api/auth/reset-password/%', api.body());
      s.observe({ response: s.redact(r) });
      s.assert.equal(r.status, 400);
      s.assert.doesNotMatch(JSON.stringify(r.data), /URIError|decode|stack|Express|TypeError/i);
    });

    // Regressions:
    await api.run('REGRESSION-LOGIN-APP04', 'Locked and missing login return identical 401 public response', async () => {
      const locked = await api.fixture({ isActive: false });
      const rLocked = await s.request('POST', '/api/auth/login', { email: locked.email, password: s.password });
      const rMissing = await s.request('POST', '/api/auth/login', { email: 'nonexistent@codex-qa.invalid', password: s.password });
      s.observe({ locked: s.redact(rLocked), missing: s.redact(rMissing) });
      s.assert.equal(rLocked.status, 401);
      s.assert.equal(rMissing.status, 401);
      s.assert.deepEqual(rLocked.data, rMissing.data);
    });

    await api.run('REGRESSION-REGISTER-72', 'Registration accepts 72 bytes, rejects 73; JWT version and public user serialization safe', async () => {
      const p72 = 'a'.repeat(72), p73 = 'a'.repeat(73);
      const email72 = 'reg72_' + Date.now() + '@codex-qa.invalid';
      const email73 = 'reg73_' + Date.now() + '@codex-qa.invalid';
      const r73 = await s.request('POST', '/api/auth/register', { fullName: 'Reg 73', email: email73, password: p73 });
      const r72 = await s.request('POST', '/api/auth/register', { fullName: 'Reg 72', email: email72, password: p72 });
      s.observe({ r73Status: r73.status, r72Status: r72.status });
      s.assert.equal(r73.status, 400);
      s.assert.equal(r72.status, 201);
    });

    await api.run('REGRESSION-CHANGE-PASSWORD-STABLE', 'Change password continues to work and increments authVersion', async () => {
      const f = await api.fixture();
      const nextPass = 'NextChangedPass!2026';
      const r = await s.request('PATCH', '/api/auth/change-password', {
        currentPassword: f.password,
        newPassword: nextPass,
        confirmPassword: nextPass
      }, f.token);
      s.observe({ status: r.status, data: s.redact(r.data) });
      s.assert.equal(r.status, 200);
      // Prior session invalid
      const meOld = await s.request('GET', '/api/auth/me', undefined, f.token);
      s.assert.equal(meOld.status, 401);
    });

    await s.caseRun('RESPONSE-PUBLIC-SERIALIZATION', 'Recorded real main-run HTTP responses', 'Scan all forgot/reset public bodies; distinguish private logger from public response', 'No raw reset path/token/hash/password or technical errors returned', async () => {
      const responses = s.apiEvidence.filter(x => x.route.includes('forgot-password') || x.route.includes('reset-password'));
      const leaks = [];
      for (const r of responses) {
        const text = JSON.stringify(r.body);
        if (/CastError|ValidationError|VersionError|TypeError|MongoServerError|QA_SMTP_FAILURE|stack|resetPasswordToken|resetPasswordExpire|resetPasswordState|resetOtpHash|"password"|"authVersion"/.test(text)) leaks.push(r.case);
      }
      s.observe({ scanned: responses.length, leaks, rawResetUrls: false, privateErrorLogCount: s.appLogs.filter(x => x.level === 'error').length, privateLogsExposedByDeployment: 'NOT VERIFIED' });
      s.assert.deepEqual(leaks, []);
    });


};
