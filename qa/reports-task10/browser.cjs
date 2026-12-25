'use strict';
const fs = require('node:fs');
const path = require('node:path');
const s = require('../independent-codex/session.cjs');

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

const allowedPublic = new Set(listPublicFiles(path.join(s.root, 'frontend/public')));
const ancillary = {
  '/api/weather/overview': { areas: [], alerts: [] },
};

function frontendAsset(u) {
  if (u.origin !== 'http://127.0.0.1:' + s.frontendPort) return false;
  if (allowedPublic.has(u.pathname)) return true;
  const viteEnv = '/@fs/' + path.join(path.dirname(s.fr.resolve('vite/package.json')), 'dist/client/env.mjs').replaceAll('\\', '/');
  if (u.pathname === viteEnv) return true;
  if (/\.env([./]|$)|credentials|secrets|backup/i.test(u.pathname)) return false;
  return (
    [
      '/', '/login', '/overview', '/admin', '/favicon.svg', '/logo-nth-icon.png', '/logo-nth.png',
      '/@react-refresh', '/node_modules/vite/dist/client/env.mjs', '/@vite-plugin-pwa/virtual:pwa-register/react',
    ].includes(u.pathname) ||
    ['/src/', '/node_modules/.vite/', '/@vite/', '/@id/', '/assets/', '/pwa/', '/@fs/' + s.cacheDir.replaceAll('\\', '/') + '/'].some((p) =>
      u.pathname.startsWith(p)
    )
  );
}

async function newPage() {
  const context = await s.browser.newContext({ serviceWorkers: 'block', acceptDownloads: true });
  const obj = { context, logs: [], blocked: [], sockets: [], pageerrors: [], consoleErrors: [] };
  await context.routeWebSocket('**', (ws) => {
    obj.sockets.push({ url: ws.url(), blocked: true });
    ws.close();
  });
  await context.route('**', async (route) => {
    const req = route.request();
    const u = new URL(req.url());
    if (frontendAsset(u)) return route.continue();
    if (u.origin !== 'http://127.0.0.1:' + s.backendPort) {
      obj.blocked.push({ path: u.pathname, origin: u.origin, reason: 'origin-denied' });
      return route.abort('blockedbyclient');
    }
    if (['POST /api/auth/login', 'GET /api/auth/me'].includes(req.method() + ' ' + u.pathname)) {
      const response = await fetch(u.href, {
        method: req.method(),
        headers: { 'Content-Type': 'application/json', ...(req.headers().authorization ? { Authorization: req.headers().authorization } : {}) },
        body: ['GET', 'HEAD'].includes(req.method()) ? undefined : req.postDataBuffer(),
        redirect: 'error',
      });
      const text = await response.text();
      return route.fulfill({ status: response.status, contentType: 'application/json', body: text });
    }
    if (req.method() === 'GET' && Object.hasOwn(ancillary, u.pathname)) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: ancillary[u.pathname] }) });
    }
    obj.blocked.push({ path: u.pathname, method: req.method(), reason: 'endpoint-denied' });
    return route.abort('blockedbyclient');
  });
  obj.page = await context.newPage();
  obj.page.on('pageerror', (e) => obj.pageerrors.push(e.stack || e.message));
  obj.page.on('console', (msg) => {
    if (msg.type() === 'error') obj.consoleErrors.push(msg.text());
  });
  return obj;
}

const goto = (p, route) => p.page.goto('http://127.0.0.1:' + s.frontendPort + route);

module.exports = { newPage, goto };
