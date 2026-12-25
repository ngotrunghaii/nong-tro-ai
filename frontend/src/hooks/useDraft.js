import { useState, useEffect, useLayoutEffect, useRef, useCallback } from 'react';
import { indexedDBService, isValidDraft, draftRevision } from '../utils/indexedDB';
import { authStorage } from '../utils/authStorage';
import { useAuth } from '../contexts/AuthContext';
import { useNetworkStatus } from './useNetworkStatus';
import { useLedgerRequestScope } from './useLedgerRequestScope';

export function useDraft(draftType, draftId) {
  const { user } = useAuth(), isOnline = useNetworkStatus();
  const userId = String(user?.id || user?._id || ''), compositeDraftId = userId + '_' + draftId;
  const scope = useLedgerRequestScope('draft|' + compositeDraftId);
  const [state, setState] = useState({ key: '', ready: false, status: null, data: null, recovered: false });
  const timer = useRef(null), revision = useRef(null), submission = useRef(null);
  const pending = useRef(null), committed = useRef(null), replaced = useRef(false);
  const view = state.key === scope.key ? state : { ready: false, status: null, data: null, recovered: false };
  // Manual submission must respect the same read and validation checks as autosave.
  const canWrite = !!userId && view.ready && view.status !== 'INVALID' && view.status !== 'UNSYNCED';
  const retryLoadDraft = useCallback(() => {
    const attempt = scope.begin('load'), versionAtStart = revision.current;
    const isCurrentRead = () => scope.current(attempt) && revision.current === versionAtStart;
    indexedDBService.getDraft(compositeDraftId, { userId, isCurrent: isCurrentRead }).then(draft => {
      if (!isCurrentRead()) return;
      committed.current = revision.current = draftRevision(draft);
      submission.current = draft?.submissionId || null;
      replaced.current = false;
      setState({ key: scope.key, ready: true, data: draft || null, recovered: !!draft,
        status: draft && !isValidDraft(draft) ? 'INVALID' : draft ? 'UNSYNCED' : null });
    }).catch(() => { if (isCurrentRead()) setState({ key: scope.key, ready: false, status: 'LOAD_ERROR', data: null, recovered: false }); });
  }, [scope, compositeDraftId, userId]);
  useEffect(() => { retryLoadDraft(); }, [retryLoadDraft]);
  const cancelPending = useCallback(() => {
    clearTimeout(timer.current);
    pending.current = null;
    scope.begin('write');
  }, [scope]);

  // Share one write between the timer, explicit close and page lifecycle events.
  const flushDraft = useCallback(() => {
    const job = pending.current;
    if (!job) return Promise.resolve(true);
    clearTimeout(timer.current);
    if (job.writing) return job.writing;

    const { attempt, draft } = job;
    const isCurrent = () => pending.current === job && (scope.current(attempt) ||
      (job.leaving && authStorage.getRevision() === attempt.revision));
    job.writing = indexedDBService.saveDraft(draft, {
      isCurrent,
      expectedRevision: () => committed.current,
    }).then(result => {
      // A previous transaction may have committed just as another input arrived.
      if (result) committed.current = result.revision;
      if (!result || !scope.current(attempt)) return null;
      pending.current = null;
      submission.current = result.submissionId;
      const removedCopy = replaced.current ? { data: null, recovered: false } : null;
      replaced.current = false;
      setState(previous => ({ ...previous, ...removedCopy, status: 'SAVED' }));
      return result.revision;
    }).catch(() => {
      job.writing = null;
      if (scope.current(attempt)) setState(previous => ({ ...previous, status: 'ERROR' }));
      return null;
    });
    return job.writing;
  }, [scope]);

  useLayoutEffect(() => {
    const hide = () => { if (document.visibilityState === 'hidden') flushDraft(); };
    document.addEventListener('visibilitychange', hide);
    window.addEventListener('pagehide', flushDraft);
    return () => {
      document.removeEventListener('visibilitychange', hide);
      window.removeEventListener('pagehide', flushDraft);
      if (pending.current) {
        pending.current.leaving = true;
        flushDraft();
      }
    };
  }, [flushDraft]);

  // A reload can end the document before pagehide gets a chance to commit.
  // Start earlier only while dirty, without prompting or blocking navigation.
  useLayoutEffect(() => {
    if (view.status !== 'SAVING') return;
    const saveBeforeUnload = () => { flushDraft(); };
    window.addEventListener('beforeunload', saveBeforeUnload);
    return () => window.removeEventListener('beforeunload', saveBeforeUnload);
  }, [view.status, flushDraft]);

  const markDraftDirty = useCallback(() => {
    const ticket = scope.capture();
    if (ticket.key !== scope.key || !scope.current(ticket)) return;
    cancelPending();
    setState(previous => previous.key === scope.key && previous.ready && previous.status !== 'INVALID'
      ? { ...previous, status: null } : previous);
  }, [scope, cancelPending]);
  const getSubmissionKey = useCallback(() => submission.current, []);
  const queueDraft = useCallback((formData, images, areaId, delayed) => {
    if (!canWrite) return null;
    clearTimeout(timer.current);
    const attempt = scope.begin('write');
    const draft = { draftId: compositeDraftId, userId, type: draftType, areaId,
      formData, images, revision: crypto.randomUUID(), syncStatus: 'DRAFT' };
    revision.current = draft.revision;
    pending.current = { attempt, draft };
    setState(previous => ({ ...previous, key: scope.key, status: 'SAVING' }));
    if (delayed) timer.current = scope.delay(attempt, flushDraft, 1000);
    else return flushDraft();
  }, [scope, canWrite, compositeDraftId, userId, draftType, flushDraft]);
  const saveDraft = useCallback((form, images = [], areaId = '') =>
    queueDraft(form, images, areaId, false), [queueDraft]);
  const saveDraftDebounced = useCallback((form, images = [], areaId = '') =>
    queueDraft(form, images, areaId, true), [queueDraft]);
  // Without a version this is the user's "Bỏ bản nháp": the stored copy goes, even if a newer write was queued and cancelled.
  const deleteDraft = useCallback(async submitted => {
    if (!userId) return false;
    const discarding = submitted === undefined, version = discarding ? revision.current : submitted;
    // The old copy stays when it cannot be discarded: input typed meanwhile must not be saved over it.
    const keepOldCopy = status => {
      if (discarding) cancelPending();
      setState(previous => ({ ...previous, key: scope.key, status: status || (previous.status === 'SAVING' ? null : previous.status) }));
    };
    if (version === revision.current) cancelPending();
    const attempt = scope.begin('delete');
    try {
      const removed = await indexedDBService.deleteDraft(compositeDraftId, { userId, revision: discarding ? [version, committed.current] : version, isCurrent: () => scope.current(attempt) });
      if (!removed && discarding && scope.current(attempt)) keepOldCopy();
      if (removed && scope.current(attempt) && version === revision.current) {
        committed.current = revision.current = null; submission.current = null;
        setState({ key: scope.key, ready: true, status: null, data: null, recovered: false });
      } else if (removed && scope.current(attempt) && (discarding || version === committed.current)) {
        // New input was queued during the delete: it starts a new draft instead of updating the removed one.
        // The removed copy leaves the state with that save, so the queued write is not restarted.
        committed.current = null; submission.current = null; replaced.current = true;
      }
      return removed;
    } catch {
      if (scope.current(attempt)) keepOldCopy('ERROR');
      return false;
    }
  }, [scope, userId, compositeDraftId, cancelPending]);
  return { draftStatus: view.status, isDraftReady: view.ready,
    canAutosave: canWrite, hasUnsyncedDraft: view.recovered, draftData: view.status === 'INVALID' ? null : view.data,
    markDraftDirty, getSubmissionKey, saveDraft, saveDraftDebounced, flushDraft, deleteDraft, retryLoadDraft, isOnline };
}
