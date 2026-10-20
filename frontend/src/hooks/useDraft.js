import { useState, useEffect, useRef, useCallback } from 'react';
import { indexedDBService, isValidDraft, draftRevision } from '../utils/indexedDB';
import { useAuth } from '../contexts/AuthContext';
import { useNetworkStatus } from './useNetworkStatus';
import { useLedgerRequestScope } from './useLedgerRequestScope';

export function useDraft(draftType, draftId) {
  const { user } = useAuth(), isOnline = useNetworkStatus();
  const userId = String(user?.id || user?._id || ''), compositeDraftId = userId + '_' + draftId;
  const scope = useLedgerRequestScope('draft|' + compositeDraftId);
  const [state, setState] = useState({ key: '', ready: false, status: null, data: null, recovered: false });
  const timer = useRef(null), revision = useRef(null), submission = useRef(null);
  const view = state.key === scope.key ? state : { ready: false, status: null, data: null, recovered: false };
  const retryLoadDraft = useCallback(() => {
    const attempt = scope.begin('load'), versionAtStart = revision.current;
    const isCurrentRead = () => scope.current(attempt) && revision.current === versionAtStart;
    indexedDBService.getDraft(compositeDraftId, { userId, isCurrent: isCurrentRead }).then(draft => {
      if (!isCurrentRead()) return;
      revision.current = draftRevision(draft);
      submission.current = draft?.submissionId || null;
      setState({ key: scope.key, ready: true, data: draft || null, recovered: !!draft,
        status: draft && !isValidDraft(draft) ? 'INVALID' : draft ? 'UNSYNCED' : null });
    }).catch(() => { if (isCurrentRead()) setState({ key: scope.key, ready: false, status: 'LOAD_ERROR', data: null, recovered: false }); });
  }, [scope, compositeDraftId, userId]);
  useEffect(() => { retryLoadDraft(); }, [retryLoadDraft]);
  const persist = useCallback(async (attempt, formData, images, areaId, version) => {
    try {
      const result = await indexedDBService.saveDraft({ draftId: compositeDraftId, userId, type: draftType, areaId,
        formData, images, revision: version, syncStatus: 'DRAFT' }, { isCurrent: () => scope.current(attempt) });
      if (!result || !scope.current(attempt)) return null;
      submission.current = result.submissionId;
      setState(previous => ({ ...previous, key: scope.key, ready: true, status: 'SAVED' }));
      return version;
    } catch {
      if (scope.current(attempt)) setState(previous => ({ ...previous, key: scope.key, status: 'ERROR' }));
      return null;
    }
  }, [scope, compositeDraftId, userId, draftType]);
  // Invalidate pending writes in the same input event as the form change.
  const markDraftDirty = useCallback(() => {
    const ticket = scope.capture();
    if (ticket.key !== scope.key || !scope.current(ticket)) return;
    clearTimeout(timer.current);
    scope.begin('write');
    setState(previous => previous.key === scope.key && previous.ready && previous.status !== 'INVALID'
      ? { ...previous, status: 'SAVING' } : previous);
  }, [scope]);
  const getSubmissionKey = useCallback(() => submission.current, []);
  const saveDraft = useCallback((formData, images = [], areaId = '') => {
    if (!userId) return Promise.resolve(null);
    clearTimeout(timer.current);
    const attempt = scope.begin('write'), version = crypto.randomUUID();
    revision.current = version;
    setState(previous => ({ ...previous, key: scope.key, status: 'SAVING' }));
    return persist(attempt, formData, images, areaId, version);
  }, [scope, userId, persist]);
  const saveDraftDebounced = useCallback((formData, images = [], areaId = '') => {
    if (!userId) return;
    clearTimeout(timer.current);
    const attempt = scope.begin('write'), version = crypto.randomUUID();
    revision.current = version;
    setState(previous => ({ ...previous, key: scope.key, status: 'SAVING' }));
    timer.current = scope.delay(attempt, () => persist(attempt, formData, images, areaId, version), 1000);
  }, [scope, userId, persist]);
  const deleteDraft = useCallback(async (version = revision.current) => {
    if (!userId) return false;
    if (version === revision.current) clearTimeout(timer.current);
    const attempt = scope.begin('delete');
    try {
      const removed = await indexedDBService.deleteDraft(compositeDraftId, { userId, revision: version, isCurrent: () => scope.current(attempt) });
      if (removed && scope.current(attempt) && version === revision.current) {
        scope.begin('write'); revision.current = null; submission.current = null;
        setState({ key: scope.key, ready: true, status: null, data: null, recovered: false });
      }
      return removed;
    } catch {
      if (scope.current(attempt)) setState(previous => ({ ...previous, key: scope.key, status: 'ERROR' }));
      return false;
    }
  }, [scope, userId, compositeDraftId]);
  return { draftStatus: view.status, isDraftReady: view.ready,
    canAutosave: view.ready && view.status !== 'INVALID', hasUnsyncedDraft: view.recovered, draftData: view.status === 'INVALID' ? null : view.data,
    markDraftDirty, getSubmissionKey, saveDraft, saveDraftDebounced, deleteDraft, retryLoadDraft, isOnline };
}
