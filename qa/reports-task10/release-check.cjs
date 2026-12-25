'use strict';
// Manual runs on http://localhost:5173 (see runLive):
//   --live-google  real Google sign-in
//   --live-email   real password reset email, sent only to QA_EMAIL_TO; Google sign-in too if a client ID is set
// Read before safety.cjs clears the environment and closes the network.
const live = /^--live-(google|email)$/.test(process.argv[2]) && {
  email: process.argv[2] === '--live-email',
  clientId: (process.env.GOOGLE_CLIENT_ID || '').trim(),
  viteClientId: (process.env.VITE_GOOGLE_CLIENT_ID || '').trim(),
  smtp: Object.fromEntries(['EMAIL_HOST', 'EMAIL_PORT', 'EMAIL_USER', 'EMAIL_PASS', 'EMAIL_FROM'].map((k) => [k, (process.env[k] || '').trim()])),
  recipient: (process.env.QA_EMAIL_TO || '').trim().toLowerCase(),
  net: require('node:net').Socket.prototype.connect,
  tls: require('node:tls').connect,
  dns: require('node:dns').lookup,
  resolve4: require('node:dns').Resolver.prototype.resolve4,
  resolve6: require('node:dns').Resolver.prototype.resolve6,
};
require('./safety.cjs');
if (live) allowLiveHosts();
const fs = require('node:fs');
const path = require('node:path');
const { registerHooks } = require('node:module');
const { pathToFileURL } = require('node:url');
const s = require('../independent-codex/session.cjs');
const { expect } = s.qr('@playwright/test');

s.work = path.join(__dirname, 'runtime', (live ? (live.email ? 'email-live-' : 'google-live-') : 'release-task11-') + s.realNow());
fs.mkdirSync(path.join(s.work, 'runtime', 'screenshots'), { recursive: true });
fs.writeFileSync(path.join(s.work, 'vite-child.cjs'), "require('../../vite-child.cjs');\n");

// Mock @google/genai boundary before importing backend services
s.sdkCalls = [];
globalThis.__qaRelGemini = {
  list: async () => [{ name: 'models/gemini-2.5-flash', supportedActions: ['generateContent'] }],
  generate: async (req) => {
    s.sdkCalls.push({ model: req.model });
    const prompt = req.contents?.[0]?.parts?.[0]?.text || '';
    if (prompt.includes('JSON')) {
      return {
        text: JSON.stringify({
          status: 'Cần theo dõi',
          severity: 'high',
          mainDiagnosis: 'Bệnh đạo ôn lá lúa QA',
          possibleCause: 'Độ ẩm cao kéo dài',
          confidence: 85,
          diseaseCandidates: [{ name: 'Đốm nâu', confidence: 15, reason: 'Vết lá nhỏ' }],
          observations: ['Vết hình thoi trên lá'],
          recommendations: ['Giữ mực nước hợp lý, tham khảo cán bộ BVTV'],
          preventionTips: ['Bón phân cân đối'],
          whenToAskExpert: 'Khi vết bệnh lan rộng',
          disclaimer: 'Kết quả AI chỉ mang tính tham khảo.',
        }),
      };
    }
    return { text: 'Khuyến nghị QA giả lập: kiểm tra độ ẩm đất và thoát nước tốt.' };
  },
};
registerHooks({
  resolve(spec, ctx, next) {
    // nodemailer 10 has separate ESM/CJS builds, so patching the required CJS object never reaches emailService.
    if (spec === 'nodemailer') return { url: 'qa:rel-mailer', shortCircuit: true };
    if (spec === '@google/genai') return { url: 'qa:rel-gemini', shortCircuit: true };
    return next(spec, ctx);
  },
  load(url, ctx, next) {
    if (url === 'qa:rel-mailer') {
      return {
        format: 'module',
        shortCircuit: true,
        source: 'export default { createTransport: (...a) => globalThis.__qaRelMailer.createTransport(...a) };',
      };
    }
    if (url === 'qa:rel-gemini') {
      return {
        format: 'module',
        shortCircuit: true,
        source:
          'export class GoogleGenAI { constructor(){ this.models = { list:(...a)=>globalThis.__qaRelGemini.list(...a), generateContent:(...a)=>globalThis.__qaRelGemini.generate(...a) }; } }',
      };
    }
    return next(url, ctx);
  },
});

const PNG_1X1 = require('../profile-fix/image-fixtures.cjs').png; // fully decodable, unlike the previous literal

const only = process.argv.find((a) => a.startsWith('--only='))?.slice(7);
const run = async (id, desc, expected, fn) =>
  (!only || id.startsWith(only)) && s.caseRun('REL11-' + id, desc, 'Isolated MongoDB + Full Real Express Routers + Vite + Chromium', expected, fn);

// Google sign-in: tokens are signed with a throwaway key, and google-auth-library does the real verification.
// Only the download of Google's public keys and Google's browser script are replaced.
const crypto = require('node:crypto');
const GOOGLE_CLIENT = 'qa-client.apps.googleusercontent.invalid';
const googleKeys = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
const otherKeys = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
let googleCertsDown = false;

function googleToken(claims = {}, { key = googleKeys.privateKey, header = {}, sign } = {}) {
  const now = Math.floor(s.realNow() / 1000);
  const encode = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');
  const body = encode({ alg: 'RS256', typ: 'JWT', kid: 'qa-key', ...header }) + '.' + encode({
    iss: 'https://accounts.google.com', aud: GOOGLE_CLIENT, azp: GOOGLE_CLIENT, sub: 'qa-google-1',
    email: 'google1@codex-qa.invalid', email_verified: true, name: 'Nông Hộ Google', iat: now - 5, exp: now + 3600, ...claims,
  });
  return body + '.' + (sign ? sign(body) : crypto.sign('RSA-SHA256', Buffer.from(body), key).toString('base64url'));
}

function mockGoogleKeys() {
  process.env.GOOGLE_CLIENT_ID = GOOGLE_CLIENT;
  const pem = googleKeys.publicKey.export({ type: 'spki', format: 'pem' });
  s.br('google-auth-library').OAuth2Client.prototype.getFederatedSignonCertsAsync = async () => {
    if (googleCertsDown) throw new Error('QA certificate download failed');
    return { certs: { 'qa-key': pem }, format: 'PEM' };
  };
}

const FAKE_GIS = `window.google = { accounts: { id: {
  initialize(options) { window.__gis = { options, count: (window.__gis?.count || 0) + 1 }; },
  renderButton(parent, options) {
    window.__gis.button = options;
    const button = document.createElement('button');
    button.type = 'button'; button.textContent = 'Tiếp tục với Google';
    button.style.cssText = 'height:40px;border:1px solid #dadce0;width:' + options.width + 'px';
    button.onclick = () => { if (window.__gisToken) window.__gis.options.callback({ credential: window.__gisToken }); };
    parent.append(button);
  },
} } };`;

async function openGooglePage(viewport, { configured = true } = {}) {
  const gp = await openBrowserPage({ viewport });
  gp.scriptRequests = 0;
  await gp.context.route('https://accounts.google.com/gsi/client**', (route) => {
    gp.scriptRequests++;
    return gp.scriptDown ? route.abort('failed') : route.fulfill({ contentType: 'text/javascript', body: FAKE_GIS });
  });
  if (configured) {
    await gp.context.route('**/src/services/googleIdentity.js*', async (route) => {
      const response = await route.fetch();
      const source = await response.text();
      s.assert.ok(source.includes('import.meta.env.VITE_GOOGLE_CLIENT_ID'));
      return route.fulfill({ response, body: source.replace('import.meta.env.VITE_GOOGLE_CLIENT_ID', JSON.stringify(GOOGLE_CLIENT)) });
    });
  }
  const front = 'http://127.0.0.1:' + s.frontendPort;
  gp.open = async (route) => { await gp.page.goto(front + route); };
  gp.button = gp.page.getByRole('button', { name: 'Tiếp tục với Google', exact: true });
  gp.choose = async (token) => { await gp.page.evaluate((t) => { window.__gisToken = t; }, token); await gp.button.click(); };
  return gp;
}

async function setupFullBackend() {
  await require('./backend.cjs')();
  if (live) process.env.GOOGLE_CLIENT_ID = live.clientId;
  else mockGoogleKeys();

  // Mock SMTP boundary via nodemailer
  s.sentEmails = [];
  Object.assign(process.env, {
    EMAIL_HOST: '127.0.0.1',
    EMAIL_PORT: '2525',
    EMAIL_USER: 'synthetic-smtp-user',
    EMAIL_PASS: 'synthetic-smtp-pass',
    EMAIL_FROM: 'no-reply@codex-qa.invalid',
    GEMINI_API_KEY: 'synthetic-qa-key-not-a-real-key',
  });
  globalThis.__qaRelMailer = {};
  globalThis.__qaRelMailer.createTransport = () => ({
    sendMail: async (mailOptions) => {
      s.sentEmails.push(mailOptions);
      return { accepted: [mailOptions.to], messageId: '<qa@codex.invalid>', response: '250 2.0.0 OK' };
    },
  });

  // The AI service downloads its stored image again; serve only synthetic Cloudinary URLs from memory.
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (input, options) => {
    const url = typeof input === 'string' ? input : input.url || String(input);
    if (url.startsWith('https://res.cloudinary.com/synthetic/')) {
      return new Response(PNG_1X1, { status: 200, headers: { 'content-type': 'image/png', 'content-length': String(PNG_1X1.length) } });
    }
    return realFetch(input, options);
  };

  // Load remaining real models & routers
  for (const [key, file] of [
    ['Feedback', 'Feedback'],
    ['ActivityLog', 'ActivityLog'],
  ]) {
    ({ default: s[key] } = await s.importFile('backend/src/models/' + file + '.js'));
  }

  const app = s.server.listeners('request')[0];
  const tail = app.router.stack.splice(-2);
  app.router.stack = app.router.stack.filter((x) => x.route?.path !== '/api/weather/overview');

  for (const [base, file] of [
    ['health', 'healthRoutes'],
    ['weather', 'weatherRoutes'],
    ['ai-diagnosis', 'aiDiagnosisRoutes'],
    ['diagnoses', 'diagnosisRoutes'],
    ['admin', 'adminRoutes'],
    ['feedback', 'feedbackRoutes'],
    ['chatbot', 'chatbotRoutes'],
  ]) {
    const { default: router } = await s.importFile('backend/src/routes/' + file + '.js');
    app.use('/api/' + base, router);
  }
  app.router.stack.push(...tail);

  s.allowed = (_method, route) => route.startsWith('/api/');

  // Forgot password answers before the email is sent; remember that work so checks can wait for it.
  const layer = s.router.stack.find((l) => l.route?.path === '/forgot-password').route.stack.at(-1);
  const forgot = layer.handle;
  layer.handle = (req, res, next) => (mailWork = forgot(req, res, next));
}
let mailWork;
const mailSettled = () => mailWork;

