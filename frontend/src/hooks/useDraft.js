import { useState, useEffect, useRef, useCallback } from 'react';
import { indexedDBService } from '../utils/indexedDB';
import { useAuth } from '../contexts/AuthContext';
import { useNetworkStatus } from './useNetworkStatus';
import { useLedgerRequestScope } from './useLedgerRequestScope';

export function useDraft(draftType, draftId) {
 const { user } = useAuth(), isOnline = useNetworkStatus();
 const userId = user?.id || user?._id, compositeDraftId = String(userId) + '_' + draftId;
 const scope = useLedgerRequestScope('draft|' + compositeDraftId);
 const [draftStatus, setDraftStatus] = useState(null), [hasUnsyncedDraft, setHasUnsyncedDraft] = useState(false), [draftData, setDraftData] = useState(null);
 const timerRef = useRef(null);
 const [loadedScope, setLoadedScope] = useState(scope.key);
 if (loadedScope !== scope.key) {
  setLoadedScope(scope.key); setHasUnsyncedDraft(false); setDraftData(null); setDraftStatus(null);
 }
 useEffect(() => {
  const attempt = scope.begin('load');
  if(userId) indexedDBService.getDraft(compositeDraftId).then(draft => {
   if(!scope.current(attempt))return;
   if(draft && draft.userId === userId){setHasUnsyncedDraft(true);setDraftData(draft);setDraftStatus('UNSYNCED');}
  }).catch(() => { if(scope.current(attempt))setDraftStatus(null); });
 }, [scope, compositeDraftId, userId]);
 const saveDraft = useCallback(async (formData, images = [], areaId = '') => {
  if(!userId)return; const attempt=scope.begin('write');setDraftStatus('SAVING');
  try{await indexedDBService.saveDraft({draftId:compositeDraftId,userId,type:draftType,areaId,formData,images,syncStatus:'DRAFT'});if(scope.current(attempt))setDraftStatus('SAVED');}
  catch{if(scope.current(attempt))setDraftStatus(null);}
  // A live autosave is not a recovered draft. Only the initial load offers restore.
 }, [scope, userId, compositeDraftId, draftType]);
 const saveDraftDebounced = useCallback((formData, images = [], areaId = '') => {
  if(timerRef.current)clearTimeout(timerRef.current);const attempt=scope.capture();setDraftStatus('SAVING');
  timerRef.current=scope.delay(attempt,()=>saveDraft(formData,images,areaId),1000);
 }, [scope, saveDraft]);
 const deleteDraft = useCallback(async () => {
  if(!userId)return;if(timerRef.current)clearTimeout(timerRef.current);const attempt=scope.begin('write');
  try{await indexedDBService.deleteDraft(compositeDraftId);if(scope.current(attempt)){setHasUnsyncedDraft(false);setDraftData(null);setDraftStatus(null);}}
  catch{if(scope.current(attempt))setDraftStatus(null);}
 }, [scope, userId, compositeDraftId]);
 return {draftStatus,hasUnsyncedDraft,draftData,saveDraft,saveDraftDebounced,deleteDraft,isOnline};
}
