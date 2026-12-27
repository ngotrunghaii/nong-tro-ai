'use strict';
const s = require('../independent-codex/session.cjs'), net = require('node:net'), crypto = require('node:crypto');
module.exports = async () => {
  await s.selfCheck();
  s.br('dotenv').config = () => { s.audit.dotenvCalls++; return { parsed: {} }; };
  Object.assign(process.env, {
    EMAIL_HOST: 'qa-mail.invalid',
    EMAIL_PORT: '2525',
    EMAIL_USER: 'qa-synthetic-user',
    EMAIL_PASS: 'qa-synthetic-password',
    EMAIL_FROM: 'qa@codex-qa.invalid',
    FRONTEND_URL: 'https://qa-frontend.invalid',
  });
  s.mailbox = []; s.mailAttempts = []; s.appLogs = []; s.mailMode = null; s.mailTransportCalls = 0; s.qaTokens = new Set();
  if (s.realSmtp) { await s.realSmtp.install(); } else {
  s.br('nodemailer').createTransport = () => {
    s.mailTransportCalls++;
    return {
      sendMail: async options => {
        s.assert.match(options.to, /@codex-qa\.invalid$/);
        const mode = s.mailMode; s.mailMode = null;
        s.mailAttempts.push({ case: s.current?.id, to: options.to, mode: mode || 'capture', accepted: mode !== 'failure' });
        if(mode==='pause-failure'){s.mailGate.mail=options;s.mailGate.entered.release();await s.mailGate.promise;throw Error('QA_SMTP_FAILURE synthetic internal detail');}
        if (mode === 'failure') throw Error('QA_SMTP_FAILURE synthetic internal detail');
        if (mode === 'failure-cleanup-db-fail') {
          await s.mongoose.connection.db.admin().command({
            configureFailPoint: 'failCommand',
            mode: { times: 1 },
            data: { failCommands: ['update'], errorCode: 2 }
          });
          throw Error('QA_SMTP_FAILURE synthetic internal detail');
        }
        s.mailbox.push({ ...options });
        return { accepted: [options.to], messageId: 'qa-memory-only' };
      }
    };
  };
  }
  for (const method of ['log', 'error']) {
    const original = console[method];
    console[method] = (...args) => {
      if (/^Reset email |^Reset password email sent|^Lỗi khi gửi email đặt lại mật khẩu/.test(String(args[0]))) {
        s.appLogs.push({ case: s.current?.id, level: method, message: args.map(String).join(' ') });
      }
      original.apply(console, args);
    };
  }
  s.assert.ok(s.fs.existsSync(process.env.MONGOMS_SYSTEM_BINARY), 'Cached Mongo required; download forbidden');
  const probe = net.createServer();
  await new Promise(r => probe.listen(0, '127.0.0.1', r));
  const port = probe.address().port;
  await new Promise(r => probe.close(r));
  s.ports.add(port);
  const dbPath = s.path.join(s.work, 'runtime/mongo-' + s.realNow());
  s.fs.mkdirSync(dbPath, { recursive: true });
  const { MongoMemoryServer } = s.qr('mongodb-memory-server');
  s.mongo = await MongoMemoryServer.create({
    binary: { systemBinary: process.env.MONGOMS_SYSTEM_BINARY },
    instance: { ip: '127.0.0.1', port, dbName: 'codex_password_reset_email_qa', dbPath, args: ['--setParameter', 'enableTestCommands=1'] }
  });
  const uri = s.mongo.getUri('codex_password_reset_email_qa');
  s.assert.equal(new URL(uri).hostname, '127.0.0.1');
  process.env.MONGODB_URI = uri;
  await s.mongoose.connect(uri);
  s.assert.equal(s.mongoose.connection.name, 'codex_password_reset_email_qa');
  ({ default: s.User } = await s.importFile('backend/src/models/User.js'));
  ({ default: s.router } = await s.importFile('backend/src/routes/authRoutes.js'));
  const { errorMiddleware, notFound } = await s.importFile('backend/src/middleware/errorMiddleware.js');
  await s.User.init();
  const express = s.br('express'), app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  s.allowed = (method, route) => [
    'POST /api/auth/forgot-password',
    'POST /api/auth/login',
    'GET /api/auth/me',
    'POST /api/auth/reset-password',
    'PATCH /api/auth/change-password',
    'POST /api/auth/register',
  ].includes(method + ' ' + route) || (method === 'POST' && route.startsWith('/api/auth/reset-password/'));
  s.hostObservations=[];app.use((req,res,next)=>{if(req.path==='/api/auth/forgot-password')s.hostObservations.push({host:req.headers.host,forwardedHost:req.headers['x-forwarded-host']||null});next();});
  app.use((req, res, next) => s.allowed(req.method, req.path) ? next() : res.status(404).json({ success: false, message: 'QA_ENDPOINT_DENIED' }));
  app.use(express.json({ limit: '100kb' }));
  app.use(express.urlencoded({ extended: true, limit: '100kb' }));
  app.use('/api/auth', s.router);
  app.use(notFound);
  app.use(errorMiddleware);
  s.server = await new Promise(r => { const server = app.listen(0, '127.0.0.1', () => r(server)); });
  if (s.realSmtp) { const close=s.server.close.bind(s.server); s.server.close=callback=>{s.realSmtp.stop().then(()=>close(callback));return s.server;}; }
  s.backendPort = s.server.address().port;
  s.assert.notEqual(s.backendPort, 5000);
  s.ports.add(s.backendPort);
  s.cleanPath = route => route.replace(/(\/reset-password\/)[^/?]+/g, '$1[qa-token]');
  s.request = async (method, route, body, token, raw = false) => {
    s.assert.ok(s.allowed(method, route), 'QA endpoint denied: ' + method + ' ' + route);
    const mail = s.mailTicket();
    if (route === '/api/auth/forgot-password') s.publicForgotStatus = null;
    const r = await fetch('http://127.0.0.1:' + s.backendPort + route, {
      method,
      headers: { 'Content-Type': 'application/json', 'x-qa-mail': mail.id, ...(token ? { Authorization: 'Bearer ' + token } : {}) },
      body: body === undefined ? undefined : raw ? body : JSON.stringify(body),
      redirect: 'error'
    });
    const data = await r.json();
    if (route === '/api/auth/forgot-password') s.publicForgotStatus = r.status;
    await mail.done();
    s.apiEvidence.push({ case: s.current?.id, method, route: s.cleanPath(route), status: r.status, body: s.redact(data), retryAfter: r.headers.get('retry-after') });
    return { status: r.status, data };
  };
  // The API answers before SMTP finishes; each ticket waits for its own request's mail work.
  const mailWork = new Map(); let mailId = 0;
  s.mailTicket = () => { const id = String(++mailId); return { id, done: () => mailWork.get(id) }; };
  s.forgot = (body, raw = false) => s.request('POST', '/api/auth/forgot-password', body, undefined, raw);
  s.reset = (token, body, raw = false) => s.request('POST', '/api/auth/reset-password/' + encodeURIComponent(token), body, undefined, raw);
  s.forgotCalls = 0; s.resetCalls = 0;
  for (const [route, key] of [['/forgot-password', 'forgotCalls'], ['/reset-password/:token', 'resetCalls']]) {
    const layer = s.router.stack.find(l => l.route?.path === route).route.stack.at(-1);
    const original = layer.handle;
    layer.handle = (req, res, next) => { s[key]++; const work = original(req, res, next); mailWork.set(req.headers['x-qa-mail'], work); return work; };
  }
  s.metrics = { queries: 0, hashes: 0 };
  s.mongoose.set('debug', (collection, method) => { if (collection === 'users' && method === 'findOne') s.metrics.queries++; });
  const { default: bcrypt } = await s.importFile('backend/node_modules/bcryptjs/index.js');
  const hash = bcrypt.hash;
  bcrypt.hash = function (...args) { s.metrics.hashes++; return hash.apply(this, args); };
  s.emailToken = mail => {
    const matches = [...mail.text.matchAll(/\/reset-password\/([a-f0-9]{64})/g)];
    s.assert.equal(matches.length, 1);
    s.qaTokens.add(matches[0][1]);
    return matches[0][1];
  };
  s.mailSummary = mail => {
    const token = s.emailToken(mail), hide = v => v.replaceAll(token, '[qa-reset-token]');
    return {
      to: mail.to,
      subject: mail.subject,
      text: hide(mail.text),
      html: hide(mail.html),
      tokenLength: token.length,
      tokenFingerprint: crypto.createHash('sha256').update(token).digest('hex').slice(0, 16)
    };
  };
  s.audit.environment = {
    mongoHost: '127.0.0.1',
    mongoPort: port,
    dbName: s.mongoose.connection.name,
    backendHost: '127.0.0.1',
    backendPort: s.backendPort,
    originalAuthRouter: true,
    originalUserModel: true,
    originalEmailService: true,
    emailBoundary: s.realSmtp ? 'Real Nodemailer ESM sendMail + native loopback SMTP, AUTH/MIME/envelope observed' : 'nodemailer.createTransport/sendMail memory transport only',
    bodyLimit: '100kb',
    fullAppImported: false,
    downloadDisabled: true,
    applicationImportedAfterChecks: true
  };
  await require('../notify-mount.cjs')();
};