function listPublicFiles(dir, base = dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    if (/^\.env|credential|secret|token|backup/i.test(ent.name)) continue;
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) listPublicFiles(full, base, out);
    else if (/\.(png|svg|webp|jpg|ico|woff|woff2|ttf)$/i.test(ent.name)) {
      out.push('/' + path.relative(base, full).replaceAll('\\', '/'));
    }
  }
  return out;
}

async function openBrowserPage({ viewport = { width: 1440, height: 900 }, token, user } = {}) {
  const allowedPublic = new Set(listPublicFiles(path.join(s.root, 'frontend/public')));
  const viteEnv =
    '/@fs/' + path.join(path.dirname(s.fr.resolve('vite/package.json')), 'dist/client/env.mjs').replaceAll('\\', '/');
  const context = await s.browser.newContext({ viewport, serviceWorkers: 'block', acceptDownloads: true });
  const state = { context, page: null, pageerrors: [], consoleErrors: [], apiCalls: [], failedAssets: [] };
  await context.routeWebSocket('**', (ws) => ws.close());
  await context.route('**', async (route) => {
    const req = route.request();
    const u = new URL(req.url());
    if (u.origin === 'https://res.cloudinary.com') {
      return route.fulfill({ status: 200, contentType: 'image/png', body: PNG_1X1 });
    }
    if (u.origin === 'http://127.0.0.1:' + s.frontendPort) {
      if (/\.env|credential|secret|backup/i.test(u.pathname)) return route.abort('blockedbyclient');
      if (allowedPublic.has(u.pathname) || u.pathname === viteEnv) return route.continue();
      return route.continue();
    }
    if (u.origin === 'http://127.0.0.1:' + s.backendPort && u.pathname.startsWith('/api/')) {
      state.apiCalls.push({ method: req.method(), path: u.pathname });
      const headers = {};
      for (const k of ['authorization', 'content-type', 'idempotency-key']) {
        if (req.headers()[k]) headers[k] = req.headers()[k];
      }
      const r = await fetch(u.href, {
        method: req.method(),
        headers,
        body: ['GET', 'HEAD'].includes(req.method()) ? undefined : req.postDataBuffer(),
        redirect: 'error',
      });
      const text = await r.text();
      return route.fulfill({ status: r.status, contentType: r.headers.get('content-type') || 'application/json', body: text });
    }
    return route.abort('blockedbyclient');
  });

  const page = await context.newPage();
  state.page = page;
  page.on('pageerror', (e) => state.pageerrors.push(e.stack || e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') state.consoleErrors.push(m.text());
  });
  page.on('requestfailed', (req) => {
    const url = req.url();
    if (!url.startsWith('ws:') && !url.includes('fonts.g')) {
      state.failedAssets.push({ url, err: req.failure()?.errorText });
    }
  });

  if (token && user) {
    await page.goto('http://127.0.0.1:' + s.frontendPort + '/login');
    await page.evaluate(
      ({ t, u }) => {
        localStorage.setItem('nong_tro_ai_token', t);
        localStorage.setItem('nong_tro_ai_user', JSON.stringify(u));
      },
      { t: token, u: user }
    );
  }
  return state;
}

// The backend may reach only Google's public signing keys and, with --live-email, the given SMTP server.
function allowLiveHosts() {
  const net = require('node:net'), tls = require('node:tls'), dns = require('node:dns');
  const GOOGLE = 'www.googleapis.com';
  const smtpHost = live.email ? live.smtp.EMAIL_HOST : null;
  const smtpAddresses = new Set([smtpHost]); // Nodemailer resolves the name itself, then connects to the IP
  const target = (args) => (Array.isArray(args[0]) ? args[0][0] : args[0]) || {};
  const allowed = (args) => {
    const { host, port } = target(args);
    if (host === GOOGLE) return Number(port) === 443;
    return !!smtpHost && smtpAddresses.has(host) && Number(port) === Number(live.smtp.EMAIL_PORT);
  };
  const startTls = (args) => !!smtpHost && target(args).socket && smtpAddresses.has(target(args).socket.remoteAddress);
  const remember = (callback) => (error, found, ...rest) => {
    for (const item of [].concat(found || [])) smtpAddresses.add(item.address || item);
    callback(error, found, ...rest);
  };
  const guarded = { net: net.Socket.prototype.connect, tls: tls.connect, dns: dns.lookup };
  net.Socket.prototype.connect = function (...args) { return (allowed(args) ? live.net : guarded.net).apply(this, args); };
  tls.connect = function (...args) { return (allowed(args) || startTls(args) ? live.tls : guarded.tls).apply(this, args); };
  dns.lookup = function (host, ...args) {
    if (host === smtpHost) return live.dns.call(this, host, ...args.slice(0, -1), remember(args.at(-1)));
    return (host === GOOGLE ? live.dns : guarded.dns).call(this, host, ...args);
  };
  for (const name of ['resolve4', 'resolve6']) {
    const denied = dns.Resolver.prototype[name];
    dns.Resolver.prototype[name] = function (host, callback) {
      return host === smtpHost ? live[name].call(this, host, remember(callback)) : denied.call(this, host, callback);
    };
  }
  require('node:module').syncBuiltinESMExports();
}

// Real SMTP, limited to one recipient. Reset tokens are kept in memory only as hashes.
async function useLiveMailer(state, say) {
  const { default: nodemailer } = await s.importFile('backend/node_modules/nodemailer/dist/esm/nodemailer.js');
  const { safeResetEmailError } = await s.importFile('backend/src/utils/resetEmailLog.js');
  Object.assign(process.env, live.smtp);
  const failure = (code) => Object.assign(new Error('QA mail not sent'), { code });
  globalThis.__qaRelMailer.createTransport = (options) => {
    const transport = nodemailer.createTransport(options);
    return {
      verify: () => transport.verify(),
      sendMail: async (mail) => {
        state.attempts++;
        const token = mail.text.match(/\/reset-password\/([a-f0-9]{64})/)[1];
        try {
          if (String(mail.to).toLowerCase() !== live.recipient) {
            say('   ĐÃ CHẶN: chế độ này chỉ gửi tới Gmail thử nghiệm trong QA_EMAIL_TO.');
            throw failure('EENVELOPE');
          }
          if (state.failNext) { state.failNext = false; state.simulated = true; throw failure('ECONNREFUSED'); }
          say('   Đang gửi email qua SMTP...');
          const info = await transport.sendMail(mail);
          state.issued.set(sha256(token), {});
          state.accepted = true;
          say('   Máy chủ SMTP đã nhận email. Hãy mở Gmail để kiểm tra (cả thư rác).');
          return info;
        } catch (error) {
          say('   KHÔNG GỬI ĐƯỢC EMAIL: ' + JSON.stringify(safeResetEmailError(error)));
          throw error;
        }
      },
    };
  };
  say('Đang kiểm tra đăng nhập SMTP (chưa gửi email nào)...');
  const probe = globalThis.__qaRelMailer.createTransport({
    host: live.smtp.EMAIL_HOST, port: live.smtp.EMAIL_PORT, secure: live.smtp.EMAIL_PORT == 465,
    auth: { user: live.smtp.EMAIL_USER, pass: live.smtp.EMAIL_PASS }, connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 20000,
  });
  try {
    await probe.verify();
  } catch (error) {
    const { code, smtpStatus } = safeResetEmailError(error);
    const hint = code === 'EAUTH' ? 'Sai EMAIL_USER hoặc EMAIL_PASS. Gmail cần Mật khẩu ứng dụng 16 ký tự, không phải mật khẩu Gmail.'
      : 'Không kết nối được máy chủ SMTP. Kiểm tra EMAIL_HOST, EMAIL_PORT, mạng và tường lửa.';
    throw Object.assign(new Error(hint + ' (mã ' + code + (smtpStatus ? ', SMTP ' + smtpStatus : '') + ')'), { friendly: true });
  }
}
const sha256 = (value) => require('node:crypto').createHash('sha256').update(value).digest('hex');

async function stopServers() {
  const child = s.frontendChild;
  if (child && child.exitCode === null && child.signalCode === null) {
    const exited = new Promise((r) => child.once('exit', r));
    child.send('shutdown');
    await exited;
  }
  if (s.server) {
    s.server.closeAllConnections();
    await new Promise((r) => s.server.close(r));
  }
  if (s.mongoose.connection.readyState !== 0) await s.mongoose.disconnect();
  if (s.mongo) await s.mongo.stop();
}

