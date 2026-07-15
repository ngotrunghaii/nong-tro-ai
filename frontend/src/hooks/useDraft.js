import { useState, useEffect, useRef } from 'react';
import { indexedDBService } from '../utils/indexedDB';
import { useAuth } from '../contexts/AuthContext';
import { useNetworkStatus } from './useNetworkStatus';

/**
 * Custom hook to manage offline drafts.
 * @param {string} draftType - 'EXPENSE', 'HARVEST', 'FARMING_LOG'
 * @param {string} draftId - Unique ID for the draft (usually 'EXPENSE_DRAFT', etc or unique to area)
 */
export function useDraft(draftType, draftId) {
  const { user } = useAuth();
  const isOnline = useNetworkStatus();
  
  // Status: null | 'SAVING' | 'SAVED' | 'UNSYNCED'
  const [draftStatus, setDraftStatus] = useState(null);
  const [hasUnsyncedDraft, setHasUnsyncedDraft] = useState(false);
  const [draftData, setDraftData] = useState(null);
  
  const timerRef = useRef(null);
  const userId = user?.id || user?._id;

  // Generate a composite ID if needed, but since each user usually has 1 active form at a time,
  // draftId like 'EXPENSE_FORM' is sufficient per user.
  const compositeDraftId = `${userId}_${draftId}`;

  useEffect(() => {
    if (userId) {
      checkDraft();
    }
  }, [userId, compositeDraftId]);

  const checkDraft = async () => {
    try {
      const draft = await indexedDBService.getDraft(compositeDraftId);
      if (draft && draft.userId === userId) {
        setHasUnsyncedDraft(true);
        setDraftData(draft);
        setDraftStatus('UNSYNCED');
      } else {
        setHasUnsyncedDraft(false);
        setDraftData(null);
        setDraftStatus(null);
      }
    } catch (error) {
      console.error('Lỗi khi kiểm tra bản nháp:', error);
    }
  };

  const saveDraft = async (formData, images = [], areaId = '') => {
    if (!userId) return;
    
    try {
      setDraftStatus('SAVING');
      const draftToSave = {
        draftId: compositeDraftId,
        userId,
        type: draftType,
        areaId,
        formData,
        images, // File/Blob array
        syncStatus: 'DRAFT'
      };
      
      await indexedDBService.saveDraft(draftToSave);
      setDraftStatus('SAVED');
      setHasUnsyncedDraft(true);
      setDraftData(draftToSave);
    } catch (error) {
      console.error('Lỗi khi lưu bản nháp:', error);
      setDraftStatus(null);
    }
  };

  const saveDraftDebounced = (formData, images = [], areaId = '') => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    setDraftStatus('SAVING');
    timerRef.current = setTimeout(() => {
      saveDraft(formData, images, areaId);
    }, 1000);
  };

  const deleteDraft = async () => {
    if (!userId) return;
    try {
      await indexedDBService.deleteDraft(compositeDraftId);
      setHasUnsyncedDraft(false);
      setDraftData(null);
      setDraftStatus(null);
      if (timerRef.current) clearTimeout(timerRef.current);
    } catch (error) {
      console.error('Lỗi khi xóa bản nháp:', error);
    }
  };

  return {
    draftStatus,
    hasUnsyncedDraft,
    draftData,
    saveDraft,
    saveDraftDebounced,
    deleteDraft,
    isOnline
  };
}
