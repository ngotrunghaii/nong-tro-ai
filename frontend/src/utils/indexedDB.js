const DB_NAME = 'NongTroAIDB';
const STORE_NAME = 'drafts';

// Reuse the open connection so that leaving a form starts its write transaction
// immediately, before the next view can start a read on the same store.
let connection;
const initDB = () => new Promise((resolve, reject) => {
  const request = indexedDB.open(DB_NAME, 1);
  request.onerror = () => reject(request.error);
  let blocked = false;
  request.onblocked = () => { blocked = true; reject(new Error('Draft storage blocked')); };
  request.onupgradeneeded = () => {
    const store = request.result.createObjectStore(STORE_NAME, { keyPath: 'draftId' });
    store.createIndex('userId', 'userId', { unique: false });
    store.createIndex('type', 'type', { unique: false });
  };
  request.onsuccess = () => {
    const db = request.result;
    if (blocked) { db.close(); return; }
    if (connection) { db.close(); resolve(connection); return; }
    connection = db;
    const release = () => { if (connection === db) connection = null; };
    db.onversionchange = () => { release(); db.close(); };
    db.onclose = release;
    resolve(db);
  };
});

export const draftRevision = draft => draft?.revision ?? draft?.updatedAt ?? null;
const fields = {
  EXPENSE: ['cultivationAreaId','seasonId','title','category','amount','expenseDate','paymentStatus','paymentMethod','supplier','note'],
  HARVEST: ['cultivationAreaId','seasonId','title','quantity','unit','unitPrice','harvestDate','buyer','quality','paymentStatus','note'],
  FARMING_LOG: ['areaId','seasonId','activityType','date','content','performer','note'],
};
export const isValidDraft = draft => !!draft && typeof draft.type === 'string' && Object.hasOwn(fields, draft.type)
  && typeof draft.userId === 'string' && typeof draft.draftId === 'string'
  && draft.draftId === draft.userId + '_' + draft.type + '_FORM'
  && !!draft.formData && typeof draft.formData === 'object' && !Array.isArray(draft.formData)
  && Object.keys(draft.formData).length > 0
  && Object.entries(draft.formData).every(([key, value]) => fields[draft.type].includes(key)
    && (typeof value === 'string'
      || ['amount','quantity','unitPrice'].includes(key) && typeof value === 'number' && Number.isFinite(value)))
  && (draft.images === undefined || Array.isArray(draft.images) && draft.images.every(file => file instanceof Blob));

// A successful request is not a committed transaction. Resolve only on transaction completion.
const transaction = async (mode, action, options = {}) => {
  const db = connection || await initDB();
  if (options.isCurrent && !options.isCurrent()) return false;
  return new Promise((resolve, reject) => {
    let result = false;
    let tx;
    try {
      tx = db.transaction(STORE_NAME, mode);
      tx.oncomplete = () => resolve(result);
      tx.onabort = () => reject(tx.error || new DOMException('Draft transaction aborted', 'AbortError'));
      tx.onerror = () => { /* onabort reports failure after rollback. */ };
      action(tx.objectStore(STORE_NAME), value => { result = value; }, () => !options.isCurrent || options.isCurrent());
    } catch (error) { if (tx) tx.abort(); reject(error); }
  });
};
const owns = (draft, userId) => !!draft && !!userId && draft.userId === String(userId)
  && typeof draft.draftId === 'string' && draft.draftId.startsWith(String(userId) + '_');

const onSuccess = (request, callback) => {
  request.onsuccess = () => {
    try { callback(); } catch { request.transaction.abort(); }
  };
};


const validSubmissionId = value => typeof value === 'string'
  && /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(value);
const submissionMetadata = (previous, draft) => {
  const submissionIds = Object.create(null);
  if (previous?.submissionIds && typeof previous.submissionIds === 'object') {
    for (const [area, key] of Object.entries(previous.submissionIds)) {
      if (validSubmissionId(key)) submissionIds[area] = key;
    }
  }
  // Upgrade the first implementation/legacy row without changing its issued key.
  if (validSubmissionId(previous?.submissionId)) {
    const previousArea = String(previous.areaId || '');
    if (!submissionIds[previousArea]) submissionIds[previousArea] = previous.submissionId;
  }
  const area = String(draft.areaId || '');
  if (!submissionIds[area]) submissionIds[area] = validSubmissionId(draft.submissionId) ? draft.submissionId : crypto.randomUUID();
  return { submissionId: submissionIds[area], submissionIds };
};

export const indexedDBService = {
  saveDraft: (draft, options = {}) => transaction('readwrite', (store, done, current) => {
    if (!owns(draft, draft.userId) || !isValidDraft(draft)) throw new Error('Invalid draft');
    const read = store.get(draft.draftId);
    onSuccess(read, () => {
      if (!current()) return;
      if (read.result && (!owns(read.result, draft.userId) || !isValidDraft(read.result))) {
        throw new Error('Cannot overwrite an unreadable draft');
      }
      // Compare inside this read/write transaction, including the case of a deleted row.
      if (options.expectedRevision && draftRevision(read.result) !== options.expectedRevision()) {
        throw new Error('Draft changed since it was read');
      }
      const data = { ...draft, ...submissionMetadata(read.result, draft),
        revision: draft.revision || crypto.randomUUID(),
        createdAt: read.result?.createdAt || draft.createdAt || new Date().toISOString(), updatedAt: new Date().toISOString() };
      store.put(data); done(data);
    });
  }, options),
  getDraft: (draftId, options = {}) => transaction('readonly', (store, done) => {
    const read = store.get(draftId);
    onSuccess(read, () => done(owns(read.result, options.userId) ? read.result : null));
  }, options),
  getDraftsByUser: (userId, options = {}) => transaction('readonly', (store, done) => {
    if (!userId) { done([]); return; }
    const read = store.index('userId').getAll(String(userId));
    onSuccess(read, () => done((read.result || []).filter(draft => owns(draft, userId))));
  }, options),
  getDraftsByUserAndType: async (userId, type) => (await indexedDBService.getDraftsByUser(userId)).filter(draft => draft.type === type),
  deleteDraft: (draftId, options = {}) => transaction('readwrite', (store, done, current) => {
    const read = store.get(draftId);
    onSuccess(read, () => {
      if (!current() || !owns(read.result, options.userId)) return;
      if (Object.hasOwn(options, 'revision') && ![].concat(options.revision).includes(draftRevision(read.result))) return;
      store.delete(draftId); done(true);
    });
  }, options),
  clearUserDrafts: (userId, options = {}) => transaction('readwrite', (store, done, current) => {
    const read = store.index('userId').getAll(String(userId));
    onSuccess(read, () => {
      if (!current()) return;
      for (const draft of read.result || []) {
        if (owns(draft, userId) && (!options.snapshots || options.snapshots.some(item => item.draftId === draft.draftId && item.revision === draftRevision(draft)))) store.delete(draft.draftId);
      }
      done(true);
    });
  }, options),
};
