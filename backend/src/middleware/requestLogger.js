import morgan from 'morgan';

// Only static mount names and route templates may enter request logs.
// Never decode or emit client URLs, query strings, params, headers or bodies.
const mounts = [
  'health', 'auth', 'cultivation-areas', 'weather', 'ai-diagnosis',
  'diagnoses', 'reports', 'dashboard', 'admin', 'feedback', 'chatbot', 'notifications',
].map(name => `/api/${name}`);
const methods = new Set(['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS', 'CONNECT', 'TRACE']);

export const safeRequestRoute = req => {
  const url = typeof req.originalUrl === 'string' ? req.originalUrl : '';
  const path = url.split('?', 1)[0];
  let mount = mounts.find(prefix => path === prefix || path.startsWith(prefix + '/'));
  if (!mount) return '[unmatched]';
  if (/^\/api\/cultivation-areas\/[^/]+\/seasons(?:\/|$)/.test(path)) {
    mount = '/api/cultivation-areas/:cultivationAreaId/seasons';
  }
  const route = req.route?.path;
  // req.route.path comes from application code, never from a parameter value.
  if (typeof route !== 'string' || route.length > 200 || !/^\/[a-zA-Z0-9_:/.-]*$/.test(route)) {
    return mount + '/[unmatched]';
  }
  return mount + (route === '/' ? '' : route);
};

export const requestLogger = morgan((tokens, req, res) => {
  const status = Number(tokens.status(req, res));
  // total-time remains available when a connection closes before headers.
  const duration = Number(tokens['total-time'](req, res));
  return JSON.stringify({
    method: methods.has(req.method) ? req.method : 'OTHER',
    route: safeRequestRoute(req),
    status: Number.isInteger(status) && status >= 100 && status <= 599 ? status : null,
    durationMs: Number.isFinite(duration) && duration >= 0 ? duration : null,
  });
});