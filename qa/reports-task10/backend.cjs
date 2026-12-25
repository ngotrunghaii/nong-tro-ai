'use strict';
const s = require('../independent-codex/session.cjs');

module.exports = async () => {
  await require('../profile-fix/backend.cjs')();
  for (const [key, file] of [
    ['Area', 'CultivationArea'],
    ['Season', 'Season'],
    ['Expense', 'Expense'],
    ['Harvest', 'Harvest'],
    ['Log', 'FarmingLog'],
    ['AiDiagnosis', 'AiDiagnosis'],
  ]) {
    ({ default: s[key] } = await s.importFile('backend/src/models/' + file + '.js'));
  }

  const app = s.server.listeners('request')[0];
  const tail = app.router.stack.splice(-2);
  app.router.stack = app.router.stack.filter((x) => x.route?.path !== '/api/dashboard/overview');

  const oldAllowed = s.allowed;
  s.allowed = (method, route) => {
    const p = route.split('?')[0];
    if (oldAllowed(method, p)) return true;
    if (method === 'GET' && /^\/api\/cultivation-areas\/[^/]+\/(?:expenses|harvests|farming-logs)\/submissions\/[^/]+$/.test(p)) return true;
    if (/^\/api\/cultivation-areas(?:\/[^/]+(?:\/(?:expenses|harvests|farming-logs|seasons)(?:\/[^/]+(?:\/archive)?)?|\/archive)?)?$/.test(p) && ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) return true;
    if (method === 'GET' && ['/api/reports/summary', '/api/reports/details', '/api/dashboard/overview'].includes(p)) return true;
    return false;
  };

  for (const [base, file] of [
    ['cultivation-areas', 'cultivationArea.routes'],
    ['cultivation-areas', 'expense.routes'],
    ['cultivation-areas', 'harvest.routes'],
    ['cultivation-areas', 'farmingLog.routes'],
    ['cultivation-areas/:cultivationAreaId/seasons', 'season.routes'],
    ['reports', 'reportRoutes'],
    ['dashboard', 'dashboardRoutes'],
  ]) {
    const { default: router } = await s.importFile('backend/src/routes/' + file + '.js');
    app.use('/api/' + base, router);
  }
  app.router.stack.push(...tail);

  s.audit.environment.task10 = {
    realRouters: true,
    realDashboard: true,
    realReports: true,
    realLedgerSummary: true,
    servicesMocked: ['Cloudinary', 'weather ancillary'],
    noRealDb: true,
  };
};
