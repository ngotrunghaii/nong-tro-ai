import test from 'node:test';
import assert from 'node:assert/strict';
import { applySavedRecord, deleteErrorMessage, isUnconfirmedSave, reconcileSave } from '../src/utils/recordConflict.js';

test('only a request without an answer from the application is unconfirmed', () => {
  assert.equal(isUnconfirmedSave({ request: {}, code: 'ECONNABORTED' }), true);
  for (const status of [502, 504]) assert.equal(isUnconfirmedSave({ request: {}, response: { status } }), true);
  for (const status of [400, 409, 500, 503]) assert.equal(isUnconfirmedSave({ request: {}, response: { status } }), false);
  assert.equal(isUnconfirmedSave(new Error('draft not saved, nothing was sent')), false);
});

test('a saved record replaces its row until the list has reloaded', () => {
  const season = { id: 's1', name: 'Vụ 1' };
  const items = [{ id: 'a', note: 'cũ', version: 1, season }, { id: 'b', note: 'khác', version: 5, season }];
  const [a, b] = applySavedRecord(items, { id: 'a', note: 'mới', version: 2, season: 's1' });
  assert.deepEqual(a, { id: 'a', note: 'mới', version: 2, season });
  assert.equal(b, items[1]);
  assert.equal(applySavedRecord(items, { id: 'a', version: 2, season: 's2' })[0].season, 's2');
  assert.equal(applySavedRecord(items, { id: 'a', version: 2, season: null })[0].season, null);
  assert.equal(applySavedRecord(items, undefined), items);
});

test('a lost answer is resolved from the version and content on the server', () => {
  const form = { title: 'Phân bón ', amount: 50000, budget: '', note: '', version: 3 };
  const saved = { title: 'Phân bón', amount: '50000', budget: 0, note: '', version: 4 };
  assert.equal(reconcileSave(form, { ...saved, title: 'Tên cũ', version: 3 }), 'not-saved');
  assert.equal(reconcileSave(form, saved), 'saved');
  assert.equal(reconcileSave(form, { ...saved, amount: '60000' }), 'conflict');
  assert.equal(reconcileSave(form, { ...saved, budget: 10 }), 'conflict');
  assert.equal(reconcileSave({ ...form, user: 'x' }, { ...saved, user: 'y' }, ['title', 'amount']), 'saved');
  // A chosen photo cannot be compared, so the result is never reported as saved.
  assert.equal(reconcileSave({ ...form, imageFile: {} }, { ...saved, imageFile: null }), 'conflict');
});

test('a refused delete explains that nothing was deleted', () => {
  assert.match(deleteErrorMessage({ response: { status: 409, data: { message: 'x' } } }), /chưa bị xóa/);
  assert.equal(deleteErrorMessage({ response: { status: 404, data: { message: 'Không tồn tại.' } } }, 'Lỗi'), 'Không tồn tại.');
  assert.equal(deleteErrorMessage({}, 'Lỗi'), 'Lỗi');
});
