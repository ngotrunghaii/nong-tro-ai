'use strict';
const s = require('../independent-codex/session.cjs'), h = require('../independent-codex/browser-helpers.cjs');
module.exports = async () => {
  // These two payloads used to crash the admin page; it must now report the problem and recover.
  for (const legacy of ['integration', 'mock']) await s.caseRun('QA01-ADMIN-BAD-DATA-' + legacy.toUpperCase(), 'admin dashboard answers 200 with the historical malformed payload, then recovers', 'Real admin login; check the error message, press Thử lại while still malformed, then after recovery', 'No crash; error message and working retry; valid figures shown after recovery', async () => {
    const message = 'Không tải được tổng quan quản trị.', figures = { 'Tổng người dùng': '3', 'Đang hoạt động': '2', 'Bị khóa': '1', 'Khu canh tác': '0' };
    s.freshWindow(); const options = { legacy }, p = await h.newPage(options); try {
      const heading = p.page.getByRole('heading', { name: 'Tổng quan quản trị', exact: true });
      const requests = () => p.logs.filter(l => l.path === '/api/admin/dashboard').map(l => l.fixture);
      const failed = async () => {
        await p.page.getByText(message, { exact: true }).waitFor();
        s.assert.equal(await heading.count(), 0);
        s.assert.ok(!(await p.page.locator('body').innerText()).includes('Đã xảy ra sự cố hiển thị'));
        for (const title of Object.keys(figures)) s.assert.equal(await p.page.locator('main').getByText(title, { exact: true }).count(), 0);
      };
      const retry = async () => {
        const before = requests().length;
        await p.page.getByRole('button', { name: 'Thử lại', exact: true }).click();
        await s.qr('@playwright/test').expect.poll(() => requests().length).toBe(before + 1);
      };
      await h.fill(p, 'admin@codex-qa.invalid'); await p.page.locator('button[type="submit"]').click(); await h.wait(p, '/admin');
      await failed(); s.assert.ok(requests().length > 0 && requests().every(f => f === legacy));
      await retry(); await failed();
      options.legacy = undefined; await retry(); await heading.waitFor();
      s.assert.equal(requests().at(-1), 'contract');
      const shown = {};
      for (const title of Object.keys(figures)) shown[title] = await p.page.locator('main').getByText(title, { exact: true }).locator('xpath=following-sibling::h3').innerText();
      s.assert.deepEqual(shown, figures);
      s.assert.equal(await p.page.getByText(message, { exact: true }).count(), 0);
      s.assert.equal(new URL(p.page.url()).pathname, '/admin');
      s.assert.deepEqual(p.pageerrors, []); s.assert.ok(!p.consoleErrors.some(e => e.includes('TypeError')));
      return { message, requests: requests(), shown, pageerrors: p.pageerrors };
    } finally { await h.finish(p); }
  });
  for (const kind of ['integration', 'mock']) await s.caseRun('QA01-FIXED-' + kind.toUpperCase(), 'execute repaired existing fixture under guarded QA setup', 'Login; check heading, root/reload, ErrorBoundary and console', 'Correct destination and healthy admin screen', async () => {
    s.freshWindow();
    const p = await h.newPage(), front = 'http://127.0.0.1:' + s.frontendPort, back = 'http://127.0.0.1:' + s.backendPort;
    try {
      let manager;
      if (kind === 'integration') {
        const { IntegrationNetworkManager } = require('../browser/fixtures/integrationNetwork.js');
        manager = new IntegrationNetworkManager(p.page, s.backendPort, { frontendOrigin: front });
        await manager.setupRouting();
      } else {
        const { MockApiManager } = require('../browser/fixtures/mockApi.js');
        manager = new MockApiManager(p.page, { frontendOrigin: front, apiOrigin: back });
        await manager.setupNetworkIsolation(); manager.setMockLoginAdmin();
      }
      await h.fill(p, 'admin@codex-qa.invalid'); await p.page.locator('button[type="submit"]').click();
      for (const mode of ['login', 'reload', 'root']) {
        if (mode === 'reload') await p.page.reload();
        if (mode === 'root') await h.goto(p, '/');
        await h.wait(p, '/admin');
        await p.page.getByRole('heading', { name: 'Tổng quan quản trị', exact: true }).waitFor();
        s.assert.ok(!(await p.page.locator('body').innerText()).includes('Đã xảy ra sự cố hiển thị'));
      }
      // An unknown prefix endpoint must be blocked by the fixture, not mocked200.
      p.expectedBlocks = true;
      const unknown = await p.page.evaluate(async () => {
        const { default: api } = await import('/src/services/apiClient.js');
        try { await api.get('/admin/not-declared'); return 'accepted'; } catch { return 'blocked'; }
      });
      s.assert.equal(unknown, 'blocked'); s.assert.equal(manager.unexpectedBlockedRequests.length, 1);
      return { fixture: kind, headingPresent: true, errorBoundaryPresent: false, pageerrors: p.pageerrors, unknownEndpoint: unknown, blocked: manager.unexpectedBlockedRequests };
    } finally { await h.finish(p); }
  });
  // Retain the successful independent physical-click latch check.
  await s.caseRun('QA03-PENDING-LATCH', 'real login held by latch', 'Four physical clicks before response release', 'Exactly1 request; disabled loading button; healthy farmer destination', async () => {
    s.freshWindow(); let release; const gate = new Promise(r => release = r), p = await h.newPage({ gate });
    try {
      await h.fill(p); const button = p.page.locator('button[type="submit"]'); await button.click();
      await p.page.waitForFunction(() => document.querySelector('button[type="submit"]').disabled);
      const box = await button.boundingBox();
      for (let i = 0; i < 3; i++) await p.page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
      const before = { requests: p.logs.filter(l => l.path === '/api/auth/login').length, disabled: !await button.isEnabled() };
      s.assert.equal(before.requests, 1); s.assert.equal(before.disabled, true);
      release(); await h.wait(p, '/overview'); await p.page.getByRole('heading', { name: /Tổng quan.*canh tác hôm nay/ }).waitFor();
      s.assert.equal(p.logs.filter(l => l.path === '/api/auth/login').length, 1);
      return { physicalClicks: 4, before, requestsAfterRelease: 1, errorsSwallowed: false };
    } finally { release(); await h.finish(p); }
  });
};