// Never prints or stores tokens, passwords, names or full emails; all data is deleted on exit.
async function runLive() {
  const PORT = Number(process.argv.find((a) => a.startsWith('--port='))?.slice(7)) || 5173; // Google only accepts 5173
  const say = (text) => console.log(text);
  const fail = (text) => Object.assign(new Error(text), { friendly: true });
  try {
    const google = !live.email || !!live.clientId;
    if (google && !/^[\w-]+\.apps\.googleusercontent\.com$/.test(live.clientId)) {
      throw fail('GOOGLE_CLIENT_ID chưa đặt hoặc sai dạng. Giá trị đúng kết thúc bằng .apps.googleusercontent.com (không phải Client Secret).');
    }
    if (google && live.clientId !== live.viteClientId) throw fail('VITE_GOOGLE_CLIENT_ID phải giống hệt GOOGLE_CLIENT_ID.');

    if (live.email) {
      const missing = Object.keys(live.smtp).filter((k) => !live.smtp[k]);
      if (missing.length) throw fail('Chưa đặt: ' + missing.join(', ') + '.');
      if (!(Number(live.smtp.EMAIL_PORT) > 0 && Number(live.smtp.EMAIL_PORT) < 65536)) throw fail('EMAIL_PORT phải là số, ví dụ 587 hoặc 465.');
      if (!/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(live.recipient)) throw fail('QA_EMAIL_TO phải là đúng một địa chỉ Gmail thử nghiệm.');
    }

    // Another dev server on 5173 could answer instead of QA, possibly with the real database behind it.
    s.ports.add(PORT);
    for (const host of ['127.0.0.1', '::1']) {
      const busy = await new Promise((resolve) => {
        const socket = require('node:net').connect({ host, port: PORT });
        socket.once('connect', () => { socket.destroy(); resolve(true); });
        socket.once('error', () => resolve(false));
      });
      if (busy) throw fail('Cổng ' + PORT + ' đang được dùng. Hãy nhấn Ctrl + C ở cửa sổ đang chạy "npm run dev" của frontend rồi chạy lại lệnh này.');
    }

    say('Đang khởi động MongoDB QA, backend và frontend...');
    await setupFullBackend();
    if (!google) delete process.env.GOOGLE_CLIENT_ID;
    const mail = { issued: new Map(), attempts: 0, accepted: false, failNext: false, simulated: false };
    if (live.email) {
      // Production mode rejects localhost links by design.
      process.env.NODE_ENV = 'development';
      process.env.FRONTEND_URL = 'http://localhost:' + PORT;
      await useLiveMailer(mail, say);
    }
    s.frontendChild = require('node:child_process').fork(path.join(s.work, 'vite-child.cjs'),
      [String(PORT), String(s.backendPort), path.join(s.work, 'runtime', 'vite'), google ? live.clientId : '-'],
      { stdio: ['ignore', 'inherit', 'inherit', 'ipc'] });
    await new Promise((resolve, reject) => {
      s.frontendChild.on('message', (m) => (m.ready ? resolve() : m.error && reject(new Error(m.error))));
      s.frontendChild.once('exit', (code) => reject(new Error('Vite QA đã dừng, mã ' + code)));
    });

    const done = new Map((live.email ? [
      'SMTP nhận email và liên kết được kích hoạt', 'Đặt lại mật khẩu, giữ nguyên quyền và dữ liệu',
      'Mật khẩu cũ bị từ chối', 'Mật khẩu mới đăng nhập được', 'Liên kết đã sử dụng bị từ chối',
      'Liên kết hết hạn bị từ chối', 'Liên kết không hợp lệ bị từ chối', 'Email không tồn tại: vẫn trả lời chung, không gửi thư',
      'SMTP lỗi (giả lập bằng lệnh s): vẫn trả lời chung, liên kết bị hủy',
      ...(google ? ['Tài khoản Google chưa có mật khẩu tạo được mật khẩu qua email', 'Đăng nhập Google sau đó vẫn đúng tài khoản'] : []),
    ].map((name) => [name, null]) : [
      ['Đăng ký Google lần đầu (tài khoản nông hộ)', null],
      ['Đăng nhập Google lần tiếp theo, đúng tài khoản cũ', null],
      ['Đăng ký bằng email và mật khẩu', null],
      ['Email trùng: yêu cầu mật khẩu, chưa tự liên kết', null],
      ['Liên kết Google, giữ nguyên tài khoản và mật khẩu cũ', null],
      ['Đăng nhập Google sau khi liên kết', null],
      ['Đăng nhập truyền thống bằng mật khẩu', null],
    ]));
    const steps = [...done.keys()];
    const mark = (index, ok) => { if (done.get(steps[index]) !== false) done.set(steps[index], !!ok); };
    const table = () => {
      say('\n--- Kết quả ---');
      for (const [name, ok] of done) say((ok === null ? '[CHƯA THỬ] ' : ok ? '[ĐẠT]      ' : '[LỖI]      ') + name);
      say('');
    };
    const snapshot = async () => new Map((await s.User.find().lean()).map((u) => [String(u._id), u]));
    let before = await snapshot();
    let queue = Promise.resolve();

    const passwords = new Map(); // user id -> previous bcrypt hash, in memory only
    const inspectEmail = async (action, status, req, now) => {
      const body = req.body || {};
      const find = (users, email) => [...users.values()].find((u) => u.email === String(email).trim().toLowerCase());
      if (action === 'forgot-password' && status === 200) {
        const user = find(now, body.email);
        if (!user) mark(7, mail.attempts === req.mailAttempts);
        else if (mail.simulated) mark(8, !user.resetPasswordToken);
        else if (mail.accepted) mark(0, user.resetPasswordState === 'active' && mail.issued.has(user.resetPasswordToken));
        mail.accepted = mail.simulated = false;
      }
      if (action === 'reset-password') {
        const hash = sha256(req.url.split('/').pop()), known = mail.issued.get(hash);
        if (status === 200) {
          const old = [...before.values()].find((u) => u.resetPasswordToken === hash), user = old && now.get(String(old._id));
          const kept = !!user && ['email', 'fullName', 'role', 'isActive', 'googleId'].every((k) => user[k] === old[k]) && now.size === before.size;
          if (known) known.used = true;
          mark(1, kept && user.password !== old.password && user.authVersion === (old.authVersion || 0) + 1);
          if (kept && old.password) passwords.set(String(old._id), old.password);
          if (google && kept && old.googleId && !old.password) mark(9, !!user.password);
        } else if (status === 400 && body.newPassword?.length >= 6 && body.newPassword === body.confirmPassword) {
          if (!known) mark(6, true);
          else if (known.used) mark(4, true);
          else if (known.expired) mark(5, true);
          else say('   Liên kết này đã bị thay bằng liên kết mới hơn.');
        }
      }
      if (action === 'login') {
        const user = find(now, body.email), old = user && passwords.get(String(user._id));
        const isOld = old && await s.bcrypt.compare(String(body.password), old);
        const isCurrent = user?.password && await s.bcrypt.compare(String(body.password), user.password);
        if (isOld && !isCurrent) mark(2, status === 401);
        if (isCurrent && user.authVersion > 0) mark(3, status === 200);
      }
      if (google && action === 'google' && status === 200 && [...now.values()].some((u) => u.googleId && u.password)) mark(10, now.size === before.size);
    };

    const inspect = async (action, status, req) => {
      const now = await snapshot();
      if (live.email) await inspectEmail(action, status, req, now);
      const users = [...now.values()];
      const added = users.filter((u) => !before.has(String(u._id)));
      const unique = new Set(users.map((u) => u.email)).size === users.length;
      const sameAccounts = !added.length && now.size === before.size && unique;
      const linkedNow = users.filter((u) => u.googleId && before.has(String(u._id)) && !before.get(String(u._id)).googleId);
      if (!live.email) {
      if (action === 'google' && status === 201) {
        const u = added[0];
        mark(0, added.length === 1 && unique && u.googleId && !u.password && u.role === 'farmer' && u.fullName && u.isActive);
      }
      if (action === 'google' && status === 200) mark(users.some((u) => u.googleId && u.password) ? 5 : 1, sameAccounts);
      if (action === 'register' && status === 201) mark(2, added.length === 1 && unique && added[0].password && added[0].role === 'farmer');
      if (action === 'google' && status === 409) mark(3, sameAccounts && !linkedNow.length);
      if (action === 'google/link' && status === 200) {
        const old = linkedNow[0] && before.get(String(linkedNow[0]._id));
        mark(4, sameAccounts && old && old.password === linkedNow[0].password && old.role === linkedNow[0].role);
      }
      if (action === 'login' && status === 200) mark(6, sameAccounts);
      }
      before = now;
      say(`\n[${new Date().toLocaleTimeString('vi-VN')}] POST /api/auth/${action} -> HTTP ${status}`);
      for (const u of users) {
        say(`   ${u.email.slice(0, 2)}***@${u.email.split('@')[1]} | quyền: ${u.role} | Google: ${u.googleId ? 'có' : 'không'} | mật khẩu: ${u.password ? 'có' : 'không'}`);
      }
      say('   Tổng số tài khoản: ' + users.length + (unique ? ' (không trùng email)' : ' (TRÙNG EMAIL!)'));
    };
    s.server.prependListener('request', (req, res) => {
      const action = req.method === 'POST' && /^\/api\/auth\/(google\/link|google|login|register|forgot-password|reset-password)(?:\/[^/]*)?$/.exec(req.url)?.[1];
      req.mailAttempts = mail.attempts;
      // Forgot password answers first and mails afterwards: inspect only when the mail work has ended.
      if (action) res.once('finish', () => { queue = queue.then(mailSettled).then(() => inspect(action, res.statusCode, req)).catch((e) => say('Lỗi theo dõi: ' + e.name)); });
    });

    say(`
SẴN SÀNG. Mở Chrome: http://localhost:${PORT}/login
Database: MongoDB QA tạm tại 127.0.0.1, bị xóa khi thoát.

Lệnh (gõ rồi Enter):
  k = xem kết quả    x = xóa tài khoản QA để thử ${live.email ? 'phần Google' : 'phần liên kết'}    q = thoát và dọn dữ liệu${live.email ? `
  h = cho liên kết mới nhất hết hạn ngay    s = giả lập SMTP lỗi ở lần gửi kế tiếp    g = đặt lại giới hạn 10 lần/15 phút` : ''}
`);
    const rl = require('node:readline').createInterface({ input: process.stdin, output: process.stdout });
    await new Promise((resolve) => {
      rl.on('close', resolve); // also Ctrl + C
      rl.on('line', (line) => {
        const command = line.trim().toLowerCase();
        if (command === 'q') rl.close();
        else if (command === 'k') queue = queue.then(table);
        else if (command === 'x') queue = queue.then(async () => {
          await s.mongoose.connection.db.collection('users').deleteMany({});
          before = await snapshot();
          say('Đã xóa tài khoản trong MongoDB QA. ' + (live.email ? 'Hãy đăng ký bằng nút Google.' : 'Hãy đăng ký bằng email và mật khẩu.'));
        }).catch((e) => say('Không xóa được: ' + e.name));
        else if (live.email && command === 'h') queue = queue.then(async () => {
          const user = await s.User.findOne({ resetPasswordState: 'active' }).sort({ resetPasswordExpire: -1 });
          if (!user) { say('Chưa có liên kết nào đang hiệu lực.'); return; }
          await s.User.updateOne({ _id: user._id }, { $set: { resetPasswordExpire: new Date(Date.now() - 1000) } });
          const known = mail.issued.get(user.resetPasswordToken);
          if (known) known.expired = true;
          before = await snapshot();
          say('Liên kết mới nhất đã hết hạn. Hãy mở nó và thử đặt mật khẩu.');
        }).catch((e) => say('Không thực hiện được: ' + e.name));
        else if (live.email && command === 's') { mail.failNext = true; say('Lần gửi email kế tiếp sẽ gặp lỗi SMTP giả lập.'); }
        else if (live.email && command === 'g') {
          for (const layer of s.router.stack) for (const step of layer.route?.stack || []) step.handle.resetKey?.('127.0.0.1');
          say('Đã đặt lại bộ đếm giới hạn yêu cầu.');
        }
      });
    });
    await queue;
    table();
  } catch (error) {
    process.exitCode = 1;
    console.error('\nKHÔNG CHẠY ĐƯỢC: ' + (error.friendly ? error.message : error.stack));
  } finally {
    say('Đang dừng và dọn dữ liệu QA...');
    await stopServers().catch((e) => { process.exitCode = 1; console.error('Lỗi khi dừng: ' + e.message); });
    try {
      fs.rmSync(s.work, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
      say('Đã xóa toàn bộ dữ liệu của lượt chạy này.');
    } catch {
      say('Chưa xóa được thư mục, hãy xóa thủ công: ' + s.work);
    }
    process.exit();
  }
}

if (live) runLive();
else (async () => {
  try {
    await setupFullBackend();
    await require('../independent-codex/frontend.cjs')();
    // NODE_ENV=production here: resetFrontendOrigin() rejects http/loopback by design, so use an HTTPS placeholder.
    process.env.FRONTEND_URL = 'https://qa-frontend.invalid';

    // =========================================================================
    // PHASE 6: BUILD API BASE URL INJECTION CHECK (ENVFILE: FALSE)
    // =========================================================================
    await run(
      'BUILD-API-BASE-URL',
      'Frontend production build uses configured VITE_API_BASE_URL without loading .env or Render fallback',
      'Emitted bundle contains synthetic VPS URL, zero onrender.com references, zero .env reads',
      async () => {
        const { build } = await import(pathToFileURL(s.fr.resolve('vite')).href);
        const { default: config } = await import(pathToFileURL(path.join(s.root, 'frontend/vite.config.js')).href);
        const syntheticUrl = 'https://qa-vps-api.nongtroai.invalid/api';
        const outDir = path.join(s.work, 'runtime', 'build-url-check');
        const cacheDir = path.join(s.work, 'runtime', 'build-url-cache');
        const deniedBefore = s.audit.fileDenied.length;
        await build({
          root: path.join(s.root, 'frontend'),
          configFile: false,
          envFile: false,
          mode: 'production',
          plugins: config.plugins,
          cacheDir,
          logLevel: 'silent',
          define: {
            'import.meta.env.VITE_API_BASE_URL': JSON.stringify(syntheticUrl),
            'import.meta.env.VITE_GOOGLE_CLIENT_ID': JSON.stringify(GOOGLE_CLIENT),
          },
          build: { ...config.build, outDir },
        });
        const jsFiles = fs.readdirSync(path.join(outDir, 'assets')).filter((f) => f.endsWith('.js'));
        let urlHits = 0;
        let renderHits = 0;
        let googleHits = 0;
        for (const f of jsFiles) {
          const content = fs.readFileSync(path.join(outDir, 'assets', f), 'utf8');
          if (content.includes(syntheticUrl)) urlHits++;
          if (/onrender\.com/i.test(content)) renderHits++;
          if (content.includes(GOOGLE_CLIENT)) googleHits++;
        }
        const deniedAfter = s.audit.fileDenied.length;
        fs.rmSync(outDir, { recursive: true, force: true });
        fs.rmSync(cacheDir, { recursive: true, force: true });
        s.assert.ok(urlHits >= 1, 'Configured VITE_API_BASE_URL must be embedded in production JS bundle');
        s.assert.equal(renderHits, 0, 'No Render URL may exist in production bundle');
        s.assert.equal(googleHits, 1, 'Configured Google client ID must be embedded once');
        s.assert.equal(deniedAfter, deniedBefore, 'Zero .env access attempts during build');
        return { jsAssetCount: jsFiles.length, configuredUrlHits: urlHits, renderHits, zeroEnvAccess: true };
      }
    );

    // =========================================================================
    // PHASE 3.1: AUTHENTICATION, PASSWORD FLOWS, PROFILE & ROLE ROUTING
    // =========================================================================
    let farmerA, farmerB, adminUser;
    await run(
      'AUTH-LIFECYCLE-AND-RBAC',
      'Register, login valid/invalid, forgot/reset password, change password, profile update, expired session, farmer/admin routing',
      'All auth lifecycle steps succeed; old JWT revoked after reset/change; farmer blocked from /admin and /api/admin/*',
      async () => {
        s.freshWindow();
        // 1. Register Farmer A & Farmer B via real POST /api/auth/register
        const regA = await s.request('POST', '/api/auth/register', {
          fullName: 'Nông Hộ QA A',
          email: 'farmera-rel11@codex-qa.invalid',
          phone: '0911222333',
          password: 'QaPassword!111',
          confirmPassword: 'QaPassword!111',
        });
        s.assert.equal(regA.status, 201);

        const regB = await s.request('POST', '/api/auth/register', {
          fullName: 'Nông Hộ QA B',
          email: 'farmerb-rel11@codex-qa.invalid',
          phone: '0944555666',
          password: 'QaPassword!222',
          confirmPassword: 'QaPassword!222',
        });
        s.assert.equal(regB.status, 201);

        adminUser = await s.createTestUser({
          fullName: 'Quản Trị QA',
          email: 'admin-rel11@codex-qa.invalid',
          phone: '0977888999',
          role: 'admin',
        });
        const adminToken = s.createToken(adminUser);

        // 2. Invalid login rejected (401) & Valid login succeeds (200)
        const badLogin = await s.request('POST', '/api/auth/login', {
          email: 'farmera-rel11@codex-qa.invalid',
          password: 'WrongPassword!999',
        });
        s.assert.equal(badLogin.status, 401);

        const okLoginA = await s.request('POST', '/api/auth/login', {
          email: 'farmera-rel11@codex-qa.invalid',
          password: 'QaPassword!111',
        });
        s.assert.equal(okLoginA.status, 200);
        const oldTokenA = okLoginA.data.data.token;

        // 3. Forgot password -> mocked email -> Reset password -> old JWT revoked
        const forgot = await s.request('POST', '/api/auth/forgot-password', {
          email: 'farmera-rel11@codex-qa.invalid',
        });
        s.assert.equal(forgot.status, 200);
        await mailSettled();
        s.assert.equal(s.sentEmails.length, 1);
        const mailText = s.sentEmails[0].text + '\n' + (s.sentEmails[0].html || '');
        const matchLink = mailText.match(/\/reset-password\/([a-f0-9]{64})/i);
        s.assert.ok(matchLink, 'Reset link must contain 64-hex token pointing to FRONTEND_URL/reset-password/:token');
        s.assert.ok(mailText.includes('https://qa-frontend.invalid/reset-password/' + matchLink[1]));

        const resetRes = await s.request('POST', '/api/auth/reset-password/' + matchLink[1], {
          newPassword: 'QaPassword!112',
          confirmPassword: 'QaPassword!112',
        });
        s.assert.equal(resetRes.status, 200);

        // Old JWT must now return 401 due to authVersion increment
        const staleMe = await s.request('GET', '/api/auth/me', undefined, oldTokenA);
        s.assert.equal(staleMe.status, 401);

        // 4. Login with reset password & Change password
        const loginAfterReset = await s.request('POST', '/api/auth/login', {
          email: 'farmera-rel11@codex-qa.invalid',
          password: 'QaPassword!112',
        });
        s.assert.equal(loginAfterReset.status, 200);

        const chg = await s.request(
          'PATCH',
          '/api/auth/change-password',
          {
            currentPassword: 'QaPassword!112',
            newPassword: 'QaPassword!113',
            confirmPassword: 'QaPassword!113',
          },
          loginAfterReset.data.data.token
        );
        s.assert.equal(chg.status, 200);

        const finalLoginA = await s.request('POST', '/api/auth/login', {
          email: 'farmera-rel11@codex-qa.invalid',
          password: 'QaPassword!113',
        });
        s.assert.equal(finalLoginA.status, 200);
        const tokenA = finalLoginA.data.data.token;

        // 5. Profile view & update with avatar upload
        const form = new FormData();
        form.append('fullName', 'Nông Hộ QA A Cập Nhật');
        form.append('phone', '0911222444');
        form.append('avatar', new Blob([PNG_1X1], { type: 'image/png' }), 'avatar.png');
        const profUpd = await s.request('PATCH', '/api/auth/profile', form, tokenA, true);
        s.assert.equal(profUpd.status, 200);
        s.assert.equal(profUpd.data.data.user.fullName, 'Nông Hộ QA A Cập Nhật');
        s.assert.ok(profUpd.data.data.user.avatar.includes('res.cloudinary.com/synthetic'));

        const loginB = await s.request('POST', '/api/auth/login', {
          email: 'farmerb-rel11@codex-qa.invalid',
          password: 'QaPassword!222',
        });
        s.assert.equal(loginB.status, 200);

        farmerA = { user: profUpd.data.data.user, token: tokenA };
        farmerB = { user: loginB.data.data.user, token: loginB.data.data.token };
        adminUser = {
          user: (await s.request('GET', '/api/auth/me', undefined, adminToken)).data.data.user,
          token: adminToken,
        };

        // 6. Farmer blocked from Admin API (403) & UI (/admin redirects away), expired session redirects to /login
        const farmerAdminApi = await s.request('GET', '/api/admin/users', undefined, farmerA.token);
        s.assert.equal(farmerAdminApi.status, 403);
        const adminOkApi = await s.request('GET', '/api/admin/users', undefined, adminUser.token);
        s.assert.equal(adminOkApi.status, 200);

        // Browser verification of login, role redirect, farmer /admin block, and expired token redirect
        const bp = await openBrowserPage();
        try {
          await bp.page.goto('http://127.0.0.1:' + s.frontendPort + '/login');
          await bp.page.locator('input[name="email"]').fill('farmera-rel11@codex-qa.invalid');
          await bp.page.locator('input[name="password"]').fill('QaPassword!113');
          await bp.page.locator('button[type="submit"]').click();
          await bp.page.waitForURL('**/overview', { timeout: 12000 });

          // Farmer trying /admin/users is redirected away from /admin
          await bp.page.goto('http://127.0.0.1:' + s.frontendPort + '/admin/users');
          await expect.poll(() => new URL(bp.page.url()).pathname, { timeout: 10000 }).not.toMatch(/^\/admin/);

          // Expired/revoked token redirects to /login
          await bp.page.evaluate((revokedToken) => {
            localStorage.setItem('nong_tro_ai_token', revokedToken);
          }, oldTokenA);
          await bp.page.goto('http://127.0.0.1:' + s.frontendPort + '/overview');
          await bp.page.waitForURL('**/login', { timeout: 12000 });
          s.assert.deepEqual(bp.pageerrors, []);
        } finally {
          await bp.context.close();
        }

        // Admin visiting / goes to /admin
        const ap = await openBrowserPage({ token: adminUser.token, user: adminUser.user });
        try {
          await ap.page.goto('http://127.0.0.1:' + s.frontendPort + '/');
          await ap.page.waitForURL('**/admin**', { timeout: 12000 });
          s.assert.deepEqual(ap.pageerrors, []);
        } finally {
          await ap.context.close();
        }

        return {
          registered: 2,
          resetEmailCaptured: true,
          oldJwtRevoked: true,
          profileAvatarMocked: true,
          farmerAdminApiStatus: 403,
          expiredRedirectToLogin: true,
        };
      }
    );

    await run(
      'GOOGLE-API',
      'Google sign-up, repeat login, linking, forged tokens, locked accounts and password recovery',
      'Real token verification; one account per Google sub; no link without the password; stored role only',
      async () => {
        const google = async (token, extra) => { s.freshWindow(); return s.request('POST', '/api/auth/google', { credential: token, ...extra }); };
        const link = async (token, password) => { s.freshWindow(); return s.request('POST', '/api/auth/google/link', { credential: token, password }); };
        const login = async (email, password) => { s.freshWindow(); return s.request('POST', '/api/auth/login', { email, password }); };
        const expectError = (res, status, code) => { s.assert.deepEqual([res.status, res.data.code, !!res.data.data], [status, code, false]); };
        await s.User.init();
        const before = await s.User.countDocuments();

        // First sign-in creates a farmer, ignoring identity or role sent beside the token.
        const first = await google(googleToken(), { role: 'admin', email: 'evil@codex-qa.invalid', googleId: 'evil', isActive: false });
        s.assert.equal(first.status, 201);
        const { user, token } = first.data.data;
        s.assert.deepEqual([user.email, user.fullName, user.role, user.isActive, user.hasPassword],
          ['google1@codex-qa.invalid', 'Nông Hộ Google', 'farmer', true, false]);
        s.assert.ok(!('googleId' in user) && !('password' in user));
        const stored = await s.User.findById(user._id).lean();
        s.assert.equal(stored.googleId, 'qa-google-1');
        s.assert.ok(!('password' in stored));

        // Returning user is matched by sub even if the Google email or name changed.
        const again = await google(googleToken({ email: 'renamed@codex-qa.invalid', name: 'Khác' }));
        s.assert.equal(again.status, 200);
        s.assert.deepEqual([again.data.data.user._id, again.data.data.user.email], [user._id, 'google1@codex-qa.invalid']);
        s.assert.equal(await s.User.countDocuments(), before + 1);

        // Existing JWT and role policy.
        const me = await s.request('GET', '/api/auth/me', undefined, token);
        s.assert.deepEqual([me.status, me.data.data.user.hasPassword, 'googleId' in me.data.data.user], [200, false, false]);
        s.assert.equal((await s.request('GET', '/api/admin/users', undefined, token)).status, 403);

        // Forged, foreign, expired or malformed tokens.
        const now = Math.floor(s.realNow() / 1000);
        const good = googleToken({ sub: 'qa-forged', email: 'forged@codex-qa.invalid' }).split('.');
        const publicPem = googleKeys.publicKey.export({ type: 'spki', format: 'pem' });
        const forged = {
          otherKey: googleToken({ sub: 'qa-forged' }, { key: otherKeys.privateKey }),
          unknownKid: googleToken({ sub: 'qa-forged' }, { header: { kid: 'other' } }),
          algNone: googleToken({ sub: 'qa-forged' }, { header: { alg: 'none' }, sign: () => 'AA' }),
          hmacWithPublicKey: googleToken({ sub: 'qa-forged' }, { header: { alg: 'HS256' }, sign: (x) => crypto.createHmac('sha256', publicPem).update(x).digest('base64url') }),
          editedPayload: [good[0], Buffer.from(JSON.stringify({ ...JSON.parse(Buffer.from(good[1], 'base64url')), sub: 'qa-google-1' })).toString('base64url'), good[2]].join('.'),
          otherAudience: googleToken({ aud: 'other-app.apps.googleusercontent.invalid' }),
          otherIssuer: googleToken({ iss: 'https://evil.invalid' }),
          expired: googleToken({ iat: now - 7200, exp: now - 3600 }),
          noExpiry: googleToken({ exp: undefined }),
          noSub: googleToken({ sub: undefined }),
          noEmail: googleToken({ email: undefined }),
          text: 'not-a-token', empty: '', missing: undefined, object: { $ne: null }, huge: 'a.' + 'b'.repeat(5000) + '.c',
        };
        for (const [name, value] of Object.entries(forged)) {
          const res = await google(value);
          s.assert.deepEqual([name, res.status, res.data.code], [name, 401, 'GOOGLE_TOKEN_INVALID']);
        }
        for (const value of [false, 'true', undefined]) {
          expectError(await google(googleToken({ sub: 'qa-unverified', email: 'unverified@codex-qa.invalid', email_verified: value })), 403, 'GOOGLE_EMAIL_UNVERIFIED');
        }
        s.assert.equal(await s.User.countDocuments(), before + 1);

        // Not configured, or Google's keys unreachable: never fall back to an unchecked token.
        delete process.env.GOOGLE_CLIENT_ID;
        expectError(await google(googleToken()), 503, 'GOOGLE_UNAVAILABLE');
        process.env.GOOGLE_CLIENT_ID = GOOGLE_CLIENT;
        googleCertsDown = true;
        expectError(await google(googleToken()), 503, 'GOOGLE_UNAVAILABLE');
        googleCertsDown = false;

        // Email already used by a password account.
        const owner = await s.createTestUser({ fullName: 'Chủ Cũ', email: 'owner-google@codex-qa.invalid', password: 'QaPassword!310' });
        const area = await s.Area.create({ user: owner._id, name: 'Ruộng giữ nguyên', cropType: 'rice', areaSize: 1, areaUnit: 'ha', location: 'QA', currentStage: 'growing' });
        const ownerToken = googleToken({ sub: 'qa-owner', email: 'Owner-Google@codex-qa.invalid' });
        expectError(await google(ownerToken), 409, 'GOOGLE_LINK_REQUIRED');
        expectError(await link(ownerToken, 'WrongPassword!1'), 401, 'CURRENT_PASSWORD_INVALID');
        s.assert.equal((await link(ownerToken, undefined)).status, 400);
        s.assert.equal((await link(ownerToken, { $ne: null })).status, 400);
        expectError(await link(googleToken({ sub: 'qa-owner', email: 'owner-google@codex-qa.invalid' }, { key: otherKeys.privateKey }), 'QaPassword!310'), 401, 'GOOGLE_TOKEN_INVALID');
        expectError(await link(googleToken({ sub: 'qa-owner', email: 'nobody@codex-qa.invalid' }), 'QaPassword!310'), 401, 'CURRENT_PASSWORD_INVALID');
        s.assert.equal((await s.User.findById(owner._id)).googleId, undefined);

        const linked = await link(ownerToken, 'QaPassword!310');
        s.assert.deepEqual([linked.status, linked.data.data.user._id, linked.data.data.user.fullName, 'hasPassword' in linked.data.data.user], [200, String(owner._id), 'Chủ Cũ', false]);
        const areas = await s.request('GET', '/api/cultivation-areas', undefined, linked.data.data.token);
        s.assert.ok(JSON.stringify(areas.data).includes(String(area._id)));
        s.assert.equal((await google(ownerToken)).data.data.user._id, String(owner._id));
        s.assert.equal((await login('owner-google@codex-qa.invalid', 'QaPassword!310')).status, 200);
        s.assert.equal((await link(ownerToken, 'QaPassword!310')).status, 200);
        expectError(await google(googleToken({ sub: 'qa-intruder', email: 'owner-google@codex-qa.invalid' })), 409, 'GOOGLE_ACCOUNT_CONFLICT');
        expectError(await link(googleToken({ sub: 'qa-intruder', email: 'owner-google@codex-qa.invalid' }), 'QaPassword!310'), 409, 'GOOGLE_ACCOUNT_CONFLICT');

        // One Google account cannot be attached to a second local account.
        await s.createTestUser({ email: 'second-google@codex-qa.invalid', password: 'QaPassword!311' });
        expectError(await link(googleToken({ sub: 'qa-owner', email: 'second-google@codex-qa.invalid' }), 'QaPassword!311'), 409, 'GOOGLE_ACCOUNT_CONFLICT');

        // An admin email is never enough: password first, and the role stays what is stored.
        await s.createTestUser({ email: 'admin-google@codex-qa.invalid', password: 'QaPassword!312', role: 'admin' });
        const adminGoogle = googleToken({ sub: 'qa-admin', email: 'admin-google@codex-qa.invalid' });
        expectError(await google(adminGoogle), 409, 'GOOGLE_LINK_REQUIRED');
        s.assert.equal((await link(adminGoogle, 'QaPassword!312')).data.data.user.role, 'admin');

        // Locked accounts.
        const lockedUser = await s.createTestUser({ email: 'locked-google@codex-qa.invalid', password: 'QaPassword!313', isActive: false });
        expectError(await link(googleToken({ sub: 'qa-locked', email: 'locked-google@codex-qa.invalid' }), 'QaPassword!313'), 403, 'ACCOUNT_LOCKED');
        s.assert.equal((await s.User.findById(lockedUser._id)).googleId, undefined);
        const adminJwt = s.createToken(await s.User.findOne({ email: 'admin-google@codex-qa.invalid' }));
        const setActive = (isActive) => s.request('PATCH', '/api/admin/users/' + user._id + '/status', { isActive }, adminJwt);
        s.assert.equal((await setActive(false)).status, 200);
        expectError(await google(googleToken()), 403, 'ACCOUNT_LOCKED');
        s.assert.equal((await s.request('GET', '/api/auth/me', undefined, token)).status, 403);
        s.assert.equal((await setActive(true)).status, 200);
        s.assert.equal((await google(googleToken())).status, 200);

        // Simultaneous first sign-ins, and a race with password registration.
        s.freshWindow();
        const burst = await Promise.all(Array.from({ length: 8 }, () => s.request('POST', '/api/auth/google', { credential: googleToken({ sub: 'qa-burst', email: 'burst@codex-qa.invalid' }) })));
        s.assert.ok(burst.every((x) => [200, 201].includes(x.status)), JSON.stringify(burst.map((x) => x.status)));
        s.assert.equal(new Set(burst.map((x) => x.data.data.user._id)).size, 1);
        s.assert.equal(await s.User.countDocuments({ googleId: 'qa-burst' }), 1);
        const race = await Promise.all([
          s.request('POST', '/api/auth/google', { credential: googleToken({ sub: 'qa-race', email: 'race@codex-qa.invalid' }) }),
          s.request('POST', '/api/auth/register', { fullName: 'Race', email: 'race@codex-qa.invalid', password: 'QaPassword!314' }),
        ]);
        s.assert.deepEqual(race.map((x) => x.status).sort(), [201, 409]);
        s.assert.equal(await s.User.countDocuments({ email: 'race@codex-qa.invalid' }), 1);

        // Google-only account: password features stay closed until a password is set by email.
        s.assert.equal((await login('google1@codex-qa.invalid', 'QaPassword!315')).status, 401);
        s.assert.equal((await s.request('POST', '/api/auth/register', { fullName: 'X', email: 'google1@codex-qa.invalid', password: 'QaPassword!315' })).status, 409);
        s.freshWindow();
        const change = await s.request('PATCH', '/api/auth/change-password', { currentPassword: 'undefined', newPassword: 'QaPassword!315', confirmPassword: 'QaPassword!315' }, token);
        expectError(change, 400, 'PASSWORD_NOT_SET');
        const mails = s.sentEmails.length;
        s.assert.equal((await s.request('POST', '/api/auth/forgot-password', { email: 'google1@codex-qa.invalid' })).status, 200);
        await mailSettled();
        s.assert.equal(s.sentEmails.length, mails + 1);
        const reset = s.sentEmails.at(-1).text.match(/reset-password\/([a-f0-9]{64})/)[1];
        s.assert.equal((await s.request('POST', '/api/auth/reset-password/' + reset, { newPassword: 'QaPassword!315', confirmPassword: 'QaPassword!315' })).status, 200);
        s.assert.equal((await s.request('GET', '/api/auth/me', undefined, token)).status, 401);
        s.assert.equal((await login('google1@codex-qa.invalid', 'QaPassword!315')).status, 200);
        const both = await google(googleToken());
        s.assert.deepEqual([both.status, both.data.data.user._id, 'hasPassword' in both.data.data.user], [200, user._id, false]);
        const meAfter = await s.request('GET', '/api/auth/me', undefined, both.data.data.token);
        s.assert.equal('hasPassword' in meAfter.data.data.user, false);

        return { forgedTokensRejected: Object.keys(forged).length, linkedDataKept: true, burstAccounts: 1, passwordRecovery: true };
      }
    );

    await run(
      'GOOGLE-UI',
      'Google button on login and register with a stand-in for Google\'s script',
      'Sign-up, logout and login, cancel, linking, network errors, locked account, responsive layout',
      async () => {
        const shots = path.join(s.work, 'runtime', 'screenshots');
        const suffix = String(s.realNow());
        const claims = { sub: 'qa-ui-' + suffix, email: 'ui-' + suffix + '@codex-qa.invalid', name: 'Nông Hộ Giao Diện' };
        const gp = await openGooglePage({ width: 1440, height: 900 });
        const { page } = gp;
        try {
          s.freshWindow();
          await gp.open('/register');
          await expect(gp.button).toBeVisible();
          const options = await page.evaluate(() => ({ count: window.__gis.count, client: window.__gis.options.client_id, ...window.__gis.button }));
          s.assert.deepEqual([options.count, options.client, options.text, options.locale], [1, GOOGLE_CLIENT, 'continue_with', 'vi']);
          await page.screenshot({ path: path.join(shots, 'google-register-1440.png') });

          // Closing Google's window sends no callback: the page must stay usable.
          await gp.button.click();
          await page.waitForTimeout(300);
          await expect(gp.button).toBeEnabled();
          await expect(page.getByRole('alert')).toHaveCount(0);
          s.assert.equal(gp.apiCalls.length, 0);

          // First sign-up asks for nothing else.
          await gp.choose(googleToken(claims));
          await page.waitForURL('**/overview');
          await page.goto('http://127.0.0.1:' + s.frontendPort + '/change-password');
          await expect(page.getByRole('link', { name: 'Tạo mật khẩu qua email' })).toBeVisible();
          await expect(page.locator('#currentPassword')).toBeHidden();
          await page.screenshot({ path: path.join(shots, 'google-change-password.png') });

          // Log out, move between both pages without reloading, log in again.
          await gp.open('/overview');
          page.once('dialog', (dialog) => dialog.accept());
          await page.getByRole('button', { name: 'Đăng xuất', exact: true }).last().click();
          await page.waitForURL('**/login');
          await expect(gp.button).toBeVisible();
          await page.getByRole('link', { name: 'Đăng ký ngay' }).click();
          await page.waitForURL('**/register');
          await expect(gp.button).toHaveCount(1);
          s.assert.equal(await page.evaluate(() => window.__gis.count), 1);
          await gp.open('/login');
          await gp.choose(googleToken(claims));
          await page.waitForURL('**/overview');
          s.assert.equal(await s.User.countDocuments({ email: claims.email }), 1);

          // A Google-only user creates a password by email while still signed in, then uses it.
          s.freshWindow();
          await gp.open('/change-password');
          await page.getByRole('link', { name: 'Tạo mật khẩu qua email' }).click();
          await page.locator('input[name=email]').fill(claims.email);
          await page.getByRole('button', { name: 'Gửi liên kết khôi phục' }).click();
          await expect(page.getByRole('heading', { name: 'Kiểm tra email của bạn' })).toBeVisible();
          await mailSettled();
          await gp.open('/reset-password/' + s.sentEmails.at(-1).text.match(/reset-password\/([a-f0-9]{64})/)[1]);
          await page.locator('input[name=newPassword]').fill('QaPassword!321');
          await page.locator('input[name=confirmPassword]').fill('QaPassword!321');
          await page.getByRole('button', { name: 'Lưu mật khẩu mới' }).click();
          await page.getByRole('button', { name: 'Đăng nhập ngay' }).click();
          await page.waitForURL('**/login');
          await page.locator('input[name=email]').fill(claims.email);
          await page.locator('input[name=password]').fill('QaPassword!321');
          await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
          await page.waitForURL('**/overview');
          const both = await s.User.findOne({ email: claims.email });
          s.assert.deepEqual([both.googleId, both.role], [claims.sub, 'farmer']);
          await page.evaluate(() => localStorage.clear());

          // Loading state, then a failed API connection.
          await gp.open('/login');
          let release;
          const held = new Promise((resolve) => { release = resolve; });
          await gp.context.route('**/api/auth/google', async (route) => { await held; await route.abort('failed'); });
          await gp.choose(googleToken(claims));
          await expect(page.getByText('Đang đăng nhập bằng Google...')).toBeVisible();
          release();
          await expect(page.getByRole('alert')).toContainText('Không thể kết nối đến server.');
          await gp.context.unroute('**/api/auth/google');
          await expect(gp.button).toBeVisible();

          for (const [token, message] of [
            [googleToken({ ...claims, aud: 'other.invalid' }), 'không hợp lệ hoặc đã hết hạn'],
            [googleToken({ ...claims, email_verified: false }), 'chưa được xác minh'],
          ]) {
            await gp.choose(token);
            await expect(page.getByRole('alert')).toContainText(message);
          }
          await s.User.updateOne({ email: claims.email }, { isActive: false });
          await gp.choose(googleToken(claims));
          await expect(page.getByRole('alert')).toContainText('đã bị khóa');
          s.assert.equal(new URL(page.url()).pathname, '/login');

          // Existing password account: confirm it, cancel, wrong password, right password.
          s.freshWindow();
          const email = 'uilink-' + suffix + '@codex-qa.invalid';
          const owner = await s.createTestUser({ fullName: 'Chủ Cũ', email, password: 'QaPassword!320' });
          const ownerClaims = { sub: 'qa-uilink-' + suffix, email };
          await page.setViewportSize({ width: 375, height: 812 });
          await gp.choose(googleToken(ownerClaims));
          const form = page.getByRole('form', { name: 'Liên kết tài khoản Google' });
          await expect(form).toContainText(email);
          await expect(page.locator('input[name=email]')).toBeHidden();
          await page.screenshot({ path: path.join(shots, 'google-link-375.png') });
          await form.getByRole('button', { name: 'Hủy' }).click();
          await expect(gp.button).toBeVisible();
          await expect(page.locator('input[name=email]')).toBeVisible();
          await gp.choose(googleToken(ownerClaims));
          await form.getByLabel(/Mật khẩu hiện tại/).fill('WrongPassword!1');
          await form.getByRole('button', { name: 'Liên kết và đăng nhập' }).click();
          await expect(form.getByRole('alert')).toContainText('Mật khẩu hiện tại không đúng.');
          await form.getByLabel(/Mật khẩu hiện tại/).fill('QaPassword!320');
          await form.getByRole('button', { name: 'Liên kết và đăng nhập' }).click();
          await page.waitForURL('**/overview');
          s.assert.equal((await s.User.findById(owner._id)).googleId, ownerClaims.sub);
          await page.evaluate(() => localStorage.clear());

          // Google's script cannot load, then a retry succeeds.
          gp.scriptDown = true;
          await gp.open('/login');
          await expect(page.getByRole('alert')).toContainText('Không tải được đăng nhập Google');
          await expect(page.locator('input[name=email]')).toBeEnabled();
          gp.scriptDown = false;
          await page.getByRole('button', { name: 'Thử lại' }).click();
          await expect(gp.button).toBeVisible();

          for (const width of [320, 375, 768, 1440]) {
            for (const route of ['/login', '/register']) {
              await page.setViewportSize({ width, height: 812 });
              await gp.open(route);
              await expect(gp.button).toBeVisible();
              const box = await gp.button.boundingBox();
              s.assert.ok(box.x >= 0 && box.x + box.width <= width, route + ' ' + width);
              s.assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), route + ' overflow ' + width);
              if (width === 375) await page.screenshot({ path: path.join(shots, 'google' + route.replace('/', '-') + '-375.png'), fullPage: true });
            }
          }
          // Rotating the phone redraws the button at the new width.
          await page.setViewportSize({ width: 320, height: 640 });
          await expect.poll(async () => { const box = await gp.button.boundingBox(); return box && box.x >= 0 && box.x + box.width <= 320; }).toBe(true);
          s.assert.deepEqual(gp.pageerrors, []);
        } finally {
          await gp.context.close();
        }

        // Without a client ID the pages look and work as before, and Google is never contacted.
        const plain = await openGooglePage({ width: 1440, height: 900 }, { configured: false });
        try {
          await plain.open('/login');
          await expect(plain.page.locator('input[name=email]')).toBeVisible();
          await expect(plain.page.getByText('hoặc dùng email')).toHaveCount(0);
          s.assert.equal(plain.scriptRequests, 0);
        } finally {
          await plain.context.close();
        }
        return { viewports: [320, 375, 768, 1440], cancelSafe: true, linkedFromUi: true, hiddenWithoutClientId: true };
      }
    );

    // =========================================================================
    // PHASE 3.2 - 3.6 & PHASE 4: FULL BUSINESS FLOW, DASHBOARD SYNC & 2-ACCOUNT ISOLATION
    // =========================================================================
    let areaA1, areaA2, seasonA1, logA1, expA1, harA1, diagA1;
    let areaB1, seasonB1, logB1, expB1, harB1, diagB1;

    await run(
      'CORE-MODULES-AND-DASHBOARD-SYNC',
      'Areas (decimal ha & m2), Seasons (version 409 & cross-area guard), Logs (image mock), Costs/Harvests (idempotency & no static demo), Dashboard live updates',
      'All CRUD & constraints enforced; Dashboard reflects exact live totals before & after edits/deletes',
      async () => {
        // Farmer A creates 2 areas (decimal ha + decimal m2)
        const rArea1 = await s.request(
          'POST',
          '/api/cultivation-areas',
          { name: 'Ruộng Lúa A1', cropType: 'rice', areaSize: 0.35, areaUnit: 'ha', location: 'An Giang', currentStage: 'growing' },
          farmerA.token
        );
        s.assert.equal(rArea1.status, 201);
        areaA1 = rArea1.data.data;

        const rArea2 = await s.request(
          'POST',
          '/api/cultivation-areas',
          { name: 'Vườn Rau A2', cropType: 'vegetable', areaSize: 1250.5, areaUnit: 'm2', location: 'Đồng Tháp', currentStage: 'seedling' },
          farmerA.token
        );
        s.assert.equal(rArea2.status, 201);
        areaA2 = rArea2.data.data;

        // Season CRUD + optimistic version 409 check
        const rSea1 = await s.request(
          'POST',
          `/api/cultivation-areas/${areaA1.id}/seasons`,
          { name: 'Vụ Hè Thu A1', startDate: '2026-06-01', expectedEndDate: '2026-09-30', status: 'active' },
          farmerA.token
        );
        s.assert.equal(rSea1.status, 201);
        seasonA1 = rSea1.data.data;

        const rSeaUpd = await s.request(
          'PUT',
          `/api/cultivation-areas/${areaA1.id}/seasons/${seasonA1.id}`,
          { name: 'Vụ Hè Thu A1 Mới', startDate: '2026-06-01', expectedEndDate: '2026-09-30', status: 'active', version: seasonA1.version },
          farmerA.token
        );
        s.assert.equal(rSeaUpd.status, 200);

        const rSeaStale = await s.request(
          'PUT',
          `/api/cultivation-areas/${areaA1.id}/seasons/${seasonA1.id}`,
          { name: 'Ghi đè cũ', startDate: '2026-06-01', expectedEndDate: '2026-09-30', status: 'active', version: seasonA1.version },
          farmerA.token
        );
        s.assert.equal(rSeaStale.status, 409, 'Stale season version must return 409');

        // Cross-area season attachment must be rejected (404)
        const crossSeaExp = await s.request(
          'POST',
          `/api/cultivation-areas/${areaA2.id}/expenses`,
          { title: 'Chi sai mùa vụ', category: 'seed', amount: 100000, expenseDate: '2026-06-10', seasonId: seasonA1.id },
          farmerA.token
        );
        s.assert.equal(crossSeaExp.status, 404, 'Cannot attach record to season of another cultivation area');

        // FarmingLog with mocked Cloudinary image
        const logForm = new FormData();
        logForm.append('activityType', 'fertilizer');
        logForm.append('activityDate', '2026-06-08');
        logForm.append('content', 'Bón phân đợt 1 cho ruộng lúa A1');
        logForm.append('seasonId', seasonA1.id);
        logForm.append('images', new Blob([PNG_1X1], { type: 'image/png' }), 'field.png');
        const rLog = await s.request('POST', `/api/cultivation-areas/${areaA1.id}/farming-logs`, logForm, farmerA.token, true);
        s.assert.equal(rLog.status, 201);
        logA1 = rLog.data.data;
        s.assert.equal(logA1.images.length, 1);

        // Expense with Idempotency-Key replay (rapid double save must not duplicate)
        const idemKey = '11111111-2222-4333-8444-555555555555';
        const expPayload = {
          title: 'Phân NPK Hữu Cơ',
          category: 'fertilizer',
          amount: 400000,
          expenseDate: '2026-06-10',
          seasonId: seasonA1.id,
        };
        const rExp1 = await fetch(`http://127.0.0.1:${s.backendPort}/api/cultivation-areas/${areaA1.id}/expenses`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + farmerA.token, 'Idempotency-Key': idemKey },
          body: JSON.stringify(expPayload),
        });
        const rExp2 = await fetch(`http://127.0.0.1:${s.backendPort}/api/cultivation-areas/${areaA1.id}/expenses`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + farmerA.token, 'Idempotency-Key': idemKey },
          body: JSON.stringify(expPayload),
        });
        s.assert.equal(rExp1.status, 201);
        s.assert.equal(rExp2.status, 201);
        const jExp1 = await rExp1.json();
        const jExp2 = await rExp2.json();
        s.assert.equal(jExp1.data.id, jExp2.data.id, 'Idempotent replay must return the exact same record without duplicating');
        expA1 = jExp1.data;

        // Failed update (400 invalid amount) must preserve existing stored amount
        const badUpd = await s.request(
          'PUT',
          `/api/cultivation-areas/${areaA1.id}/expenses/${expA1.id}`,
          { amount: -500, version: expA1.version },
          farmerA.token
        );
        s.assert.equal(badUpd.status, 400);

        // Harvest (1.5 quintal = 150 kg, unitPrice = 800000/quintal => 1,200,000 VND)
        const rHar = await s.request(
          'POST',
          `/api/cultivation-areas/${areaA1.id}/harvests`,
          { title: 'Thu lúa sớm', harvestDate: '2026-06-25', quantity: 1.5, unit: 'quintal', unitPrice: 800000, seasonId: seasonA1.id },
          farmerA.token
        );
        s.assert.equal(rHar.status, 201);
        harA1 = rHar.data.data;

        // AI Diagnosis via mocked Gemini + Cloudinary
        const aiForm = new FormData();
        aiForm.append('cropType', 'Lúa');
        aiForm.append('cultivationAreaId', areaA1.id);
        aiForm.append('symptomDescription', 'Lá có vết hình thoi màu nâu');
        aiForm.append('images', new Blob([PNG_1X1], { type: 'image/png' }), 'leaf.png');
        const rDiag = await s.request('POST', '/api/ai-diagnosis', aiForm, farmerA.token, true);
        s.assert.equal(rDiag.status, 201);
        diagA1 = rDiag.data.data;

        // Verify Dashboard overview API & UI before and after mutation
        const dash1 = await s.request('GET', '/api/dashboard/overview', undefined, farmerA.token);
        s.assert.equal(dash1.status, 200);
        s.assert.equal(dash1.data.data.stats.totalAreas, 2);
        s.assert.equal(dash1.data.data.stats.totalCost, 400000);
        s.assert.equal(dash1.data.data.stats.totalHarvest, 1200000);
        s.assert.equal(dash1.data.data.stats.totalHarvestQuantity, 150);
        s.assert.equal(dash1.data.data.stats.estimatedProfit, 800000);
        s.assert.equal(dash1.data.data.recentDiagnoses[0].result.mainDiagnosis, 'Bệnh đạo ôn lá lúa QA');

        // Edit expense 400k -> 500k and verify Dashboard updates immediately
        const okUpd = await s.request(
          'PUT',
          `/api/cultivation-areas/${areaA1.id}/expenses/${expA1.id}`,
          { amount: 500000, version: expA1.version },
          farmerA.token
        );
        s.assert.equal(okUpd.status, 200);
        const dash2 = await s.request('GET', '/api/dashboard/overview', undefined, farmerA.token);
        s.assert.equal(dash2.data.data.stats.totalCost, 500000);
        s.assert.equal(dash2.data.data.stats.estimatedProfit, 700000);

        return {
          dashboardBeforeEdit: dash1.data.data.stats,
          dashboardAfterEdit: dash2.data.data.stats,
          idempotentSingleRecord: true,
          staleSeason409: true,
          crossAreaSeason404: true,
        };
      }
    );

    await run(
      'CROSS-TENANT-AUTHORIZATION-MATRIX',
      'Farmer A vs Farmer B isolation across Areas, Seasons, Logs, Expenses, Harvests, Reports, AI Diagnosis, and Admin',
      'Every cross-account read/write/archive/report access is denied (403/404) with zero DB mutation',
      async () => {
        // Seed Farmer B's private data
        areaB1 = (
          await s.request(
            'POST',
            '/api/cultivation-areas',
            { name: 'Khu Riêng Của B', cropType: 'durian', areaSize: 2, areaUnit: 'ha', location: 'Tiền Giang', currentStage: 'flowering' },
            farmerB.token
          )
        ).data.data;
        seasonB1 = (
          await s.request(
            'POST',
            `/api/cultivation-areas/${areaB1.id}/seasons`,
            { name: 'Vụ Sầu Riêng B', startDate: '2026-05-01', expectedEndDate: '2026-11-30', status: 'active' },
            farmerB.token
          )
        ).data.data;
        logB1 = (
          await s.request(
            'POST',
            `/api/cultivation-areas/${areaB1.id}/farming-logs`,
            { activityType: 'note', activityDate: '2026-06-10', content: 'Nhật ký bí mật B' },
            farmerB.token
          )
        ).data.data;
        expB1 = (
          await s.request(
            'POST',
            `/api/cultivation-areas/${areaB1.id}/expenses`,
            { title: 'Chi phí riêng B', category: 'fertilizer', amount: 900000, expenseDate: '2026-06-11' },
            farmerB.token
          )
        ).data.data;
        harB1 = (
          await s.request(
            'POST',
            `/api/cultivation-areas/${areaB1.id}/harvests`,
            { title: 'Thu riêng B', harvestDate: '2026-06-20', quantity: 300, unit: 'kg', unitPrice: 60000 },
            farmerB.token
          )
        ).data.data;
        const bAiForm = new FormData();
        bAiForm.append('cropType', 'Sầu riêng');
        bAiForm.append('symptomDescription', 'Chẩn đoán riêng B');
        bAiForm.append('images', new Blob([PNG_1X1], { type: 'image/png' }), 'b.png');
        diagB1 = (await s.request('POST', '/api/ai-diagnosis', bAiForm, farmerB.token, true)).data.data;

        const probes = [
          ['GET', `/api/cultivation-areas/${areaB1.id}`],
          ['PUT', `/api/cultivation-areas/${areaB1.id}`, { name: 'Hack B', version: 0 }],
          ['PATCH', `/api/cultivation-areas/${areaB1.id}/archive`],
          ['GET', `/api/cultivation-areas/${areaB1.id}/seasons`],
          ['PUT', `/api/cultivation-areas/${areaB1.id}/seasons/${seasonB1.id}`, { name: 'Hack', version: 0 }],
          ['PATCH', `/api/cultivation-areas/${areaB1.id}/seasons/${seasonB1.id}/archive`],
          ['GET', `/api/cultivation-areas/${areaB1.id}/farming-logs`],
          ['PUT', `/api/cultivation-areas/${areaB1.id}/farming-logs/${logB1.id}`, { content: 'Hack', version: 0 }],
          ['PATCH', `/api/cultivation-areas/${areaB1.id}/farming-logs/${logB1.id}/archive`],
          ['GET', `/api/cultivation-areas/${areaB1.id}/expenses`],
          ['PUT', `/api/cultivation-areas/${areaB1.id}/expenses/${expB1.id}`, { amount: 1, version: 0 }],
          ['PATCH', `/api/cultivation-areas/${areaB1.id}/expenses/${expB1.id}/archive`],
          ['GET', `/api/cultivation-areas/${areaB1.id}/harvests`],
          ['PUT', `/api/cultivation-areas/${areaB1.id}/harvests/${harB1.id}`, { quantity: 1, version: 0 }],
          ['PATCH', `/api/cultivation-areas/${areaB1.id}/harvests/${harB1.id}/archive`],
          ['GET', `/api/reports/summary?cultivationAreaId=${areaB1.id}`],
          ['GET', `/api/reports/details?cultivationAreaId=${areaB1.id}&type=expense`],
          ['GET', `/api/ai-diagnosis/${diagB1.id || diagB1._id}`],
          ['PATCH', `/api/ai-diagnosis/${diagB1.id || diagB1._id}/archive`],
          ['PATCH', `/api/admin/users/${farmerB.user._id || farmerB.user.id}/status`, { isActive: false }],
        ];

        const statuses = [];
        for (const [m, url, body] of probes) {
          const r = await s.request(m, url, body, farmerA.token);
          s.assert.ok([403, 404].includes(r.status), `Expected 403/404 for Farmer A -> ${m} ${url}, got ${r.status}`);
          statuses.push(`${m} ${url.split('?')[0]} -> ${r.status}`);
        }

        // Verify Farmer B's data remained 100% intact
        const bCheck = await s.request('GET', `/api/reports/summary?cultivationAreaId=${areaB1.id}`, undefined, farmerB.token);
        s.assert.equal(bCheck.status, 200);
        s.assert.equal(bCheck.data.data.summary.totalExpenses, 900000);
        s.assert.equal(bCheck.data.data.summary.totalRevenue, 18000000);

        return { probesChecked: probes.length, allDenied403or404: true, farmerBDataIntact: true };
      }
    );

    await run(
      'SEARCH-SHORTCUT',
      'Function search opens with Ctrl+K and Cmd+K',
      'Shortcut is consumed and focuses the search input; Esc closes it; open dialogs and small screens are left alone',
      async () => {
        const fp = await openBrowserPage({ viewport: { width: 1440, height: 900 }, token: farmerA.token, user: farmerA.user });
        try {
          const { page } = fp;
          await page.goto('http://127.0.0.1:' + s.frontendPort + '/overview');
          const input = page.getByLabel('Tìm kiếm chức năng', { exact: true });
          const suggestion = page.locator('header li').filter({ hasText: 'Báo cáo' });
          await expect(input).toBeVisible();
          await page.evaluate(() => window.addEventListener('keydown', (e) => {
            if (e.key.toLowerCase() === 'k') window.__qaPrevented = e.defaultPrevented;
          }));
          for (const shortcut of ['Control+k', 'Meta+k', 'Control+K']) {
            await page.keyboard.press(shortcut);
            await expect(input).toBeFocused();
            s.assert.equal(await page.evaluate(() => window.__qaPrevented), true, shortcut);
            await page.keyboard.type('báo cáo');
            await expect(input).toHaveValue('báo cáo');
            await expect(suggestion).toBeVisible();
            await page.keyboard.press('Escape');
            await expect(suggestion).toHaveCount(0);
            await expect(input).not.toBeFocused();
          }
          for (const other of ['k', 'Control+Shift+k', 'Control+Alt+k']) {
            await page.keyboard.press(other);
            await expect(input).not.toBeFocused();
          }
          await page.keyboard.press('Control+k');
          await page.keyboard.type('báo cáo');
          await page.keyboard.press('Enter');
          await expect(page).toHaveURL(/\/reports$/);

          await page.locator('[data-chatbot-launcher]').click();
          await expect(page.getByRole('dialog')).toBeVisible();
          await page.keyboard.press('Control+k');
          await expect(input).not.toBeFocused();
          s.assert.equal(await page.evaluate(() => window.__qaPrevented), true);
          await page.keyboard.press('Escape');
          await expect(page.getByRole('dialog')).toHaveCount(0);

          await page.setViewportSize({ width: 375, height: 812 });
          await expect(input).toBeHidden();
          await page.keyboard.press('Control+k');
          s.assert.equal(await page.evaluate(() => window.__qaPrevented), false);
          s.assert.deepEqual(fp.pageErrors ?? fp.pageerrors ?? [], []);
          return { shortcuts: ['Ctrl+K', 'Cmd+K'], escapeCloses: true, dialogRespected: true, mobileUntouched: true };
        } finally {
          await fp.context.close();
        }
      }
    );

    // =========================================================================
    // PHASE 5: THREE-VIEWPORT UI SWEEP (1440px Desktop, 768px Tablet, 375px Mobile)
    // =========================================================================
    for (const [vpName, vp] of [
      ['DESKTOP-1440', { width: 1440, height: 900 }],
      ['TABLET-768', { width: 768, height: 1024 }],
      ['MOBILE-375', { width: 375, height: 812 }],
    ]) {
      await run(
        'UI-SWEEP-' + vpName,
        `UI sweep & direct route reload at ${vp.width}x${vp.height} (Farmer & Admin routes)`,
        'No horizontal overflow, no NaN/Infinity/undefined, no JS pageerror, no infinite API loop, no blank screen',
        async () => {
          const farmerRoutes = [
            '/overview',
            '/cultivation-areas',
            `/cultivation-areas/${areaA1.id}`,
            '/costs-harvests',
            '/farming-logs',
            '/weather',
            '/diagnosis',
            '/reports',
            '/drafts',
            '/profile',
            '/help',
          ];
          const fp = await openBrowserPage({ viewport: vp, token: farmerA.token, user: farmerA.user });
          const checked = [];
          try {
            for (const route of farmerRoutes) {
              fp.apiCalls.length = 0;
              await fp.page.goto('http://127.0.0.1:' + s.frontendPort + route, { waitUntil: 'domcontentloaded' });
              await expect(fp.page.locator('h1:visible, h2:visible').first()).toBeVisible({ timeout: 12000 });
              await fp.page.waitForTimeout(350);
              const metrics = await fp.page.evaluate(() => ({
                scrollWidth: document.documentElement.scrollWidth,
                clientWidth: document.documentElement.clientWidth,
                text: document.body.innerText,
              }));
              s.assert.ok(
                metrics.scrollWidth <= metrics.clientWidth + 2,
                `${vpName} ${route} overflow: ${metrics.scrollWidth} > ${metrics.clientWidth}`
              );
              s.assert.ok(metrics.text.trim().length > 30, `${vpName} ${route} blank screen`);
              s.assert.equal(/\b(?:NaN|Infinity|undefined)\b/.test(metrics.text), false, `${vpName} ${route} has NaN/Infinity/undefined`);
              s.assert.equal(/Dữ liệu minh họa/.test(metrics.text), false, `${vpName} ${route} still displays static demo badge`);
              s.assert.ok(fp.apiCalls.length < 40, `${vpName} ${route} excessive API calls (${fp.apiCalls.length})`);
              checked.push(route);
            }
            await fp.page.screenshot({
              path: path.join(s.work, 'runtime', 'screenshots', `farmer-overview-${vp.width}.png`),
              fullPage: false,
            });
            s.assert.deepEqual(fp.pageerrors, []);
            s.assert.deepEqual(fp.failedAssets, []);
          } finally {
            await fp.context.close();
          }

          const adminRoutes = ['/admin', '/admin/users', '/admin/cultivation-areas', '/admin/activities', '/admin/feedback'];
          const ap = await openBrowserPage({ viewport: vp, token: adminUser.token, user: adminUser.user });
          try {
            for (const route of adminRoutes) {
              ap.apiCalls.length = 0;
              await ap.page.goto('http://127.0.0.1:' + s.frontendPort + route, { waitUntil: 'domcontentloaded' });
              await expect(ap.page.locator('h1:visible, h2:visible').first()).toBeVisible({ timeout: 12000 });
              await ap.page.waitForTimeout(300);
              const metrics = await ap.page.evaluate(() => ({
                scrollWidth: document.documentElement.scrollWidth,
                clientWidth: document.documentElement.clientWidth,
                text: document.body.innerText,
              }));
              s.assert.ok(
                metrics.scrollWidth <= metrics.clientWidth + 2,
                `${vpName} ${route} overflow: ${metrics.scrollWidth} > ${metrics.clientWidth}`
              );
              s.assert.equal(/\b(?:NaN|Infinity|undefined)\b/.test(metrics.text), false, `${vpName} ${route} has NaN/Infinity/undefined`);
              s.assert.ok(ap.apiCalls.length < 40, `${vpName} ${route} excessive API calls`);
              checked.push(route);
            }
            s.assert.deepEqual(ap.pageerrors, []);
            s.assert.deepEqual(ap.failedAssets, []);
          } finally {
            await ap.context.close();
          }

          return { viewport: `${vp.width}x${vp.height}`, routesVerified: checked.length };
        }
      );
    }
  } catch (err) {
    s.results.push({ id: 'REL11-ENVIRONMENT', status: 'BLOCKED', assertion: err.stack || err.message });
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
    const out = path.join(s.work, 'runtime', 'results.json');
    fs.writeFileSync(out, JSON.stringify(s.redact({ counts, total: s.results.length, results: s.results, audit: s.audit }), null, 2));
    console.log('RELEASE11_RESULTS ' + JSON.stringify({ counts, total: s.results.length, out }));
    process.exitCode = counts.FAIL || counts.BLOCKED ? 1 : 0;
  }
})();
