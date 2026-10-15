'use strict';
// Reuse the existing guarded frontend launcher; observation is explicit and local to this suite.
const cp = require('node:child_process');
const s = require('../independent-codex/session.cjs');
module.exports = async observe => {
  const fork = cp.fork;
  const child = s.path.join(__dirname, 'vite-child.cjs');
  cp.fork = (file, args, options) => fork(file,
    observe && file === child ? [...args, '--qa-observe-handlers'] : args, options);
  try {
    await require('../independent-codex/frontend.cjs')();
    for (const page of ['Create', 'Edit', 'List']) {
      const response = await fetch('http://127.0.0.1:' + s.frontendPort + '/src/pages/CultivationArea' + page + 'Page.jsx');
      s.assert.equal(response.status, 200);
      const source = await response.text();
      const instrumented = /__qaBegin|__qaDone|__qaSetter|__qaHeroStatsDispatch/.test(source);
      s.assert.equal(instrumented, observe, 'Served source must match the selected QA observation mode: ' + page);
    }
    s.audit.environment.frontend.handlerObserver = observe;
    s.audit.environment.frontend.servedSourceModeVerified = true;
  }
  finally { cp.fork = fork; }
};
