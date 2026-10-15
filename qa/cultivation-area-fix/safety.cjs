'use strict';
// Vòng sửa Khu canh tác: tái sử dụng guard an toàn đã có (chặn .env*, mạng ngoài).
const g = require('../registration-fix/safety.cjs'), fs = require('node:fs'), path = require('node:path');
g.work = __dirname;
fs.mkdirSync(path.join(g.work, 'runtime'), { recursive: true });
process.env.TEMP = process.env.TMP = path.join(g.work, 'runtime');
module.exports = g;
