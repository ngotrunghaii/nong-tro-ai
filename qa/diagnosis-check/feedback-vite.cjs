require('./safety.cjs');
const {registerHooks}=require('node:module'),{pathToFileURL}=require('node:url'),path=require('node:path');
const plugin=pathToFileURL(path.resolve(__dirname,'ledger-plugin.cjs')).href;
registerHooks({load(url,ctx,next){const r=next(url,ctx);if(url===plugin){const source=typeof r.source==='string'?r.source:Buffer.from(r.source).toString('utf8');return {...r,source:source.replace("const promiseHandlers=new Set([","const promiseHandlers=new Set(['fetchMyFeedbacks','fetchFeedbacks','fetchDetail',").replace('__qaInstance.current.mounted=false;','__qaInstance.current.mounted=false;(window.__feedbackUnmounts ||= []).push(__qaInstance.current.id);').replace("const names=[","const names=['HelpPage','AdminFeedback','FeedbackDetail',").replace("t.isIdentifier(fn.callee,{name:'useCallback'})","(t.isIdentifier(fn.callee,{name:'useCallback'})||t.isMemberExpression(fn.callee)&&fn.callee.property.name==='useCallback')")};}return r;}});
require('./ledger-vite.cjs');
