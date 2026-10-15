'use strict';
const g = require('../cultivation-area-fix/safety.cjs'), fs = require('node:fs'), path = require('node:path');
g.work = __dirname;
fs.mkdirSync(path.join(g.work, 'runtime'), { recursive: true });
process.env.TEMP = process.env.TMP = path.join(g.work, 'runtime');
module.exports = g;
