'use strict';
module.exports = async tools => {
  const { s, h, observer, withPage, createCultivationPage, appSwitchSession, appNavigate,
    latch, front, testUserDoc, testUser, testToken, userBDoc, userB, tokenB } = tools;
  const group = 'PENDING-SESSION-AND-HARNESS';
  const createArea = (user, name) => s.CultivationArea.create({
    user: user._id, name, cropType: 'rice', areaSize: 1, areaUnit: 'ha', areaSizeM2: 10000,
    location: 'QA isolated location', currentStage: 'growing', status: 'active'
  });
  async function fillCreate(page, name) {
    await page.fill('#field-name', name);
    await page.click('#field-cropType');
    await page.locator('li').first().click();
    await page.fill('#field-areaSize', '1.2');
    await page.fill('#field-location', 'QA isolated location');
    await page.selectOption('#field-currentStage', 'growing');
  }
  const button = page => page.locator('button[type="submit"]');
  async function successUi(page, url, name) {
    await page.waitForURL('**' + url);
    await page.locator('body').filter({ hasText: name }).waitFor();
    s.assert.ok(!(await page.locator('body').innerText()).includes('Something went wrong'));
  }
  await s.caseRun('GUARD-UNEXPECTED-PAGEERROR-FAILS', group,
    'Unexpected browser error must fail the current case',
    'Raise a synthetic browser error, await the error event and assert strict finish rejects',
    'Strict finish rejects rather than silently recording the pageerror', async () => {
      const p = await createCultivationPage();
      await p.page.goto(front() + '/login');
      const errorEvent = p.page.waitForEvent('pageerror');
      await p.page.evaluate(() => { setTimeout(() => { throw Error('QA deliberate pageerror probe'); }, 0); });
      await errorEvent;
      await s.assert.rejects(() => h.finish(p), /Unexpected pageerror/);
      const evidence = s.browserEvidence.at(-1);
      evidence.deliberateHarnessProbe = true;
      return { unexpectedErrorRejected: true };
    });
  for (const mode of ['create', 'edit']) for (const outcome of ['success', '500']) {
    await s.caseRun('PENDING-' + mode.toUpperCase() + '-B-BEFORE-A-' + outcome.toUpperCase(), group,
      'Session B submits while session A response remains held',
      'Hold A and B independently. Release A while B is pending. Assert B remains locked; release B and check DB plus final UI',
      'Old A cannot unlock B, alert, navigate, show its error or allow a third request; B finishes successfully', async () => {
        const nameA = 'QA ' + mode + ' A ' + outcome;
        const nameB = 'QA ' + mode + ' B ' + outcome;
        const docA = mode === 'edit' ? await createArea(testUserDoc, nameA) : null;
        const docB = mode === 'edit' ? await createArea(userBDoc, nameB) : null;
        const gateA = latch(), gateB = latch();
        let dispatches = 0;
        const method = mode === 'create' ? 'POST' : 'PUT';
        const options = { requestGate(req) {
          if (req.method() !== method) return null;
          dispatches++;
          return dispatches === 1 ? gateA : dispatches === 2 ? gateB : null;
        } };
        return withPage(options, async p => {
          const dialogs = [];
          p.page.on('dialog', async d => { dialogs.push(d.message()); await d.accept(); });
          await h.seed(p, testToken, testUser);
          const urlA = mode === 'create' ? '/cultivation-areas/create' : '/cultivation-areas/' + docA._id + '/edit';
          await p.page.goto(front() + urlA);
          await p.page.waitForSelector('#field-name');
          if (mode === 'create') await fillCreate(p.page, nameA);
          else await p.page.fill('#field-name', nameA + ' updated');
          await button(p.page).click();
          const idA = await observer.begin(p.page, mode + ':handleSubmit');
          await p.page.waitForFunction(() => document.querySelector('button[type="submit"]').disabled);
          for (let tries = 0; dispatches < 1 && tries < 200; tries++) await p.page.evaluate(() => new Promise(requestAnimationFrame));
          s.assert.equal(dispatches, 1);
          const switched = await appSwitchSession(p.page, userB, tokenB);
          s.assert.equal(switched.currentUserEmail, userB.email);
          if (mode === 'edit') {
            await appNavigate(p.page, '/cultivation-areas/' + docB._id + '/edit');
            await p.page.waitForFunction(name => document.querySelector('#field-name')?.value === name, nameB);
          }
          s.assert.equal(await button(p.page).isDisabled(), false);
          if (mode === 'create') await p.page.fill('#field-name', nameB);
          else await p.page.fill('#field-name', nameB + ' updated');
          await button(p.page).click();
          const idB = await observer.begin(p.page, mode + ':handleSubmit', 2);
          // Request interception itself is the pending latch; no waitForTimeout or response-only proof.
          await s.assert.ok(await button(p.page).isDisabled());
          const waitDispatch = async () => {
            for (let tries = 0; dispatches < 2 && tries < 200; tries++) await p.page.evaluate(() => new Promise(requestAnimationFrame));
            s.assert.equal(dispatches, 2);
          };
          await waitDispatch();
          const bodyBefore = await p.page.locator('body').innerText();
          const urlBefore = p.page.url();
          gateA.release(outcome === '500' ? { errorStatus: 500, errorMessage: 'QA old session A error' } : undefined);
          await observer.done(p.page, idA);
          s.assert.equal(p.page.url(), urlBefore);
          s.assert.deepEqual(dialogs, []);
          s.assert.equal(await button(p.page).isDisabled(), true, 'A must not unlock pending B');
          s.assert.equal(await p.page.locator('body').innerText(), bodyBefore, 'A must not change B UI');
          s.assert.ok(p.cultivationLogs.some(log => log.method === method && log.pending), 'B remains pending');
          await p.page.evaluate(() => document.querySelector('form').requestSubmit());
          await observer.handler(p.page, mode + ':handleSubmit', 3);
          s.assert.equal(dispatches, 2, 'B lock must block a third request after A completion');
          gateB.release();
          await observer.done(p.page, idB);
          const finalName = mode === 'create' ? nameB : nameB + ' updated';
          await successUi(p.page, mode === 'create' ? '/cultivation-areas' : '/cultivation-areas/' + docB._id, finalName);
          s.assert.equal(dialogs.length, 1, 'Only B produces a success notification');
          s.assert.ok(dialogs[0].includes('khu'));
          const savedB = await s.CultivationArea.find({ user: userBDoc._id, name: finalName });
          s.assert.equal(savedB.length, 1);
          const savedA = await s.CultivationArea.find({ user: testUserDoc._id, name: mode === 'create' ? nameA : nameA + ' updated' });
          s.assert.equal(savedA.length, outcome === 'success' ? 1 : 0);
          if (mode === 'edit') {
            await p.page.goto(front() + '/cultivation-areas/' + docB._id + '/edit');
            await p.page.waitForSelector('#field-name');
            s.assert.equal(await button(p.page).isDisabled(), false);
          }
          return { oldHandlerCompleted: true, bHeldUntilOwnResponse: true, requests: dispatches,
            bDatabaseRecords: savedB.length, bUiVerified: true, oldOutcome: outcome };
        });
      });
  }
  for (const outcome of ['success', '500']) {
    await s.caseRun('ARCHIVE-SESSION-SWITCH-' + outcome.toUpperCase(), group,
      'Archive A response arrives after switching to session B',
      'Hold archive, switch session, release success/error; await handler completion and compare UI and request counts',
      'No stale alert, navigation, setter-driven list update or follow-up GET from archive A', async () => {
        const doc = await createArea(testUserDoc, 'QA archive switch ' + outcome);
        const gate = latch();
        return withPage({ patchGate: gate }, async p => {
          const alerts = [];
          p.page.on('dialog', async d => { if (d.type() === 'alert') alerts.push(d.message()); await d.accept(); });
          await h.seed(p, testToken, testUser);
          await p.page.goto(front() + '/cultivation-areas');
          await p.page.waitForSelector('text=' + doc.name);
          const card = p.page.locator('div.rounded-2xl', { hasText: doc.name });
          await card.locator('button[title], button[aria-label]').filter({ has: p.page.locator('svg.lucide-trash2, svg.lucide-trash-2') }).click();
          const id = await observer.begin(p.page, 'list:handleDelete');
          // Drain mounted list/stats requests before observing stale archive effects.
          await observer.handler(p.page, 'list:fetchHeroStats');
          const switched = await appSwitchSession(p.page, userB, tokenB);
          s.assert.equal(switched.currentUserEmail, userB.email);
          const before = await p.page.locator('body').innerText();
          const url = p.page.url(), requests = p.cultivationLogs.length;
          gate.release(outcome === '500' ? { errorStatus: 500, errorMessage: 'QA old archive error' } : undefined);
          await observer.done(p.page, id);
          s.assert.deepEqual(alerts, []);
          s.assert.equal(p.page.url(), url);
          s.assert.equal(await p.page.locator('body').innerText(), before);
          s.assert.equal(p.cultivationLogs.length, requests, 'No stale refresh requests');
          const saved = await s.CultivationArea.findById(doc._id);
          s.assert.equal(saved.status, outcome === 'success' ? 'archived' : 'active');
          return { handlerCompleted: true, lateSideEffects: 0, databaseStatus: saved.status };
        });
      });
  }
  await s.caseRun('EDIT-500-UNLOCK-RETRY-DB-UI', group,
    'Current edit receives 500, then retries successfully',
    'Inject first PUT 500, assert error and unlocked form, retry against real isolated backend, verify DB and detail screen',
    'Error is visible, form can retry, exactly one record is updated and success UI appears', async () => {
      const doc = await createArea(testUserDoc, 'QA edit retry');
      let puts = 0;
      return withPage({ requestGate(req) {
        if (req.method() !== 'PUT') return null;
        puts++;
        if (puts === 1) { const g = latch(); g.release({ errorStatus: 500, errorMessage: 'QA current edit error' }); return g; }
        return null;
      } }, async p => {
        const dialogs = [];
        p.page.on('dialog', async d => { dialogs.push(d.message()); await d.accept(); });
        await h.seed(p, testToken, testUser);
        await p.page.goto(front() + '/cultivation-areas/' + doc._id + '/edit');
        await p.page.waitForSelector('#field-name');
        await p.page.fill('#field-name', 'QA edit retried successfully');
        await button(p.page).click();
        await observer.handler(p.page, 'edit:handleSubmit');
        await p.page.getByText('QA current edit error', { exact: true }).waitFor();
        s.assert.equal(await button(p.page).isDisabled(), false);
        s.assert.deepEqual(dialogs, []);
        s.assert.equal((await s.CultivationArea.findById(doc._id)).name, doc.name);
        await button(p.page).click();
        await observer.handler(p.page, 'edit:handleSubmit', 2);
        await successUi(p.page, '/cultivation-areas/' + doc._id, 'QA edit retried successfully');
        s.assert.equal(puts, 2);
        s.assert.equal(dialogs.length, 1);
        s.assert.ok(dialogs[0].includes('khu'));
        s.assert.equal((await s.CultivationArea.findById(doc._id)).name, 'QA edit retried successfully');
        s.assert.equal(await s.CultivationArea.countDocuments({ _id: doc._id }), 1);
        await p.page.goto(front() + '/cultivation-areas/' + doc._id + '/edit');
        await p.page.waitForSelector('#field-name');
        s.assert.equal(await button(p.page).isDisabled(), false);
        return { errorVisible: true, retryRequests: puts, databaseAndUiVerified: true, submitUnlocked: true };
      });
    });
};
