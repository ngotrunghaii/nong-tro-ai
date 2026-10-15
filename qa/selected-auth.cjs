'use strict';
require('./registration-fix/safety.cjs');
const s = require('./independent-codex/session.cjs');
const h = require('./independent-codex/browser-helpers.cjs');
require('./cultivation-area-supp-fix/browser-observer.cjs').installStrictFinish(s, h);
s.work = s.path.join(__dirname, 'cultivation-area-supp-fix');
const name = process.argv[2] || 'auth-selected-' + s.realNow() + '.json';
if (s.path.basename(name) !== name) throw Error('Output must be a basename');
const out = s.path.join(s.work, 'runtime', name);
if (s.fs.existsSync(out)) throw Error('Preserve previous result');
const retry = new Set((process.argv[3] || '').split(',').filter(Boolean));
const relevant = id => /^LOGIN-(FARMER|ADMIN)$|^TOKEN-|^ADMIN-BOUNDARY$|^RESPONSE-LOGIN-ME$|^APP02-|^APP03-|^UI-LOGIN-RELOAD-|^UI-MISSING-|^UI-EMAIL-FORMAT$/.test(id);
const caseRun = s.caseRun;
s.caseRun = async (id, ...args) => { if (relevant(id) && (!retry.size || retry.has(id))) return caseRun(id, ...args); };
h.seed = async (p, token, user) => {
  await h.goto(p, '/login');
  await s.qr('@playwright/test').expect.poll(async () => (await h.snapshot(p)).context?.isLoading).toBe(false);
  await p.page.evaluate(({ token, user }) => {
    localStorage.setItem('nong_tro_ai_token', token);
    localStorage.setItem('nong_tro_ai_user', typeof user === 'string' ? user : JSON.stringify(user));
  }, { token, user });
};
(async () => {
  try {
    await require('./independent-codex/backend.cjs')();
    // Fixture setup uses real login; it is repeated independently for filtered rechecks.
    s.farmerToken = (await s.login()).token;
    s.adminToken = (await s.login('admin@codex-qa.invalid')).token;
    await require('./login-fix/api-cases.cjs')();
    await require('./cultivation-area-supp-fix/frontend.cjs')(false);
    await require('./login-fix/sessions.cjs')();
    await require('./independent-codex/login-ui-cases.cjs')();
  } catch (e) {
    s.results.push({ id: 'ENVIRONMENT', status: 'BLOCKED', assertion: String(e.stack || e.message) });
    console.error(e);
  } finally {
    if (s.browser) await s.browser.close();
    if (s.frontendChild && !s.frontendChild.killed) {
      const stopped = new Promise(r => s.frontendChild.once('exit', r));
      if (s.frontendChild.connected) s.frontendChild.send('shutdown');
      await stopped;
    }
    if (s.server) await new Promise(r => s.server.close(r));
    await s.mongoose.disconnect();
    if (s.mongo) await s.mongo.stop();
    Date.now = s.realNow;
    const counts = { PASS: 0, FAIL: 0, BLOCKED: 0, 'NOT RUN': 0 };
    for (const r of s.results) counts[r.status]++;
    s.fs.mkdirSync(s.path.dirname(out), { recursive: true });
    s.fs.writeFileSync(out, JSON.stringify(s.redact({ counts, results: s.results,
      apiEvidence: s.apiEvidence, browserEvidence: s.browserEvidence, audit: s.audit }), null, 2), { flag: 'wx' });
    console.log('SELECTED_AUTH ' + JSON.stringify({ counts, out }));
    if (s.results.some(r => r.status !== 'PASS')) process.exitCode = 1;
  }
})();
