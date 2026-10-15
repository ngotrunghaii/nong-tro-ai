'use strict';
const { createRequire } = require('node:module');
module.exports = root => {
  const parser = createRequire(root + '/frontend/package.json')('@babel/parser');
  return {
    name: 'qa-cultivation-handler-observer', enforce: 'pre',
    transform(code, id) {
      const match = id.replaceAll('\\', '/').match(/\/src\/pages\/CultivationArea(Create|Edit|List)Page\.jsx$/);
      if (!match) return null;
      const page = match[1].toLowerCase(), patches = [];
      const ast = parser.parse(code, { sourceType: 'module', plugins: ['jsx'] });
      function visit(node) {
        if (!node || typeof node !== 'object') return;
        if (node.type === 'VariableDeclarator' && node.id.type === 'Identifier'
          && ['handleSubmit', 'handleDelete', 'fetchHeroStats', 'fetchData'].includes(node.id.name)
          && node.init?.type === 'ArrowFunctionExpression' && node.init.async) {
          const body = node.init.body, kind = page + ':' + node.id.name;
          patches.push([body.start + 1, body.start + 1,
            'const __qaRun = window.__qaBegin?.(' + JSON.stringify(kind) + '); try {']);
          patches.push([body.end - 1, body.end - 1, '} finally { window.__qaDone?.(__qaRun); }']);
        }
        if (page === 'list' && node.type === 'VariableDeclaration') {
          const binding = node.declarations.find(d => d.id.type === 'ArrayPattern'
            && d.id.elements[0]?.name === 'heroStats' && d.id.elements[1]?.name === 'setHeroStats');
          if (binding) {
            const setter = binding.id.elements[1];
            patches.push([setter.start, setter.end, '__qaHeroStatsDispatch']);
            patches.push([node.end, node.end,
              '\nconst setHeroStats = value => { window.__qaSetter?.("heroStats", value); return __qaHeroStatsDispatch(value); };']);
          }
        }
        for (const [key, value] of Object.entries(node)) {
          if (['loc', 'start', 'end', 'extra', 'comments', 'tokens'].includes(key)) continue;
          if (Array.isArray(value)) value.forEach(visit);
          else if (value && typeof value === 'object') visit(value);
        }
      }
      visit(ast);
      if (!patches.length) throw Error('QA observer did not find page handlers: ' + page);
      for (const [start, end, text] of patches.sort((a, b) => b[0] - a[0])) code = code.slice(0, start) + text + code.slice(end);
      return { code, map: null };
    }
  };
};
