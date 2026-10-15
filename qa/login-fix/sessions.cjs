'use strict';
const s = require('../independent-codex/session.cjs'), h = require('../independent-codex/browser-helpers.cjs');
const heading = p => p.page.getByRole('heading', { name: /Tổng quan.*canh tác hôm nay/ });
const contextAction = (p, action, args = []) => p.page.evaluate(({ action, args }) => {
  const stack = [window.__qaFiberRoot?.current];
  while (stack.length) {
    const f = stack.pop(); if (!f) continue;
    const value = f.memoizedProps?.value;
    if (value && typeof value.logout === 'function' && 'isLoading' in value) { value[action](...args); return; }
    if (f.child) stack.push(f.child); if (f.sibling) stack.push(f.sibling);
  }
  throw Error('AuthContext unavailable');
}, { action, args });
const signed = kind => s.jwt.sign({ id: s.accounts.farmer._id.toString(), role: 'farmer' }, kind === 'wrong-signature' ? 'other-qa-key' : s.secret, { expiresIn: kind === 'expired' ? -10 : 3600 });
module.exports = async () => {
  for (const [id, token, user, target] of [
    ['FAKE-TOKEN', 'not-a-valid-jwt', s.user('farmer'), '/login'],
    ['WRONG-SIGNATURE', signed('wrong-signature'), s.user('farmer'), '/login'],
    ['EXPIRED', signed('expired'), s.user('farmer'), '/login'],
    ['USER-OBJECT', s.farmerToken, {}, '/overview'],
    ['USER-ARRAY', s.farmerToken, [], '/overview'],
    ['FORGED-ADMIN-ROLE', s.farmerToken, { ...s.user('farmer'), role: 'admin' }, '/overview'],
    ['BROKEN-JSON', s.farmerToken, '{bad', '/login'],
  ]) await s.caseRun('APP02-' + id, 'fresh context and synthetic storage', 'Open root; application issues /me itself; inspect Context/storage/guard', 'Server farmer role or clean rejected session; no protected render before verification', async () => {
    const p = await h.newPage(); try {
      await h.seed(p, token, user); await h.goto(p, '/'); await h.wait(p, target);
      if (target === '/overview') await heading(p).waitFor();
      const actual = { snapshot: await h.snapshot(p), automaticMe: p.logs.filter(l => l.path === '/api/auth/me'), adminDashboardRequests: p.logs.filter(l => l.path === '/api/admin/dashboard').length };
      s.observe(actual);
      s.assert.equal(actual.adminDashboardRequests, 0);
      s.assert.ok(actual.automaticMe.length <= 2, 'No /me loop, StrictMode may issue2 requests');
      if (id === 'BROKEN-JSON') s.assert.equal(actual.automaticMe.length, 0);
      else s.assert.ok(actual.automaticMe.length > 0);
      if (target === '/overview') {
        s.assert.equal(actual.snapshot.context.user.role, 'farmer'); s.assert.equal(actual.snapshot.user.role, 'farmer');
        s.assert.equal(actual.snapshot.context.user.isActive, true);
      } else {
        s.assert.equal(actual.snapshot.tokenPresent, false); s.assert.equal(actual.snapshot.context.tokenPresent, false);
        s.assert.equal(actual.snapshot.user, null); s.assert.equal(actual.snapshot.context.user, null);
      }
      return actual;
    } finally { await h.finish(p); }
  });

  for (const fault of ['network', 500, 'invalid-response']) await s.caseRun('APP02-ME-RETRY-' + fault, 'explicit /me transport/contract fault', 'Open protected route; observe error; remove fault and click retry', 'No trusted session or protected screen on fault; token retained; retry verifies farmer', async () => {
    const p = await h.newPage();
    const handler = async route => {
      p.logs.push({ path: '/api/auth/me', faultInjection: fault });
      if (fault === 'network') return route.abort('failed');
      return route.fulfill({ status: fault === 500 ? 500 : 200, contentType: 'application/json', body: JSON.stringify(fault === 500 ? { success: false } : { success: true, data: { user: {} } }) });
    };
    try {
      await h.seed(p, s.farmerToken, { ...s.user('farmer'), role: 'admin' });
      await p.context.route('**/api/auth/me', handler); await h.goto(p, '/admin');
      await p.page.getByRole('button', { name: 'Thử lại', exact: true }).waitFor();
      const before = await h.snapshot(p);
      s.assert.equal(before.tokenPresent, true); s.assert.equal(before.context.tokenPresent, false); s.assert.equal(before.context.user, null);
      s.assert.equal(await p.page.getByRole('heading', { name: 'Tổng quan quản trị', exact: true }).count(), 0);
      await p.context.unroute('**/api/auth/me', handler);
      await p.page.getByRole('button', { name: 'Thử lại', exact: true }).click();
      await h.wait(p, '/overview'); await heading(p).waitFor();
      const after = await h.snapshot(p);
      s.assert.equal(after.context.user.role, 'farmer'); s.assert.equal(after.user.role, 'farmer');
      s.assert.ok(p.logs.filter(l => l.path === '/api/auth/me').length <= 3);
      return { fault, before, after, automaticMe: p.logs.filter(l => l.path === '/api/auth/me') };
    } finally { await h.finish(p); }
  });

  for (const action of ['logout', 'new-login']) await s.caseRun('APP02-LATE-ME-' + action.toUpperCase(), 'real /me response captured and held by latch', 'Invalidate pending verification via real Context action, release old response', 'Old response cannot restore or replace session', async () => {
    s.freshWindow(); const admin = action === 'new-login' ? await s.login('admin@codex-qa.invalid') : null;
    let release; const gate = new Promise(r => release = r), p = await h.newPage();
    const pending = [];
    const handler = async route => {
      const r = await s.request('GET', '/api/auth/me', undefined, s.farmerToken);
      const log = { path: '/api/auth/me', applicationTriggered: true, held: true, status: r.status, responded: false };
      pending.push(log);
      await gate;
      await route.fulfill({ status: r.status, contentType: 'application/json', body: JSON.stringify(r.data) });
      log.responded = true;
    };
    try {
      await h.seed(p, s.farmerToken, s.user('farmer'));
      await p.context.route('**/api/auth/me', handler); await h.goto(p, '/');
      await p.page.getByText('Đang xác minh phiên đăng nhập...', { exact: true }).waitFor();
      await s.qr('@playwright/test').expect.poll(() => pending.length).toBeGreaterThan(0);
      s.assert.equal(await p.page.getByRole('heading', { name: /Tổng quan/ }).count(), 0);
      const before = await h.snapshot(p); s.assert.equal(before.context.tokenPresent, false);
      await contextAction(p, action === 'logout' ? 'logout' : 'login', admin ? [admin.user, admin.token] : []);
      await h.wait(p, admin ? '/admin' : '/login');
      release();
      await s.qr('@playwright/test').expect.poll(() => pending.every(l => l.responded)).toBe(true);
      await p.page.waitForTimeout(150);
      const after = await h.snapshot(p);
      s.assert.equal(after.context.tokenPresent, !!admin); s.assert.equal(after.tokenPresent, !!admin);
      if (admin) { s.assert.equal(after.context.user.role, 'admin'); s.assert.equal(after.user.role, 'admin'); }
      else { s.assert.equal(after.context.user, null); s.assert.equal(after.user, null); }
      return { before, after, pending };
    } finally { release(); await h.finish(p); }
  });

  await s.caseRun('APP03-LOCKED-AFTER-LOGIN', 'real farmer login, then lock QA DB user', 'Original apiClient calls /me after lock', 'ACCOUNT_LOCKED403 clears storage/Context, exits protected UI and shows banner', async () => {
    s.freshWindow(); const p = await h.newPage();
    try {
      await h.fill(p); await p.page.locator('button[type="submit"]').click(); await h.wait(p, '/overview'); await heading(p).waitFor();
      await s.User.updateOne({ _id: s.accounts.farmer._id }, { $set: { isActive: false } });
      const response = await h.callMe(p); await h.wait(p, '/login');
      await p.page.getByRole('alert').waitFor();
      const actual = { response, snapshot: await h.snapshot(p), banner: await p.page.getByRole('alert').innerText() };
      s.observe(actual); s.assert.equal(response.status, 403); s.assert.equal(response.body.code, 'ACCOUNT_LOCKED');
      s.assert.equal(actual.snapshot.tokenPresent, false); s.assert.equal(actual.snapshot.context.tokenPresent, false);
      s.assert.equal(actual.snapshot.context.user, null); s.assert.equal(actual.snapshot.user, null);
      s.assert.ok(actual.banner.includes('đã bị khóa')); return actual;
    } finally {
      await s.User.updateOne({ _id: s.accounts.farmer._id }, { $set: { isActive: true } });
      await h.finish(p);
    }
  });

  await s.caseRun('APP03-FORBIDDEN-KEEPS-SESSION', 'valid farmer session', 'Call real admin health, then real /me', 'FORBIDDEN403 keeps farmer session and screen', async () => {
    const p = await h.newPage(); try {
      await h.seed(p, s.farmerToken, s.user('farmer')); await h.goto(p, '/'); await h.wait(p, '/overview'); await heading(p).waitFor();
      const admin = await h.callAdmin(p), me = await h.callMe(p), snapshot = await h.snapshot(p);
      s.assert.equal(admin.status, 403); s.assert.equal(admin.body.code, 'FORBIDDEN'); s.assert.equal(me.status, 200);
      s.assert.equal(snapshot.context.user.role, 'farmer'); s.assert.equal(snapshot.tokenPresent, true); s.assert.equal(snapshot.path, '/overview');
      return { admin, me, snapshot };
    } finally { await h.finish(p); }
  });
};
