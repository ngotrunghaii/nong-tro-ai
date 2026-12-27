import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import Feedback from '../src/models/Feedback.js';
import User from '../src/models/User.js';
import { createFeedback } from '../src/controllers/feedbackController.js';
import { updateFeedbackStatus } from '../src/controllers/adminController.js';
import { getNotifications, markAllRead, markRead } from '../src/controllers/notificationController.js';

const call = async (handler, user, { body = {}, params = {} } = {}) => {
  const res = { status(code) { this.code = code; return this; }, json(data) { this.body = JSON.parse(JSON.stringify(data)); return this; } };
  await handler({ user, body, params, query: {}, headers: {} }, res, (error) => { throw error; });
  return res;
};
const list = async (user) => (await call(getNotifications, user)).body.data;
const send = async (user, subject) => {
  const res = await call(createFeedback, user, { body: { category: 'OTHER', subject, message: 'Nội dung phản hồi QA' } });
  assert.equal(res.code, 201);
  return res.body.data;
};
const reply = (admin, id, adminNote, status = 'IN_PROGRESS') =>
  call(updateFeedbackStatus, admin, { params: { id }, body: { status, ...(adminNote === undefined ? {} : { adminNote }) } });

test('Feedback notifications on a fresh, loopback-only QA instance', async (t) => {
  const qa = createRequire(new URL('../../qa/browser/package.json', import.meta.url));
  const binary = fileURLToPath(new URL('../../qa/browser/node_modules/.cache/mongodb-memory-server/mongod-x64-win32-8.2.6.exe', import.meta.url));
  assert.ok(existsSync(binary), 'Requires the cached QA MongoDB binary');
  for (const key of Object.keys(process.env)) if (key.startsWith('MONGOMS_')) delete process.env[key];
  process.env.MONGOMS_RUNTIME_DOWNLOAD = 'false';
  process.env.MONGOMS_SYSTEM_BINARY_VERSION_CHECK = 'false';
  const { MongoMemoryServer } = qa('mongodb-memory-server-core');
  const server = await MongoMemoryServer.create({
    binary: { systemBinary: binary, version: '8.2.6' }, instance: { ip: '127.0.0.1' },
  });
  t.after(async () => {
    try { await mongoose.disconnect(); } finally { await server.stop(); }
  });
  await mongoose.connect(`mongodb://127.0.0.1:${server.instanceInfo.port}/notifications_qa`, { directConnection: true });
  assert.equal(mongoose.connection.host, '127.0.0.1');

  const person = async (fullName, role) => {
    const user = { _id: new mongoose.Types.ObjectId(), fullName, role, email: `${role}-${fullName.length}@codex-qa.invalid` };
    await User.collection.insertOne({ ...user, email: `${user._id}@codex-qa.invalid` });
    return user;
  };
  const admin = await person('Quản trị A', 'admin');
  const admin2 = await person('Quản trị B', 'admin');
  const farmers = await Promise.all(['Bình', 'Chi', 'Dung'].map((name) => person(name, 'user')));
  let sent;

  await t.test('new feedback notifies every admin once and no farmer', async () => {
    sent = await Promise.all(farmers.map((farmer, i) => send(farmer, `PH ${i}`)));
    for (const reader of [admin, admin2]) {
      const { items, unread } = await list(reader);
      assert.equal(unread, 3);
      assert.deepEqual(items.map((item) => `${item.senderName}:${item.subject}`).sort(), ['Bình:PH 0', 'Chi:PH 1', 'Dung:PH 2']);
    }
    for (const farmer of farmers) assert.deepEqual(await list(farmer), { items: [], unread: 0 });
    assert.ok(!('seenByAdmins' in sent[0]));
  });

  await t.test('a reply notifies only the farmer who sent the feedback', async () => {
    await reply(admin, sent[0]._id, 'Trả lời Bình');
    const { items, unread } = await list(farmers[0]);
    assert.equal(unread, 1);
    assert.deepEqual(items.map((item) => [item.type, item.feedbackId]), [['FEEDBACK_REPLY', sent[0]._id]]);
    for (const other of farmers.slice(1)) assert.equal((await list(other)).unread, 0);
  });

  await t.test('one account cannot mark the notification of another', async () => {
    await call(markRead, farmers[1], { body: { type: 'FEEDBACK_REPLY', feedbackId: sent[0]._id } });
    assert.equal((await list(farmers[0])).unread, 1);
    assert.equal((await call(markRead, farmers[0], { body: { type: 'FEEDBACK_NEW', feedbackId: sent[0]._id } })).code, 403);
    assert.equal((await call(markRead, admin, { body: { type: 'constructor', feedbackId: sent[0]._id } })).code, 400);
    assert.equal((await list(admin)).unread, 3);
  });

  await t.test('reading is stored per account, and only a different note notifies again', async () => {
    await call(markRead, admin, { body: { type: 'FEEDBACK_NEW', feedbackId: sent[0]._id } });
    assert.equal((await list(admin)).unread, 2);
    assert.equal((await list(admin2)).unread, 3);
    await call(markRead, farmers[0], { body: { type: 'FEEDBACK_REPLY', feedbackId: sent[0]._id } });
    await reply(admin, sent[0]._id, 'Trả lời Bình', 'RESOLVED');
    await reply(admin, sent[0]._id, undefined, 'CLOSED');
    assert.equal((await list(farmers[0])).unread, 0);
    await reply(admin2, sent[0]._id, 'Bổ sung');
    const { items, unread } = await list(farmers[0]);
    assert.equal(unread, 1);
    assert.equal(items.length, 1);
  });

  await t.test('read all keeps what arrived after the list was shown', async () => {
    const shown = (await list(admin)).items[0].at;
    await new Promise((resolve) => { setTimeout(resolve, 5); });
    const late = await send(farmers[2], 'Đến sau');
    await call(markAllRead, admin, { body: { before: shown } });
    const { items, unread } = await list(admin);
    assert.equal(unread, 1);
    assert.equal(items.find((item) => !item.read).feedbackId, late._id);
    assert.equal((await call(markAllRead, admin, { body: { before: 'x' } })).code, 400);
  });

  await t.test('feedback sent before notifications existed does not notify until there is a new reply', async () => {
    const { insertedId } = await Feedback.collection.insertOne({
      user: farmers[1]._id, category: 'OTHER', subject: 'Cũ', message: 'Phản hồi trước đây', contactEmail: 'x@codex-qa.invalid',
      status: 'RESOLVED', adminNote: 'Đã trả lời', createdAt: new Date(), updatedAt: new Date(),
    });
    assert.equal((await list(admin)).unread, 1);
    assert.equal((await list(farmers[1])).unread, 0);
    await reply(admin, String(insertedId), 'Trả lời mới');
    assert.equal((await list(farmers[1])).unread, 1);
  });
});
