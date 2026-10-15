'use strict';
const g = require('./registration-fix/safety.cjs');
const path = require('node:path'), { createRequire } = require('node:module'), { pathToFileURL } = require('node:url');
(async () => {
  await g.selfCheck();
  const fr = createRequire(path.join(g.root, 'frontend/package.json'));
  const { build } = await import(pathToFileURL(fr.resolve('vite')).href);
  const { default: config } = await import(pathToFileURL(path.join(g.root, 'frontend/vite.config.js')).href);
  await build({ root: path.join(g.root, 'frontend'), configFile: false, envFile: false,
    mode: 'production', plugins: config.plugins,
    cacheDir: path.join(__dirname, 'cultivation-area-supp-fix/runtime/build-cache'),
    define: { 'import.meta.env.VITE_API_BASE_URL': JSON.stringify('http://127.0.0.1:9999/api') },
    build: { ...config.build, outDir: path.join(g.root, 'frontend/dist') } });
  const expected = g.audit.expectedDenied;
  require('node:assert/strict').equal(g.audit.fileDenied.length, expected.files);
  console.log('SELECTED_BUILD_PASS envFile=false configFile=false guarded=true');
})().catch(e => { console.error(e); process.exitCode = 1; });
