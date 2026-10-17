require('./safety.cjs');
const {registerHooks}=require('node:module'),{pathToFileURL}=require('node:url'),fs=require('node:fs'),path=require('node:path');
const config=pathToFileURL(path.resolve(__dirname,'../../frontend/vite.config.js')).href,plugin=pathToFileURL(path.join(__dirname,'qa-plugin.cjs')).href;
registerHooks({load(url,ctx,next){const r=next(url,ctx);if(url===config){const source=typeof r.source==='string'?r.source:Buffer.from(r.source).toString('utf8');if(!source.includes('plugins: ['))throw Error('QA plugin insertion missing');return {...r,source:'import qaDiagnosisPlugin from '+JSON.stringify(plugin)+';\n'+source.replace('plugins: [','plugins: [qaDiagnosisPlugin(),')};}return r;}});
require('../independent-codex/vite-child.cjs');