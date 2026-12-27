'use strict';
const s = require('../independent-codex/session.cjs'), net = require('node:net'), crypto = require('node:crypto');
const { Writable } = require('node:stream');

module.exports = async () => {
  await s.selfCheck();
  s.br('dotenv').config = () => { s.audit.dotenvCalls++; return { parsed: {} }; };

  // Synthetic environment variables (no real secrets, no external access)
  Object.assign(process.env, {
    FRONTEND_URL: 'http://127.0.0.1:5173',
    CLOUDINARY_CLOUD_NAME: 'synthetic',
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
    cloud_name: 'synthetic',
    api_key: 'synthetic-key',
    api_secret: 'synthetic-secret'
  });

  s.cloudinarySequence=0;s.cloudinaryPlan=[];
  cloudinary.uploader.upload_stream=(options,cb)=>{
    const sequence=++s.cloudinarySequence,plan=s.cloudinaryPlan.shift()||{},mode=s.cloudinaryMode;s.cloudinaryMode=null;
    const publicId=plan.publicId||('nongtro-ai/avatars/fake-public-id-fake-avatar-'+sequence);
    const result={asset_id:'qa-asset-'+sequence,public_id:publicId,secure_url:'https://res.cloudinary.com/synthetic/image/upload/v1234/'+publicId+'.png',resource_type:'image',format:'png',bytes:70,width:1,height:1,version:1,original_filename:'avatar.png'};
    const call={case:s.current?.id,options,sequence,publicId,url:result.secure_url,bytes:0};s.cloudinaryUploadCalls.push(call);
    return new Writable({write(chunk,enc,next){call.bytes+=chunk.length;next();},final(done){
      (async()=>{plan.seen?.release();if(plan.gate)await plan.gate.promise;
        if(mode==='failure'||plan.failure)cb(Error('Cloudinary synthetic storage failure'));
        else cb(null,result);done();
      })().catch(e=>{cb(e);done();});
    }});
  };

  cloudinary.uploader.destroy = async (publicId) => {
    s.cloudinaryDeleteCalls.push({ case: s.current?.id, publicId });
    return { result: 'ok' };
  };

  // QA-only external database attachment for process-restart tests. No application config.
  let uri, port;
  if (s.externalMongoUri) {
    const target = new URL(s.externalMongoUri);
    s.assert.equal(target.hostname, '127.0.0.1');
    s.assert.equal(target.pathname, '/codex_profile_fix');
    port = Number(target.port); s.assert.notEqual(port, 27017); s.ports.add(port);
    uri = s.externalMongoUri;
  } else {
    // Mongo Memory Server
  s.assert.ok(s.fs.existsSync(process.env.MONGOMS_SYSTEM_BINARY), 'Cached Mongo binary required; download forbidden');
  const probe = net.createServer();
  await new Promise(r => probe.listen(0, '127.0.0.1', r));
  port = probe.address().port;
  await new Promise(r => probe.close(r));
  s.ports.add(port);

  const dbPath = s.path.join(s.work, 'runtime/mongo-' + s.realNow());
  s.fs.mkdirSync(dbPath, { recursive: true });
  const { MongoMemoryServer } = s.qr('mongodb-memory-server');
  s.mongo = await MongoMemoryServer.create({
    binary: { systemBinary: process.env.MONGOMS_SYSTEM_BINARY },
    instance: { ip: '127.0.0.1', port, dbName: 'codex_profile_fix', dbPath, args: ['--setParameter', 'enableTestCommands=1'] }
  });

    uri = s.mongo.getUri('codex_profile_fix');
  }
  s.assert.equal(new URL(uri).hostname, '127.0.0.1');
  process.env.MONGODB_URI = uri;

  await s.mongoose.connect(uri);
  s.assert.equal(s.mongoose.connection.name, 'codex_profile_fix');

  ({ default: s.User } = await s.importFile('backend/src/models/User.js'));
  ({ default: s.router } = await s.importFile('backend/src/routes/authRoutes.js'));
  const { errorMiddleware, notFound } = await s.importFile('backend/src/middleware/errorMiddleware.js');
  await s.User.init();

  const express = s.br('express');
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  s.allowed = (method, route) => [
    'POST /api/auth/login',
    'GET /api/auth/me',
    'PATCH /api/auth/profile',
    'PATCH /api/auth/change-password',
    'GET /api/dashboard/overview',
    'GET /api/weather/overview'
  ].includes(method + ' ' + route);

  app.use((req, res, next) => s.allowed(req.method, req.path) ? next() : res.status(404).json({ success: false, message: 'QA_ENDPOINT_DENIED' }));

  // Dashboard mock overview so ProfilePage statistics load smoothly
  app.get('/api/dashboard/overview', (req, res) => {
    if (s.dashboardOverviewMode === 'failure') {
      return res.status(500).json({ success: false, message: 'Lỗi tải thống kê tổng quan' });
    }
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

  app.use(express.json({ limit: '100kb' }));
  app.use(express.urlencoded({ extended: true, limit: '100kb' }));
  app.use('/api/auth', s.router);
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
      avatarPublicId: attrs.avatarPublicId !== undefined ? attrs.avatarPublicId : (attrs.avatar?.match(/^https:\/\/res[.]cloudinary[.]com\/synthetic\/image\/upload\/v[0-9]+\/(.+)[.](?:png|jpe?g|webp)$/)?.[1] || ''),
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

  s.audit.environment = {
    mongoHost: '127.0.0.1',
    mongoPort: port,
    dbName: s.mongoose.connection.name,
    backendHost: '127.0.0.1',
    backendPort: s.backendPort,
    originalAuthRouter: true,
    originalUserModel: true,
    cloudinaryBoundary: 'Mocked in-memory stream & destroy, zero network',
    bodyLimit: '100kb',
    fullAppImported: false,
    downloadDisabled: true
  };
 await require('../notify-mount.cjs')();
};
