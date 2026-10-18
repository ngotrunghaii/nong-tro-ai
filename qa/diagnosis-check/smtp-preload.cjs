'use strict';
require('./dependency-preload.cjs');
const s=require('../independent-codex/session.cjs');
s.realSmtp=require('./smtp-loopback.cjs').create(s);
