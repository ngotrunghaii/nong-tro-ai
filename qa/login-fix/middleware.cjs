'use strict';
const s = require('../independent-codex/session.cjs');
module.exports = async () => {
  const { errorMiddleware, notFound } = await s.importFile('backend/src/middleware/errorMiddleware.js');
  const express = s.br('express'), app = express();
  app.use(express.json({ limit: '1kb' }));
  app.get('/status/:code', (req, res, next) => { const e = new Error('Thông báo nghiệp vụ QA.'); e.statusCode = Number(req.params.code); next(e); });
  app.get('/res-status/:code', (req, res, next) => { res.status(Number(req.params.code)); next(new Error('Thông báo nghiệp vụ QA.')); });
  app.get('/technical/:name', (req, res, next) => { const e = new Error('raw library secret stack'); e.name = req.params.name; next(e); });
  app.post('/body', (req, res) => res.json({ success: true }));
  app.use(notFound); app.use(errorMiddleware);
  const server = await new Promise(r => { const server = app.listen(0, '127.0.0.1', () => r(server)); });
  const port = server.address().port; s.ports.add(port);
  const request = async (path, options) => { const r = await fetch('http://127.0.0.1:' + port + path, options); return { status: r.status, body: await r.json() }; };
  try {
    for (const status of [400, 401, 403, 404, 409, 422, 429, 503]) await s.caseRun('ERROR-STATUS-' + status, 'real shared middleware and Express', 'Pass explicit business error status', 'Preserve public status/message without stack', async () => {
      const r = await request('/status/' + status); s.assert.equal(r.status, status); s.assert.equal(r.body.message, 'Thông báo nghiệp vụ QA.'); s.assert.equal(r.body.errors, null); return r;
    });
    await s.caseRun('ERROR-RES-STATUS', 'controller-selected404', 'Middleware handles Error after res.status404', 'Preserve404 and business message', async () => { const r = await request('/res-status/404'); s.assert.equal(r.status, 404); s.assert.equal(r.body.message, 'Thông báo nghiệp vụ QA.'); return r; });
    for (const name of ['CastError', 'ValidationError', 'TypeError', 'Error']) await s.caseRun('ERROR-TECHNICAL-' + name, 'unexpected library failure', 'Pass raw technical Error', '500 generic, errors:null', async () => {
      const r = await request('/technical/' + name); s.assert.equal(r.status, 500); s.assert.equal(r.body.errors, null); s.assert.ok(!r.body.message.includes('raw library')); return r;
    });
    await s.caseRun('ERROR-BODY-LIMIT', 'actual parser1kb limit', 'POST oversized JSON', '413 safe message', async () => {
      const r = await request('/body', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ data: 'x'.repeat(2000) }) });
      s.assert.equal(r.status, 413); s.assert.equal(r.body.message, 'Dữ liệu gửi lên quá lớn.'); return r;
    });
    await s.caseRun('ERROR-NOT-FOUND', 'real notFound middleware', 'GET undefined path', '404 safe message, no requested path echoed', async () => {
      const r = await request('/undefined'); s.assert.equal(r.status, 404); s.assert.equal(r.body.message, 'Không tìm thấy tài nguyên.'); return r;
    });
  } finally { await new Promise(r => server.close(r)); }
};
