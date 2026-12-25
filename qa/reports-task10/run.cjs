'use strict';
require('./safety.cjs');
const s = require('../independent-codex/session.cjs');
const phase = process.argv.find((a) => a.startsWith('--phase='))?.slice(8) || 'before';
s.phase = phase;
s.work = s.path.join(__dirname, 'runtime', phase + '-' + s.realNow());
s.fs.mkdirSync(s.path.join(s.work, 'runtime', 'screenshots'), { recursive: true });
s.fs.mkdirSync(s.path.join(s.work, 'runtime', 'artifacts'), { recursive: true });
s.fs.writeFileSync(
  s.path.join(s.work, 'vite-child.cjs'),
  "require('../../vite-child.cjs');\n"
);

(async () => {
  try {
    await require('./backend.cjs')();
    await require('../independent-codex/frontend.cjs')();
    await require('./suite.cjs')();
  } catch (err) {
    s.results.push({ id: 'TASK10-ENVIRONMENT', status: 'BLOCKED', assertion: err.stack || err.message });
    console.error(err.stack || err.message);
  } finally {
    if (s.browser) await s.browser.close();
    if (s.frontendChild && !s.frontendChild.killed) {
      const p = new Promise((r) => s.frontendChild.once('exit', r));
      s.frontendChild.send('shutdown');
      await p;
    }
    if (s.server) await new Promise((r) => s.server.close(r));
    if (s.mongoose.connection.readyState !== 0) await s.mongoose.disconnect();
    if (s.mongo) await s.mongo.stop();
    Date.now = s.realNow;

    const counts = {};
    for (const r of s.results) counts[r.status] = (counts[r.status] || 0) + 1;
    const out = s.path.join(s.work, 'runtime', 'results.json');
    s.fs.writeFileSync(
      out,
      JSON.stringify(
        s.redact({
          phase,
          counts,
          total: s.results.length,
          results: s.results,
          audit: s.audit,
          limits: [
            'Isolated MongoMemoryServer (loopback only, cached binary); no production DB',
            'Vite dev server with envFile:false, configFile:false; no real .env read',
            'Cloudinary & weather overview mocked; all report, ledger-summary, cultivation-area, season, expense, harvest, farming-log and dashboard APIs real',
            'Chromium headless desktop 1440x900 and mobile 375x812 emulation',
          ],
        }),
        null,
        2
      )
    );
    console.log('TASK10_RESULTS ' + JSON.stringify({ phase, counts, total: s.results.length, out }));
    process.exitCode = counts.FAIL || counts.BLOCKED ? 1 : 0;
  }
})();
