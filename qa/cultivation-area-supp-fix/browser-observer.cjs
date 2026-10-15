'use strict';
// Browser-only observation: never shipped in application sources.
function init() {
  window.__qaEvents = [];
  let next = 0;
  window.__qaBegin = kind => {
    const id = ++next;
    window.__qaEvents.push({ type: 'begin', kind, id, path: location.pathname });
    return id;
  };
  window.__qaDone = id => window.__qaEvents.push({ type: 'done', id });
  window.__qaSetter = (name, value) => window.__qaEvents.push({
    type: 'setter', name, value, unmounted: window.__listPageUnmounted === true
  });
}
async function begin(page, kind, ordinal = 1) {
  await page.waitForFunction(({ kind, ordinal }) =>
    (window.__qaEvents || []).filter(e => e.type === 'begin' && e.kind === kind).length >= ordinal,
  { kind, ordinal });
  return page.evaluate(({ kind, ordinal }) =>
    window.__qaEvents.filter(e => e.type === 'begin' && e.kind === kind)[ordinal - 1].id,
  { kind, ordinal });
}
async function done(page, id) {
  await page.waitForFunction(id => (window.__qaEvents || []).some(e => e.type === 'done' && e.id === id), id);
}
async function handler(page, kind, ordinal = 1) { await done(page, await begin(page, kind, ordinal)); }
function installStrictFinish(s, h) {
  const finish = h.finish;
  h.finish = async p => {
    if (!p.page.isClosed()) {
      p.handlerEvidence = await p.page.evaluate(() => window.__qaEvents || []);
    }
    await finish(p);
    const evidence = s.browserEvidence[s.browserEvidence.length - 1];
    if (evidence) evidence.handlers = p.handlerEvidence;
    // Exact, explicit expected errors only. No broad suppression of pageerror.
    const expected = p.options?.expectedPageErrors || [];
    const unexpected = p.pageerrors.filter(e => !expected.includes(e));
    s.assert.deepEqual(unexpected, [], 'Unexpected pageerror in ' + s.current?.id);
  };
}
module.exports = { init, begin, done, handler, installStrictFinish };
