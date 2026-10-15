'use strict';
// Reuse the independently audited guards/setup without overwriting old evidence.
require('./safety.cjs');
const s = require('../independent-codex/session.cjs');
// Each attempt keeps its own checkpoint, screenshots and final JSON, including FAIL.
s.work = s.path.join(__dirname, 'runtime', 'attempt-' + s.realNow());
s.fs.mkdirSync(s.path.join(s.work, 'runtime'), { recursive: true });
s.fs.writeFileSync(s.path.join(s.work, 'vite-child.cjs'), "require('../../vite-child.cjs');\n", { flag: 'wx' });
const h = require('../independent-codex/browser-helpers.cjs');
// Finish the preparation page boot before seeding; otherwise its pending
// effect also reads the injected token and contaminates restore request counts.
h.seed = async (p, token, user) => {
  await h.goto(p, '/login');
  await s.qr('@playwright/test').expect.poll(async () => (await h.snapshot(p)).context?.isLoading).toBe(false);
  await p.page.evaluate(({ token, user }) => {
    localStorage.setItem('nong_tro_ai_token', token);
    localStorage.setItem('nong_tro_ai_user', typeof user === 'string' ? user : JSON.stringify(user));
  }, { token, user });
};
const originalFinish = h.finish;
h.finish = async p => {
  const body = await p.page.locator('body').innerText();
  const renderErrors = p.consoleErrors.filter(e => /TypeError|ReferenceError|Cannot read|error occurred|ErrorBoundary/.test(e));
  const expectedLegacy = s.current?.id.startsWith('QA01-LEGACY-CONTROL');
  await originalFinish(p);
  if (!expectedLegacy) {
    s.assert.ok(!body.includes('Đã xảy ra sự cố hiển thị'));
    s.assert.deepEqual(p.pageerrors, []);
    s.assert.deepEqual(renderErrors, []);
  }
};
process.once('SIGINT', () => { s.cancelled = true; s.browser?.close().catch(() => {}); });
(async () => {
  try {
    await require('../independent-codex/backend.cjs')();
    await require('./policy.cjs')(process.argv.includes('--before'));
    if (process.argv.includes('--before')) return;
    await require('../login-fix/validation.cjs')();
    await require('../login-fix/api-cases.cjs')();
    await require('../login-fix/middleware.cjs')();
    await require('../independent-codex/frontend.cjs')();
    await require('../independent-codex/browser-safety.cjs')();
    await require('../login-fix/sessions.cjs')();
    await require('../login-fix/fixtures.cjs')();
    await require('../independent-codex/login-ui-cases.cjs')();
    await require('../login-fix/faults.cjs')();
    await require('../independent-codex/rate-cases.cjs')();
    await require('./db-protect.cjs')();
    await require('./error-edges.cjs')();
    await s.caseRun('SAFETY-FINAL', 'audited QA guards, isolated MongoDB', 'Compare denied probes and allowed ports', 'No unplanned sensitive reads or backend connections', async () => {
      const expected = s.audit.expectedDenied;
      s.assert.equal(s.audit.fileDenied.length, expected.files);
      s.assert.equal(s.audit.tcpDenied.length, expected.tcp);
      s.assert.equal(s.audit.dnsDenied.length, expected.dns);
      s.assert.equal(s.audit.tlsDenied, expected.tls);
      return { selfChecks: s.audit.selfChecks, allowedPorts: [...s.ports], environment: s.audit.environment, deniedOnlyDeliberateProbes: true };
    });
  } catch (e) {
    s.results.push({ id: 'ENVIRONMENT', status: 'BLOCKED', actual: { message: e.message, stack: e.stack } });
    console.error(e.stack);
  } finally {
    if (s.browser) await s.browser.close();
    if (s.frontendChild && !s.frontendChild.killed) {
      const stopped = new Promise(resolve => s.frontendChild.once('exit', resolve));
      if (s.frontendChild.connected) s.frontendChild.send('shutdown');
      await stopped;
    }
    if (s.server) await new Promise(resolve => s.server.close(resolve));
    await s.mongoose.disconnect();
    if (s.mongo) await s.mongo.stop();
    Date.now = s.realNow;
    const evidence = { date: new Date(s.realNow()).toISOString(), timezone: 'Asia/Saigon', results: s.results, apiEvidence: s.apiEvidence, browserEvidence: s.browserEvidence, audit: s.audit,
      limitations: ['Original routers/controllers/middleware, not full app.js', 'Ancillary dashboard/weather contract mocks; business behavior not tested',
      'JavaScript guards/context routing do not prove OS/native/background network isolation', 'Rate expiry uses Date.now offset; no wall-clock15-minute wait'] };
    const file = s.path.join(s.work, 'runtime/results-' + s.realNow() + '.json');
    s.fs.writeFileSync(file, JSON.stringify(evidence, null, 2) + '\n', { flag: 'wx' });
    const counts = {};
    for (const r of s.results) counts[r.status] = (counts[r.status] || 0) + 1;
    console.log('RESULTS ' + JSON.stringify({ counts, file }));
    process.exitCode = s.results.some(r => r.status !== 'PASS') ? 1 : 0;
  }
})();
