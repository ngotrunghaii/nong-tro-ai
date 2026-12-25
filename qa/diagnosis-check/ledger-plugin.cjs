'use strict';
const {createRequire}=require('node:module'),path=require('node:path'),fr=createRequire(path.resolve(__dirname,'../../frontend/package.json')),parser=fr('@babel/parser'),traverse=fr('@babel/traverse').default,generate=fr('@babel/generator').default,t=fr('@babel/types');
const names=['CostsHarvestsPage','ExpenseFormModal','HarvestFormModal','FarmingLogsPage','FarmingLogForm','ReportsPage','OverviewPage','useAreaSeasons','useDraft'];
const promiseHandlers=new Set(['loadAllData','fetchLogs','fetchData','loadReport']);
module.exports=()=>({name:'qa-ledger-observe',enforce:'pre',transform(code,id){
 const file=id.split('?')[0].replaceAll('\\','/').replace('/useAreaSeasons.js','/useAreaSeasons.jsx'),name=path.basename(file,'.jsx');if(!names.includes(name))return;
 const ast=parser.parse(code,{sourceType:'module',plugins:['jsx']});let component;const setters=new Set();
 // __qaInstance/__qaRecord exist only inside the named component; leave sibling components in the file alone.
 const inside=p=>!!p.findParent(q=>q.isFunctionDeclaration()&&q.node.id?.name===name);
 traverse(ast,{VariableDeclarator(p){const n=p.node;if(t.isArrayPattern(n.id)&&n.id.elements[1]?.name&&t.isCallExpression(n.init)&&(t.isIdentifier(n.init.callee,{name:'useState'})||t.isMemberExpression(n.init.callee)&&n.init.callee.property?.name==='useState'))setters.add(n.id.elements[1].name);}});
 traverse(ast,{
  FunctionDeclaration(p){if(p.node.id?.name===name)component=p;},
  CallExpression(p){if(inside(p)&&t.isIdentifier(p.node.callee)&&setters.has(p.node.callee.name)){const o=p.node;p.replaceWith(t.sequenceExpression([t.callExpression(t.identifier('__qaRecord'),[t.stringLiteral(o.callee.name)]),o]));p.skip();}},
  VariableDeclarator(p){if(!inside(p))return;const n=p.node;let fn=n.init;if(t.isCallExpression(fn)&&t.isIdentifier(fn.callee,{name:'useCallback'}))fn=fn.arguments[0];if(!t.isArrowFunctionExpression(fn)||!t.isBlockStatement(fn.body)||(!fn.async&&!promiseHandlers.has(n.id.name)))return;
   const end=()=>parser.parse('window.__ledgerDone.push({component:'+JSON.stringify(name)+',name:'+JSON.stringify(n.id.name)+',id:__qaInstance.current.id,mounted:__qaInstance.current.mounted});').program.body;
   if(fn.async)fn.body.body=[t.tryStatement(t.blockStatement(fn.body.body),null,t.blockStatement(end()))];
   else{const body=fn.body;fn.body=t.blockStatement([t.returnStatement(t.callExpression(t.memberExpression(t.callExpression(t.memberExpression(t.identifier('Promise'),t.identifier('resolve')),[t.callExpression(t.arrowFunctionExpression([],body),[])]),t.identifier('finally')),[t.arrowFunctionExpression([],t.blockStatement(end()))]))]);}
  }
 });
 if(!component)throw Error('QA ledger component not found '+name);
 const helper=parser.parse('const __qaInstance=__qaRef(null);if(!__qaInstance.current)__qaInstance.current={id:++window.__ledgerSeq,mounted:false};__qaLayout(()=>{__qaInstance.current.mounted=true;return()=>{__qaInstance.current.mounted=false;};},[]);const __qaRecord=name=>window.__ledgerEvents.push({component:'+JSON.stringify(name)+',name,id:__qaInstance.current.id,mounted:__qaInstance.current.mounted});').program.body;
 component.node.body.body.unshift(...helper);ast.program.body.unshift(...parser.parse("import {useRef as __qaRef,useLayoutEffect as __qaLayout} from 'react';",{sourceType:'module'}).program.body);return {code:generate(ast,{retainLines:true},code).code,map:null};
}});
