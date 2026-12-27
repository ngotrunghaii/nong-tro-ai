'use strict';
const s = require('../independent-codex/session.cjs'), net = require('node:net'), crypto = require('node:crypto');
const { Writable } = require('node:stream');

module.exports = async () => {
  await s.selfCheck();
  s.br('dotenv').config = () => { s.audit.dotenvCalls++; return { parsed: {} }; };

  // Synthetic environment variables (no real secrets, no external access)
  Object.assign(process.env, {
    FRONTEND_URL: 'http://127.0.0.1:5173',
    CLOUDINARY_CLOUD_NAME: 'synthetic-cloud',
    CLOUDINARY_API_KEY: 'synthetic-key',
    CLOUDINARY_API_SECRET: 'synthetic-secret',
    JWT_SECRET: s.secret,
    NODE_ENV: 'production'
  });

  // Cloudinary Boundary Mock
  s.cloudinaryUploadCalls = [];
  s.cloudinaryDeleteCalls = [];
  s.cloudinaryMode = null; // 'success' | 'failure'

  const { v2: cloudinary } = s.br('cloudinary');
  cloudinary.config({
    cloud_name: 'synthetic-cloud',
    api_key: 'synthetic-key',
    api_secret: 'synthetic-secret'
  });

  cloudinary.uploader.upload_stream = (options, cb) => {
    s.cloudinaryUploadCalls.push({ case: s.current?.id, options });
    return new Writable({
      write(chunk, enc, next) { next(); },
      final(cbStream) {
        if (s.cloudinaryMode === 'failure') {
          s.cloudinaryMode = null;
          cb(new Error('Cloudinary synthetic storage failure'));
        } else {
          cb(null, {
            asset_id: 'fake-asset-' + Date.now(),
            public_id: 'fake-public-id-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
            secure_url: 'https://res.cloudinary.com/synthetic/image/upload/v1234/nongtro-ai/cultivation/area.png',
            format: 'png',
            bytes: 1024,
            width: 400,
            height: 300,
            version: 1,
            original_filename: 'area.png'
          });
        }
        cbStream();
      }
    });
  };

  cloudinary.uploader.destroy = async (publicId) => {
    s.cloudinaryDeleteCalls.push({ case: s.current?.id, publicId });
    return { result: 'ok' };
  };

  // Mongo Memory Server
  s.assert.ok(s.fs.existsSync(process.env.MONGOMS_SYSTEM_BINARY), 'Cached Mongo binary required; download forbidden');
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
    instance: { ip: '127.0.0.1', port, dbName: 'codex_cultivation_qa', dbPath, args: ['--setParameter', 'enableTestCommands=1'] }
  });

  const uri = s.mongo.getUri('codex_cultivation_qa');
  s.assert.equal(new URL(uri).hostname, '127.0.0.1');
  process.env.MONGODB_URI = uri;

  await s.mongoose.connect(uri);
  s.assert.equal(s.mongoose.connection.name, 'codex_cultivation_qa');

  ({ default: s.User } = await s.importFile('backend/src/models/User.js'));
  ({ default: s.CultivationArea } = await s.importFile('backend/src/models/CultivationArea.js'));
  ({ default: s.authRouter } = await s.importFile('backend/src/routes/authRoutes.js'));
  ({ default: s.cultivationRouter } = await s.importFile('backend/src/routes/cultivationArea.routes.js'));
  const { errorMiddleware, notFound } = await s.importFile('backend/src/middleware/errorMiddleware.js');
  await s.User.init();
  await s.CultivationArea.init();

  const express = s.br('express');
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  s.allowed = (method, route) => {
    if (route.startsWith('/api/cultivation-areas')) return true;
    return [
      'POST /api/auth/login',
      'GET /api/auth/me',
      'GET /api/dashboard/overview',
      'GET /api/weather/overview'
    ].includes(method + ' ' + route);
  };

  app.use((req, res, next) => s.allowed(req.method, req.path) ? next() : res.status(404).json({ success: false, message: 'QA_ENDPOINT_DENIED' }));

  // Dashboard mock overview so UI navbar/stats don't error
  app.get('/api/dashboard/overview', (req, res) => {
    return res.status(200).json({
      success: true,
      message: 'Lấy dữ liệu thành công',
      data: {
        stats: {
          totalAreas: 3,
          totalCost: 15000000,
          totalHarvest: 2,
          totalHarvestQuantity: 5200,
          estimatedProfit: 35000000
        },
        recentActivities: [],
        areas: []
      }
    });
  });

  app.get('/api/weather/overview', (req, res) => {
    return res.status(200).json({ success: true, data: { areas: [], alerts: [] } });
  });

  app.get('/api/cultivation-areas/:id/seasons', (req, res) => {
    return res.status(200).json({ success: true, data: { items: [], pagination: { totalItems: 0 } } });
  });

  app.get('/api/cultivation-areas/:id/farming-logs', (req, res) => {
    return res.status(200).json({ success: true, data: { items: [], pagination: { totalItems: 0 } } });
  });

  app.use(express.json({ limit: '100kb' }));
  app.use(express.urlencoded({ extended: true, limit: '100kb' }));
  app.use('/api/auth', s.authRouter);
  app.use('/api/cultivation-areas', s.cultivationRouter);
  app.use(notFound);
  app.use(errorMiddleware);

  s.server = await new Promise(r => { const server = app.listen(0, '127.0.0.1', () => r(server)); });
  s.backendPort = s.server.address().port;
  s.assert.notEqual(s.backendPort, 5000);
  s.ports.add(s.backendPort);

  s.createTestUser = async (attrs = {}) => {
    const password = attrs.password || s.password;
    const user = new s.User({
      fullName: attrs.fullName || 'Codex QA Farmer',
      email: attrs.email || ('farmer-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6) + '@codex-qa.invalid'),
      phone: attrs.phone !== undefined ? attrs.phone : '0912345678',
      password,
      role: attrs.role || 'farmer',
      isActive: attrs.isActive !== undefined ? attrs.isActive : true,
      avatar: attrs.avatar || '',
      authVersion: attrs.authVersion !== undefined ? attrs.authVersion : 0,
      passwordChangedAt: attrs.passwordChangedAt || null
    });
    await user.save();
    return user;
  };

  s.createToken = (user, customClaims = {}) => {
    const payload = {
      id: user._id.toString(),
      role: user.role,
      authVersion: user.authVersion ?? 0,
      ...customClaims
    };
    return s.jwt.sign(payload, s.secret, { expiresIn: '1h' });
  };

  s.request = async (method, route, body, token, isFormData = false) => {
    s.assert.ok(s.allowed(method, route), 'QA endpoint denied: ' + method + ' ' + route);
    const headers = {};
    if (token) headers['Authorization'] = 'Bearer ' + token;

    let fetchBody;
    if (body !== undefined) {
      if (isFormData) {
        fetchBody = body;
      } else if (typeof body === 'string') {
        headers['Content-Type'] = 'application/json';
        fetchBody = body;
      } else {
        headers['Content-Type'] = 'application/json';
        fetchBody = JSON.stringify(body);
      }
    }

    const r = await fetch('http://127.0.0.1:' + s.backendPort + route, {
      method,
      headers,
      body: fetchBody,
      redirect: 'error'
    });

    const text = await r.text();
    let data;
    try { data = JSON.parse(text); } catch { data = { nonJson: text }; }

    s.apiEvidence.push({
      case: s.current?.id,
      method,
      route,
      status: r.status,
      body: s.redact(data)
    });
    return { status: r.status, data, headers: r.headers };
  };

  s.enableFailCommand = async (commandName = 'insert') => {
    await s.mongoose.connection.db.admin().command({
      configureFailPoint: 'failCommand',
      mode: { times: 1 },
      data: {
        failCommands: [commandName],
        errorCode: 11000
      }
    });
  };

  s.disableFailCommand = async () => {
    try {
      await s.mongoose.connection.db.admin().command({
        configureFailPoint: 'failCommand',
        mode: 'off'
      });
    } catch {}
  };

  s.audit.environment = {
    mongoHost: '127.0.0.1',
    mongoPort: port,
    dbName: s.mongoose.connection.name,
    backendHost: '127.0.0.1',
    backendPort: s.backendPort,
    originalCultivationRouter: true,
    originalCultivationModel: true,
    cloudinaryBoundary: 'Mocked in-memory stream & destroy, zero network',
    bodyLimit: '100kb',
    fullAppImported: false,
    downloadDisabled: true
  };
  await require('../notify-mount.cjs')();
};
