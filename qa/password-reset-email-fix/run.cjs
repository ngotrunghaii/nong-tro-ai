const rgDir = 'C:\\Program Files\\Microsoft Visual Studio\\18\\Community\\Common7\\IDE\\CopilotCli';
if (process.env.PATH && !process.env.PATH.includes(rgDir)) process.env.PATH = rgDir + ';' + process.env.PATH;
require('./safety.cjs');
require('../diagnosis-check/smtp-preload.cjs'); // Nodemailer 10 ESM: native loopback SMTP, real sendMail.
const s = require('../independent-codex/session.cjs');
s.work=s.path.join(__dirname,'runtime','attempt-'+s.realNow());
s.fs.mkdirSync(s.path.join(s.work,'runtime'),{recursive:true});
s.fs.writeFileSync(s.path.join(s.work,'vite-child.cjs'),"require('../../vite-child.cjs');\n",{flag:'wx'});
s.qaTokens = new Set();
const dest=s.path.join(s.work,'runtime');
s.fs.mkdirSync(s.path.join(s.work, 'runtime'), { recursive: true });
s.fs.mkdirSync(s.path.join(dest, 'screenshots'), { recursive: true });

s.redact = value => JSON.parse(JSON.stringify(value, (key, v) => {
  if (/^(token|password|newPassword|confirmPassword|resetPasswordToken|resetOtpHash)$/i.test(key)) return '[synthetic value redacted]';
  if (typeof v === 'string') {
    for (const token of s.qaTokens) v = v.replaceAll(token, '[qa-reset-token]');
  }
  return v;
}));

s.caseRun = async (id, condition, steps, expected, fn) => {
  const entry = { id, condition, steps, expected, status: 'NOT RUN', actual: null };
  s.results.push(entry);
  s.current = entry;
  try {
    const value = await fn();
    entry.actual = value ?? entry.actual;
    entry.status = 'PASS';
  } catch (error) {
    entry.status = error.code === 'QA_BLOCKED' ? 'BLOCKED' : 'FAIL';
    entry.assertion = s.redact(error.message);
  }
  console.log(id + ' ' + entry.status + ' ' + JSON.stringify(s.redact(entry.actual ?? entry.assertion)));
  s.fs.writeFileSync(s.path.join(dest, 'CHECKPOINT_LAN_1.json'), JSON.stringify(s.redact({
    results: s.results,
    apiEvidence: s.apiEvidence,
    browserEvidence: s.browserEvidence,
    mailAttempts: s.mailAttempts,
    applicationLogs: s.appLogs,
    audit: s.audit
  }), null, 2) + '\n');
  s.current = null;
};

(async () => {
  const started = new Date().toISOString();
  try {
    await require('./backend.cjs')();require('./additional.cjs').install();require('./policy.cjs').install();
    if(!process.argv.includes('--own-session')&&!process.argv.includes('--policy')) {
    await require('./api-cases.cjs')();
    await require('./supplemental.cjs')();
    await require('./additional.cjs').api();
    await require('./policy.cjs').extraApi();
    }
    if(process.argv.includes('--policy')) {await require('./policy.cjs').locked();await require('./policy.cjs').extraApi();}
    await require('../independent-codex/frontend.cjs')();
    // FRONTEND_URL stays the HTTPS QA origin: loopback HTTP origins disable reset mail in production mode.
    if(!process.argv.includes('--own-session')&&!process.argv.includes('--policy')) {
      await require('./browser-cases.cjs')();
      await require('./additional.cjs').browser();
    }
    if(!process.argv.includes('--own-session')) {if(process.argv.includes('--policy'))await require('./policy.cjs').inplace();await require('./policy.cjs').extraBrowser();}
    if(!process.argv.includes('--policy')) await require('./own-session.cjs')();
    await s.caseRun('SAFETY-BROWSER-DENY', 'Clean default-deny context', 'Try undeclared API, real-service port, external origin and synthetic nonexistent key', 'Four requests blocked before forwarding, no environment filename probed', async () => {
      const p = await require('../independent-codex/browser-routing.cjs')({ safetyProbe: true });
      await p.page.goto('http://127.0.0.1:' + s.frontendPort + '/login');
      const urls = [
        'http://127.0.0.1:' + s.backendPort + '/api/undeclared',
        'http://127.0.0.1:5000/api/auth/forgot-password',
        'https://qa-probe.invalid/',
        'http://127.0.0.1:' + s.frontendPort + '/nonexistent-qa-probe.key'
      ];
      const outcomes = await p.page.evaluate(async urls => Promise.all(urls.map(async url => {
        try { await fetch(url); return 'allowed'; } catch { return 'blocked'; }
      })), urls);
      s.observe({ outcomes, blocked: p.blocked });
      await p.context.close();
      s.assert.deepEqual(outcomes, Array(4).fill('blocked'));
      s.assert.equal(p.blocked.length, 4);
    });
    await require('../registration-fix/audit.cjs')();
  } catch (error) {
    s.results.push({ id: 'ENVIRONMENT', status: 'BLOCKED', assertion: s.redact(error.message) });
    console.error(error.stack);
  } finally {
    if (s.browser) await s.browser.close();
    if (s.frontendChild && !s.frontendChild.killed) {
      const stop = new Promise(r => s.frontendChild.once('exit', r));
      if (s.frontendChild.connected) s.frontendChild.send('shutdown');
      await stop;
    }
    if (s.server) await new Promise(r => s.server.close(r));
    await s.mongoose.disconnect();
    if (s.mongo) await s.mongo.stop();
    Date.now = s.realNow;
    const counts = { PASS: 0, FAIL: 0, BLOCKED: 0, 'NOT RUN': 0, 'NOT APPLICABLE':0 };
    for (const r of s.results) counts[r.status]++;
    const evidence = s.redact({
      date:new Date(s.realNow()).toISOString(),
      timezone: 'Asia/Saigon',
      started,
      finished: new Date().toISOString(),
      performedBy:'Codex isolated HEAD selection',
      counts,
      results: s.results,
      apiEvidence: s.apiEvidence,
      browserEvidence: s.browserEvidence,
      mailAttempts: s.mailAttempts,
      applicationLogs: s.appLogs,
      audit: s.audit,
      mailTransportCalls: s.mailTransportCalls,
      limitations: [
        'Original auth router/controller/User/emailService/JWT/protect/error middleware; QA adapter rather than full app.js',
        s.realSmtp ? 'Actual Nodemailer ESM sendMail + native authenticated SMTP loopback; no real email/provider/TLS delivery' : 'Legacy explicit memory-only email transport fixture',
        'Chromium headless/dev Vite/viewport emulation; no physical mobile, other browsers, screen reader or OS packet capture',
        'Date.now controlled for JWT/expiry/rate windows only; no system clock changes'
      ]
    });
    s.fs.writeFileSync(s.path.join(dest,'results-'+s.realNow()+'.json'), JSON.stringify(evidence, null, 2) + '\n');
    console.log('RESET_RESULTS '+JSON.stringify({counts,uniqueIds:new Set(s.results.map(r=>r.id)).size,work:s.work}));
    process.exitCode = counts.FAIL || counts.BLOCKED ? 1 : 0;
  }
})();
