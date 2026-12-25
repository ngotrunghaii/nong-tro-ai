'use strict';
const g = require('./safety.cjs');
const path = require('node:path');
const fs = require('node:fs');
const { createRequire } = require('node:module');
const { pathToFileURL } = require('node:url');

(async () => {
  await g.selfCheck();
  const fr = createRequire(path.join(g.root, 'frontend/package.json'));
  const { build } = await import(pathToFileURL(fr.resolve('vite')).href);
  const { default: config } = await import(pathToFileURL(path.join(g.root, 'frontend/vite.config.js')).href);
  const outDir = path.join(__dirname, 'runtime/qa-build-dist');
  const cacheDir = path.join(__dirname, 'runtime/qa-build-cache');
  await build({
    root: path.join(g.root, 'frontend'),
    configFile: false,
    envFile: false,
    mode: 'production',
    plugins: config.plugins,
    cacheDir,
    logLevel: 'warn',
    define: { 'import.meta.env.VITE_API_BASE_URL': JSON.stringify('http://127.0.0.1:9999/api') },
    build: { ...config.build, outDir },
  });
  require('node:assert/strict').equal(g.audit.fileDenied.length, g.audit.expectedDenied.files);
  fs.rmSync(outDir, { recursive: true, force: true });
  fs.rmSync(cacheDir, { recursive: true, force: true });
  console.log('QA_ISOLATED_BUILD_PASS envFile=false configFile=false zeroEnvAccess=true');
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
