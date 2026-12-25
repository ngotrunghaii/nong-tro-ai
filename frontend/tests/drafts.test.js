import assert from 'node:assert/strict';
import test from 'node:test';
import { isValidDraft, draftRevision } from '../src/utils/indexedDB.js';

function draft(type, formData) {
  return { draftId: 'qa_' + type + '_FORM', userId: 'qa', type, formData };
}

for (const [type, partial] of [
  ['EXPENSE', { title: 'Mua vật tư' }],
  ['HARVEST', { quantity: 2.5 }],
  ['FARMING_LOG', { content: 'Tưới' }],
]) {
  test(type + ' restores incomplete input only under its own account and form key', () => {
    const row = draft(type, partial);
    assert.equal(isValidDraft(row), true);
    assert.equal(isValidDraft({ ...row, userId: 'other' }), false);
    assert.equal(isValidDraft({ ...row, draftId: 'qa_other_FORM' }), false);
    assert.equal(isValidDraft({ ...row, formData: { ...partial, unrelated: 'unexpected' } }), false);
  });
}

test('Reject malformed drafts without mutating the original data', () => {
  for (const form of [null, [], {}, { title: {} }, { amount: NaN }, { amount: Infinity }, { title: 5 }]) {
    const row = draft('EXPENSE', form);
    const original = structuredClone(row);
    assert.equal(isValidDraft(row), false);
    assert.deepEqual(row, original);
  }
});

test('Journal attachments must be binary files', () => {
  const row = draft('FARMING_LOG', { content: 'Kiểm tra vườn' });
  assert.equal(isValidDraft({ ...row, images: [new Blob(['fixture'])] }), true);
  assert.equal(isValidDraft({ ...row, images: [{ name: 'not-a-file' }] }), false);
});

test('Keep the revision used to delete exactly the submitted draft, including older rows', () => {
  assert.equal(draftRevision({ revision: 'new', updatedAt: 'old' }), 'new');
  assert.equal(draftRevision({ updatedAt: 'old' }), 'old');
  assert.equal(draftRevision(null), null);
});
