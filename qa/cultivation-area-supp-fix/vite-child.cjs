'use strict';
const g = require('./safety.cjs');
const { pathToFileURL } = require('node:url');
(async () => {
  if (process.argv[5] === '--qa-observe-handlers') {
    await g.selfCheck();
    const { default: config } = await import(pathToFileURL(g.root + '/frontend/vite.config.js').href);
    config.plugins.unshift(require('./observe-plugin.cjs')(g.root));
  }
  require('../independent-codex/vite-child.cjs');
})().catch(error => { process.send?.({ error: error.stack }); process.exit(1); });
