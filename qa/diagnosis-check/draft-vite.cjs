require('./safety.cjs');
const {registerHooks}=require('node:module'),{pathToFileURL}=require('node:url'),path=require('node:path');
const plugin=pathToFileURL(path.resolve(__dirname,'ledger-plugin.cjs')).href;
registerHooks({load(url,ctx,next){const r=next(url,ctx);if(url===plugin){const text=typeof r.source==='string'?r.source:Buffer.from(r.source).toString('utf8');return {...r,source:text.replace("'useDraft'];","'useDraft','DraftsPage','DraftSubmissionStatus'];").replace('component.node.body.body.unshift(...helper);', "if(['ExpenseFormModal','HarvestFormModal','FarmingLogForm'].includes(name))helper.push(...parser.parse(' __qaLayout(()=>{(window.__draftCommits ||= []).push({component:'+JSON.stringify(name)+',form:{...form},status:draftStatus});});').program.body);component.node.body.body.unshift(...helper);").replace("path.basename(file,'.jsx')","path.basename(file).replace(/[.](?:jsx?|cjs)$/,'')")};}return r;}});
require('./ledger-vite.cjs');
