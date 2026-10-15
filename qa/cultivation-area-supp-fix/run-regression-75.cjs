'use strict';
// Runner hồi quy 75 ca Khu canh tác cho vòng sửa bổ sung
const codexBin = 'C:\\Users\\PC\\AppData\\Local\\OpenAI\\Codex\\bin\\9a7ba4b9ea0c44a3';
const rgBin = 'C:\\Users\\PC\\AppData\\Local\\Programs\\Antigravity IDE\\resources\\app\\node_modules\\@vscode\\ripgrep\\bin';
for (const bin of [codexBin, rgBin]) {
  if (require('node:fs').existsSync(bin) && !process.env.PATH.includes(bin)) process.env.PATH = bin + ';' + process.env.PATH;
}
require('./safety.cjs');
const s = require('../independent-codex/session.cjs');
require('./browser-observer.cjs').installStrictFinish(s, require('../independent-codex/browser-helpers.cjs'));
s.work = __dirname;

const dest = s.path.join(__dirname, 'runtime');
const name = process.argv[2] || 'regression-75-final-' + Date.now() + '.json';
if (s.path.basename(name) !== name) throw Error('QA output must be a basename');
const outFile = s.path.join(dest, name);
if (s.fs.existsSync(outFile)) throw Error('Preserve existing runtime: ' + outFile);

s.fs.mkdirSync(s.path.join(s.work, 'runtime'), { recursive: true });
s.fs.mkdirSync(dest, { recursive: true });

s.redact = value => JSON.parse(JSON.stringify(value, (key, v) => {
  if (/^(token|password|newPassword|confirmPassword|resetPasswordToken|resetOtpHash|authorization)$/i.test(key)) return '[synthetic value redacted]';
  return v;
}));

s.caseRun = async (id, group, condition, steps, expected, fn) => {
  if (s.results.some(r => r.id === id)) throw Error('Trùng ID ca: ' + id);
  const entry = { id, group, condition, steps, expected, status: 'NOT RUN', actual: null };
  s.results.push(entry);
  s.current = entry;
  try {
    const value = await fn();
    entry.actual = value ?? entry.actual;
    entry.status = 'PASS';
  } catch (error) {
    entry.status = error.code === 'QA_BLOCKED' ? 'BLOCKED' : 'FAIL';
    entry.assertion = s.redact(String(error.message).slice(0, 1500));
  }
  console.log(id + ' ' + entry.status + ' ' + JSON.stringify(s.redact(entry.actual ?? entry.assertion)).slice(0, 400));
  s.current = null;
};

(async () => {
  const started = new Date().toISOString();
  try {
    await require('../cultivation-area/backend.cjs')();
    await require('../cultivation-area-fix/api-cases.cjs')();
    await require('./frontend.cjs')(false);
    process.env.FRONTEND_URL = 'http://127.0.0.1:' + s.frontendPort;
    await require('../cultivation-area-fix/browser-cases.cjs')();
  } catch (error) {
    s.results.push({ id: 'ENVIRONMENT', status: 'BLOCKED', assertion: s.redact(String(error.stack || error.message)) });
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

    const counts = { PASS: 0, FAIL: 0, BLOCKED: 0, 'NOT RUN': 0 };
    for (const r of s.results) counts[r.status] = (counts[r.status] || 0) + 1;
    const byGroup = {};
    for (const r of s.results) {
      byGroup[r.group || 'ENV'] = byGroup[r.group || 'ENV'] || { PASS: 0, FAIL: 0, BLOCKED: 0, 'NOT RUN': 0 };
      byGroup[r.group || 'ENV'][r.status]++;
    }
    const evidence = s.redact({
      round: 'QA_SUA_BO_SUNG_KHU_CANH_TAC', suite: 'HOI_QUY_75_CA', date: '2026-10-14', timezone: 'Asia/Saigon',
      started, finished: new Date().toISOString(),
      uniqueCases: new Set(s.results.map(r => r.id)).size,
      counts, byGroup,
      results: s.results,
      apiEvidence: s.apiEvidence,
      browserEvidence: s.browserEvidence,
      cloudinaryCalls: s.cloudinaryUploadCalls,
      cloudinaryDeletions: s.cloudinaryDeleteCalls,
      audit: s.audit,
      limitations: [
        'Router/controller/model gốc chạy trên MongoDB in-memory cách ly (127.0.0.1); không dùng DB thật.',
        'Cloudinary được mock tại biên upload_stream/destroy; không có lưu trữ hay mạng ngoài.',
        'Frontend chạy Vite dev (envFile:false) + Playwright Chromium headless.',
        'Không truy cập bất kỳ tệp .env*; mọi khóa/token là giả lập.',
      ],
    });
    s.fs.writeFileSync(outFile, JSON.stringify(evidence, null, 2) + '\n', { flag: 'wx' });
    if (counts.FAIL || counts.BLOCKED || counts['NOT RUN'] || s.results.length !== 75) process.exitCode = 1;
    console.log(`Đã xuất kết quả hồi quy 75 ca vào ${outFile}`);
    console.log('Tổng kết hồi quy 75 ca:', counts);
  }
})();
