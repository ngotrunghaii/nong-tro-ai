import DraftSubmissionStatus from '../ui/DraftSubmissionStatus';
import { useLedgerRequestScope } from '../../hooks/useLedgerRequestScope';
import { useAreaSeasons } from '../../hooks/useAreaSeasons';
import { seasonOptions } from '../../utils/seasonOptions';
import SearchSelect from '../ui/SearchSelect';
import DateInput from '../ui/DateInput';
import { todayDateOnly, toDateOnly } from '../../utils/dateInput';
import { useState, useEffect, useLayoutEffect, useRef, useCallback } from 'react';
import useDialogFocus from '../../hooks/useDialogFocus';
import { X, Wallet, AlertCircle, Loader2, Plus, ChevronUp, MapPin, WifiOff, Save, RefreshCw } from 'lucide-react';
import apiClient from '../../services/apiClient';
import useScrollToMessage from '../../hooks/useScrollToMessage';
import { useNetworkStatus } from '../../hooks/useNetworkStatus';
import RecordConflictNotice from '../ui/RecordConflictNotice';
import { isRecordConflict, isUnconfirmedSave, reconcileSave, reloadErrorMessage, UNCONFIRMED_CREATE_MESSAGE } from '../../utils/recordConflict';
import { useDraft } from '../../hooks/useDraft';
import { CROP_OPTIONS } from '../../utils/cropTypes';
import { EXPENSE_CATEGORY_LABELS, labelOptions } from '../../utils/labels';
import MoneyInput from '../ui/MoneyInput';
import { parseMoneyInput } from '../../utils/moneyInputValidation';

// ─── Constants ────────────────────────────────────────────────────────────────

const CATEGORY_OPTIONS = labelOptions(EXPENSE_CATEGORY_LABELS);

const PAYMENT_STATUS_OPTIONS = [
  { value: 'paid',    label: 'Đã thanh toán' },
  { value: 'pending', label: 'Chưa thanh toán' },
];

const PAYMENT_METHOD_OPTIONS = [
  { value: 'cash',          label: 'Tiền mặt' },
  { value: 'bank_transfer', label: 'Chuyển khoản' },
  { value: 'other',         label: 'Khác' },
];

const todayStr = () => todayDateOnly();

// Preserve the calendar date stored by the API.
const toDateInput = (val) => toDateOnly(val) || todayStr();

const INITIAL_EXPENSE_FORM = {
  cultivationAreaId: '',
  seasonId: '',
  title: '',
  category: '',
  amount: '',
  expenseDate: todayStr(),
  paymentStatus: 'paid',
  paymentMethod: 'cash',
  supplier: '',
  note: '',
};

const INITIAL_AREA_FORM = {
  name: '',
  cropType: '',
  areaSize: '',
  areaUnit: 'ha',
  location: '',
};

const expenseToForm = (expense, defaultAreaId) => ({
  cultivationAreaId: String(expense.cultivationArea || defaultAreaId || ''),
  seasonId: expense.season?._id || expense.season?.id || (typeof expense.season === 'string' ? expense.season : ''),
  title: expense.title || '',
  category: expense.category || '',
  amount: expense.amount !== undefined ? String(expense.amount) : '',
  expenseDate: toDateInput(expense.expenseDate),
  paymentStatus: expense.paymentStatus || 'paid',
  paymentMethod: expense.paymentMethod || 'cash',
  supplier: expense.supplier || '',
  note: expense.note || '',
  version: expense.version ?? 0,
});

// ─── Component ────────────────────────────────────────────────────────────────

/**
 * Modal form ghi / sửa chi phí.
 *
 * Props:
 *  - isOpen: boolean
 *  - onClose: () => void
 *  - areas: [{ id, name }]
 *  - defaultAreaId: string
 *  - onSuccess: () => void
 *  - onAreasRefresh: () => Promise<void>
 *  - editingExpense: expense object | null  — nếu có thì chạy chế độ sửa
 */
export default function ExpenseFormModal({
  isOpen,
  onClose,
  areas: propAreas,
  defaultAreaId,
  onSuccess,
  onAreasRefresh,
  editingExpense,
}) {
  const dialogRef = useDialogFocus(isOpen);
  const isEditMode = Boolean(editingExpense);
  const [areas, setAreas] = useState(propAreas || []);

  // ── Expense form state ────────────────────────────────────────────────────────
  const [form, setForm] = useState({ ...INITIAL_EXPENSE_FORM, cultivationAreaId: defaultAreaId || '' });
  const [errors, setErrors] = useState({});
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState(null);
  const errorRef = useScrollToMessage(saveError);
  const [submissionRecovery, setSubmissionRecovery] = useState(null);
  const [conflict, setConflict] = useState(null);
  const [successMsg, setSuccessMsg] = useState('');
  const isOnline = useNetworkStatus();
  const scope = useLedgerRequestScope([isOpen, defaultAreaId, editingExpense?.id || editingExpense?._id || 'new', form.cultivationAreaId].join('|'));
  const [submitScope, setSubmitScope] = useState(scope.key);
  if (submitScope !== scope.key) {
    setSubmitScope(scope.key);
    setConflict(null);
    setSubmissionRecovery(null);
    setIsSaving(false);
    setSaveError(null);
    setSuccessMsg('');
  }


  // ── Quick-create area panel state ───────────────────────────────────────
  const [showQuickCreate, setShowQuickCreate] = useState(false);
  const [areaForm, setAreaForm] = useState({ ...INITIAL_AREA_FORM });
  const [areaErrors, setAreaErrors] = useState({});
  const [isCreatingArea, setIsCreatingArea] = useState(false);
  const [areaCreateError, setAreaCreateError] = useState(null);
  // One key per new area: sending the same save again returns the area that already exists.
  const areaKeyRef = useRef(null);

  // Draft integration
  const { draftStatus, hasUnsyncedDraft, draftData, canAutosave, retryLoadDraft, markDraftDirty, getSubmissionKey, saveDraft, saveDraftDebounced, flushDraft, deleteDraft, isDraftReady } = useDraft('EXPENSE', 'EXPENSE_FORM');
  const [showDraftPrompt, setShowDraftPrompt] = useState(false);
  const [draftPromptDismissed, setDraftPromptDismissed] = useState(false);
  const hasUserEditedRef = useRef(false);

  useEffect(() => { setAreas(propAreas || []); }, [propAreas]);

  // Every season of the current area, plus the one already saved with the record
  const { status: seasonStatus, seasons, reload: reloadSeasons } = useAreaSeasons(form.cultivationAreaId, isOpen);
  const seasonChoices = seasonOptions(seasons, form.seasonId, editingExpense?.season, seasonStatus === 'ready');

  // Sync draft check
  useEffect(() => {
    if (!isEditMode && hasUnsyncedDraft && draftData && !draftPromptDismissed) {
      setShowDraftPrompt(true);
    } else {
      setShowDraftPrompt(false);
    }
  }, [isOpen, isEditMode, hasUnsyncedDraft, draftData, draftPromptDismissed]);

  // Auto-save draft on form change (only in create mode)
  useLayoutEffect(() => {
    if (canAutosave && (!hasUnsyncedDraft || draftPromptDismissed) && !isEditMode && !showDraftPrompt && !isSaving && isOpen) {
      const isModified = Object.keys(form).some(k => form[k] && form[k] !== (k === 'cultivationAreaId' ? defaultAreaId || '' : INITIAL_EXPENSE_FORM[k]));
      if (isModified) {
        saveDraftDebounced(form, [], form.cultivationAreaId);
      }
    }
  }, [canAutosave, hasUnsyncedDraft, draftPromptDismissed, defaultAreaId, form, isEditMode, showDraftPrompt, isSaving, isOpen, saveDraftDebounced]);

  // Đồng bộ khi modal mở — điền dữ liệu cũ nếu đang sửa
  useEffect(() => {
    if (!isOpen) { hasUserEditedRef.current = false; return; }
    if (isEditMode && editingExpense) {
      setForm(expenseToForm(editingExpense, defaultAreaId));
    } else if (!hasUserEditedRef.current) {
      setForm({ ...INITIAL_EXPENSE_FORM, cultivationAreaId: defaultAreaId || '' });
    }
    setErrors({});
    setSaveError(null);
    setConflict(null);
    setSuccessMsg('');
    setShowQuickCreate(false);
    setAreaForm({ ...INITIAL_AREA_FORM });
    setAreaErrors({});
    setAreaCreateError(null);

  }, [isOpen, isEditMode, editingExpense, defaultAreaId]);

  // Đóng bằng phím Escape
  const handleClose = useCallback(async () => {
    if (isSaving) return;
    const ticket = scope.begin('close');
    if (!await flushDraft() || !scope.current(ticket)) return;
    hasUserEditedRef.current = false;
    setDraftPromptDismissed(false);
    onClose();
  }, [isSaving, scope, flushDraft, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = e => { if (e.key === 'Escape' && !isCreatingArea) handleClose(); };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, handleClose, isCreatingArea]);

  if (!isOpen) return null;

  // ── Helpers ──────────────────────────────────────────────────────────────

  const setExpense = (field) => (e) => {
    hasUserEditedRef.current = true;
    if (!isEditMode) markDraftDirty();
    setForm((prev) => ({ ...prev, [field]: e.target.value, ...(field === 'cultivationAreaId' ? { seasonId: '' } : {}) }));
  };

  const setArea = (field) => (e) =>
    setAreaForm((prev) => ({ ...prev, [field]: e.target.value }));

  // ── Draft Actions ──────────────────────────────────────────────────────────
  const handleRestoreDraft = () => {
    hasUserEditedRef.current = true;
    if (!isEditMode) markDraftDirty();
    if (draftData && draftData.formData) {
      setForm(previous => ({ ...previous, ...draftData.formData }));
    }
    setDraftPromptDismissed(true);
    setShowDraftPrompt(false);
  };

  // The form never holds draft content before "Khôi phục", so whatever is in it was typed by the user.
  // Hide the prompt at once: autosave then covers new input while the old draft is being deleted.
  const handleDiscardDraft = async () => {
    setDraftPromptDismissed(true); setShowDraftPrompt(false);
    if (!await deleteDraft()) setDraftPromptDismissed(false);
  };

  // ── Expense validation & submit ──────────────────────────────────────────

  const validateExpense = () => {
    const errs = {};
    if (!form.cultivationAreaId) errs.cultivationAreaId = 'Vui lòng chọn khu canh tác.';
    if (!form.title.trim() || form.title.trim().length < 2)
      errs.title = 'Tiêu đề phải có ít nhất 2 ký tự.';
    if (!form.category) errs.category = 'Vui lòng chọn hạng mục.';
    const amount = parseMoneyInput(form.amount);
    if (amount.error) errs.amount = amount.error;
    if (!form.expenseDate) errs.expenseDate = 'Vui lòng chọn ngày chi.';
    return errs;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const attempt = scope.claim('submit');
    if (!attempt) return;
    const isCurrent = () => scope.current(attempt);
    let sentSubmission = null;
    let saved;
    setSubmissionRecovery(null);
    let succeeded = false;
    setSaveError(null);
    setConflict(null);

    const errs = validateExpense();
    if (Object.keys(errs).length > 0) { setErrors(errs); scope.release(attempt); return; }

    setErrors({});
    
    // An offline submit can only request a local save. The draft indicator reports its outcome.
    if (!isOnline && !isEditMode) {
      await saveDraft(form, [], form.cultivationAreaId);
      scope.release(attempt);
      return;
    }

    if (!isOnline && isEditMode) {
      setSaveError('Không thể cập nhật chi phí khi ngoại tuyến.');
      scope.release(attempt); return;
    }

    setIsSaving(true);
    try {
      const submittedDraft = !isEditMode ? await saveDraft(form, [], form.cultivationAreaId) : null;
      if (!isEditMode && !submittedDraft) throw new Error("Chưa lưu được bản nháp. Vui lòng thử lại trước khi gửi.");
      const submissionKey = getSubmissionKey();
      if (!isCurrent()) return;
      if (!isEditMode) sentSubmission = { areaId: form.cultivationAreaId, submissionKey };
      const body = {
        title: form.title.trim(),
        category: form.category,
        amount: parseMoneyInput(form.amount).value,
        expenseDate: form.expenseDate,
        paymentStatus: form.paymentStatus,
        paymentMethod: form.paymentMethod || undefined,
        supplier: form.supplier.trim() || undefined,
        note: form.note.trim() || undefined,
        seasonId: form.seasonId || null,
      };

      if (isEditMode) {
        const expenseId = editingExpense.id || editingExpense._id;
        const response = await apiClient.put(
          `/cultivation-areas/${form.cultivationAreaId}/expenses/${expenseId}`,
          { ...body, version: form.version }
        );
        if (!isCurrent()) return;
        saved = response.data?.data;
        setSuccessMsg('Đã cập nhật chi phí.');
      } else {
        const payload = { ...body, cultivationAreaId: form.cultivationAreaId };
        await apiClient.post(
          `/cultivation-areas/${form.cultivationAreaId}/expenses`,
          payload,
          { headers: { 'Idempotency-Key': submissionKey } }
        );
        if (!isCurrent()) return;
        setSuccessMsg('Đã ghi chi phí mới.');
        await deleteDraft(submittedDraft);
      }

      if (!isCurrent()) return;
      succeeded = true;
      scope.delay(attempt, () => {
        if (!isCurrent()) return;
        setSuccessMsg('');
        onClose();
        onSuccess(saved);
      }, 700);
    } catch (err) {
      if (!isCurrent()) return;
      if (sentSubmission) setSubmissionRecovery(sentSubmission);
      const unconfirmed = isUnconfirmedSave(err);
      if (isEditMode && (unconfirmed || isRecordConflict(err))) { setConflict({ state: 'conflict', unconfirmed }); return; }
      console.error('Lỗi khi lưu chi phí:', err);
      setSaveError(unconfirmed ? UNCONFIRMED_CREATE_MESSAGE : err.response?.data?.message || 'Lưu chi phí thất bại. Vui lòng thử lại.');
    } finally {
      if (isCurrent() && !succeeded) { scope.release(attempt); setIsSaving(false); }
    }
  };

  // Replace the edited content with the server copy, only when the user asks for it.
  const handleReloadLatest = async () => {
    const ticket = scope.claim('submit');
    if (!ticket) return;
    const unconfirmed = Boolean(conflict?.unconfirmed);
    setConflict({ state: 'reloading', unconfirmed });
    try {
      const id = editingExpense.id || editingExpense._id;
      const response = await apiClient.get(`/cultivation-areas/${editingExpense.cultivationArea || defaultAreaId}/expenses/${id}`);
      if (!scope.current(ticket)) return;
      const latest = response.data?.data;
      if (!latest || String(latest.id) !== String(id)) throw new Error('Invalid expenses response');
      const latestForm = expenseToForm(latest, defaultAreaId);
      if (unconfirmed) {
        const result = reconcileSave({ ...form, amount: parseMoneyInput(form.amount).value }, latestForm);
        if (result === 'saved') { onClose(); onSuccess(latest); } else setConflict({ state: result });
        return;
      }
      setForm(latestForm);
      setErrors({});
      setConflict({ state: 'reloaded' });
    } catch (err) {
      if (scope.current(ticket)) setConflict({ state: 'conflict', unconfirmed, error: reloadErrorMessage(err) });
    } finally {
      scope.release(ticket);
    }
  };

  // ── Quick-create area ────────────────────────────────────────────────────

  const validateAreaForm = () => {
    const errs = {};
    if (!areaForm.name.trim() || areaForm.name.trim().length < 2)
      errs.name = 'Tên khu phải có ít nhất 2 ký tự.';
    if (!areaForm.cropType) errs.cropType = 'Vui lòng chọn loại cây.';
    if (!areaForm.areaSize || Number(areaForm.areaSize) <= 0)
      errs.areaSize = 'Diện tích phải lớn hơn 0.';
    if (!areaForm.location.trim()) errs.location = 'Vui lòng nhập vị trí.';
    return errs;
  };

  const handleCreateArea = async () => {
    setAreaCreateError(null);
    const errs = validateAreaForm();
    if (Object.keys(errs).length > 0) { setAreaErrors(errs); return; }

    setAreaErrors({});
    setIsCreatingArea(true);
    try {
      const res = await apiClient.post('/cultivation-areas', {
        name: areaForm.name.trim(),
        cropType: areaForm.cropType,
        areaSize: Number(areaForm.areaSize),
        areaUnit: areaForm.areaUnit,
        location: areaForm.location.trim(),
        currentStage: 'planning',
      }, { headers: { 'Idempotency-Key': areaKeyRef.current ??= crypto.randomUUID() } });
      areaKeyRef.current = null;

      const newArea = res.data.data;
      const newId = newArea.id || newArea._id;

      if (onAreasRefresh) await onAreasRefresh();

      setAreas((prev) => [...prev, { id: newId, _id: newId, name: newArea.name }]);
      markDraftDirty();
      setForm((prev) => ({ ...prev, cultivationAreaId: String(newId) }));

      setAreaForm({ ...INITIAL_AREA_FORM });
      setShowQuickCreate(false);
    } catch (err) {
      console.error('Lỗi khi tạo khu canh tác nhanh:', err);
      if (err.response?.data?.code === 'DRAFT_SUBMISSION_CONFLICT') areaKeyRef.current = null;
      setAreaCreateError(isUnconfirmedSave(err) ? UNCONFIRMED_CREATE_MESSAGE : err.response?.data?.message || 'Tạo khu thất bại. Vui lòng thử lại.');
    } finally {
      setIsCreatingArea(false);
    }
  };

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div
      ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label={isEditMode ? 'Sửa chi phí' : 'Ghi chi phí mới'}
      className="farmer-modal fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4"
      style={{ backgroundColor: 'rgba(15, 23, 42, 0.45)' }}
      onClick={(e) => { if (e.target === e.currentTarget) handleClose(); }}
    >
      <div className="farmer-modal-panel w-full max-w-xl bg-white rounded-2xl sm:rounded-3xl shadow-2xl flex flex-col max-h-[90dvh] overflow-hidden min-h-0">

        {/* Header */}
        <div className="flex items-start justify-between px-7 pt-6 pb-4 border-b border-slate-100 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-red-100 flex items-center justify-center shrink-0">
              <Wallet size={20} className="text-red-600" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-slate-900 leading-tight">
                {isEditMode ? 'Sửa chi phí' : 'Ghi chi phí mới'}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">Theo dõi khoản chi cho từng khu canh tác</p>
            </div>
          </div>
          <button
            onClick={handleClose}
            disabled={isSaving}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors disabled:opacity-50"
            aria-label="Đóng modal"
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <form id="expense-form" onSubmit={handleSubmit} className="min-h-0 overflow-y-auto overscroll-contain px-4 sm:px-7 py-4 sm:py-5 space-y-4">

          {successMsg && (
            <div className="flex items-center gap-2 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-xl px-4 py-3 text-sm font-semibold">
              <span>✓</span> {successMsg}
            </div>
          )}

          {submissionRecovery && <DraftSubmissionStatus key={scope.key + submissionRecovery.submissionKey} {...submissionRecovery} flow='expenses' />}

          <RecordConflictNotice conflict={conflict} onReload={handleReloadLatest} />

          {saveError && (
            <div ref={errorRef} role="alert" className="flex items-start gap-2 bg-red-50 text-red-600 border border-red-200 rounded-xl px-4 py-3 text-sm">
              <AlertCircle size={16} className="mt-0.5 shrink-0" />
              <span>{saveError}</span>
            </div>
          )}

          {/* Offline warning */}
          {!isOnline && (
            <div className="bg-amber-50 border border-amber-200 text-amber-700 text-xs font-semibold px-3 py-2.5 rounded-xl flex items-center gap-2">
              <WifiOff size={14} className="shrink-0" />
              Đang ngoại tuyến. Dữ liệu sẽ được lưu nháp trên thiết bị.
            </div>
          )}

          {(draftStatus === 'ERROR' || draftStatus === 'LOAD_ERROR' || draftStatus === 'INVALID') && (
            <div role="alert" className="text-sm text-amber-800">
              {draftStatus === 'INVALID' ? 'Bản nháp không hợp lệ; dữ liệu gốc vẫn được giữ trên thiết bị.' : 'Không thể lưu hoặc đọc bản nháp trên thiết bị. Chưa xác nhận đã lưu.'}
              {draftStatus === 'ERROR' && <button type="button" onClick={() => saveDraft(form, [], form.cultivationAreaId)}>Thử lưu lại bản nháp</button>}
              {draftStatus === 'LOAD_ERROR' && <button type="button" onClick={retryLoadDraft}>Thử đọc lại bản nháp</button>}
              {draftStatus === 'INVALID' && <button type="button" onClick={handleDiscardDraft}>Xóa bản nháp hỏng</button>}
            </div>
          )}

          {/* Draft status indicator */}
          {!isEditMode && draftStatus && !showDraftPrompt && (
            <div className="flex items-center justify-end text-xs text-slate-500 gap-1.5">
              {draftStatus === 'SAVING' && <><Loader2 size={12} className="animate-spin" /> Đang lưu bản nháp...</>}
              {draftStatus === 'SAVED' && <><Save size={12} className="text-emerald-500" /> Đã lưu bản nháp trên thiết bị</>}
            </div>
          )}

          {/* Draft Prompt Overlay */}
          {showDraftPrompt && draftData && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-5 text-center my-4">
              <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center mx-auto mb-3 shadow-sm text-emerald-600">
                <RefreshCw size={20} />
              </div>
              <h4 className="font-bold text-slate-900 mb-1">Khôi phục bản nháp</h4>
              <p className="text-sm text-slate-600 mb-4">
                Bạn có một bản nháp chưa hoàn tất vào lúc {new Date(draftData.updatedAt).toLocaleString('vi-VN')}. 
                Bạn có muốn khôi phục không?
              </p>
              <div className="flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={handleDiscardDraft}
                  className="px-4 py-2 bg-white border border-slate-300 text-slate-600 rounded-xl text-sm font-semibold hover:bg-slate-50"
                >
                  Bỏ bản nháp
                </button>
                <button
                  type="button"
                  onClick={handleRestoreDraft}
                  className="px-4 py-2 bg-emerald-600 text-white rounded-xl text-sm font-semibold hover:bg-emerald-700 shadow-sm"
                >
                  Khôi phục
                </button>
              </div>
            </div>
          )}

          <div inert={!isEditMode && !isDraftReady} className={showDraftPrompt ? 'opacity-50 pointer-events-none transition-opacity' : 'transition-opacity'}>
            {/* Khu canh tác */}
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1.5">
                Khu canh tác <span className="text-red-500">*</span>
              </label>
            <select
              value={form.cultivationAreaId}
              onChange={setExpense('cultivationAreaId')}
              className={fieldCls(errors.cultivationAreaId)}
              disabled={isSaving || isEditMode}
            >
              <option value="">-- Chọn khu canh tác --</option>
              {areas.map((a) => (
                <option key={a.id || a._id} value={String(a.id || a._id)}>{a.name}</option>
              ))}
            </select>
            {errors.cultivationAreaId && <FieldError msg={errors.cultivationAreaId} />}

            {/* Link tạo khu nhanh — chỉ hiển thị ở chế độ tạo mới */}
            {!isEditMode && (
              <button
                type="button"
                onClick={() => { setShowQuickCreate((v) => !v); setAreaErrors({}); setAreaCreateError(null); }}
                className="mt-2 flex items-center gap-1 text-xs font-semibold text-emerald-600 hover:text-emerald-700 transition-colors"
              >
                {showQuickCreate ? <ChevronUp size={13} /> : <Plus size={13} />}
                {showQuickCreate ? 'Ẩn form tạo khu' : 'Chưa có khu canh tác? Tạo khu nhanh'}
              </button>
            )}

            {/* Quick-create area panel */}
            {showQuickCreate && !isEditMode && (
              <div className="mt-3 border border-emerald-200 rounded-2xl bg-emerald-50/40 p-4 space-y-3">
                <div className="flex items-center gap-2 mb-1">
                  <MapPin size={14} className="text-emerald-600" />
                  <span className="text-sm font-extrabold text-emerald-800">Tạo khu canh tác nhanh</span>
                </div>

                {areaCreateError && (
                  <div className="flex items-start gap-2 bg-red-50 text-red-600 border border-red-200 rounded-xl px-3 py-2 text-xs">
                    <AlertCircle size={13} className="mt-0.5 shrink-0" />
                    <span>{areaCreateError}</span>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Tên khu canh tác <span className="text-red-500">*</span>
                  </label>
                  <input type="text" placeholder="Ví dụ: Vườn sầu riêng" value={areaForm.name}
                    onChange={setArea('name')} disabled={isCreatingArea} className={fieldSmCls(areaErrors.name)} />
                  {areaErrors.name && <FieldError msg={areaErrors.name} />}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Loại cây <span className="text-red-500">*</span>
                  </label>
                  <select value={areaForm.cropType} onChange={setArea('cropType')}
                    disabled={isCreatingArea} className={fieldSmCls(areaErrors.cropType)}>
                    <option value="">-- Chọn loại cây --</option>
                    {CROP_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>{o.label}</option>
                    ))}
                  </select>
                  {areaErrors.cropType && <FieldError msg={areaErrors.cropType} />}
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div className="col-span-2">
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Diện tích <span className="text-red-500">*</span>
                    </label>
                    <input type="number" min="0" step="0.01" placeholder="0.5" value={areaForm.areaSize}
                      onChange={setArea('areaSize')} disabled={isCreatingArea} className={fieldSmCls(areaErrors.areaSize)} />
                    {areaErrors.areaSize && <FieldError msg={areaErrors.areaSize} />}
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Đơn vị</label>
                    <select value={areaForm.areaUnit} onChange={setArea('areaUnit')}
                      disabled={isCreatingArea} className={fieldSmCls()}>
                      <option value="ha">ha</option>
                      <option value="m2">m²</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Vị trí <span className="text-red-500">*</span>
                  </label>
                  <input type="text" placeholder="Ví dụ: Tây Ninh" value={areaForm.location}
                    onChange={setArea('location')} disabled={isCreatingArea} className={fieldSmCls(areaErrors.location)} />
                  {areaErrors.location && <FieldError msg={areaErrors.location} />}
                </div>

                <button type="button" onClick={handleCreateArea} disabled={isCreatingArea}
                  className="w-full flex items-center justify-center gap-2 py-2 rounded-xl text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 transition-colors disabled:opacity-60">
                  {isCreatingArea ? (
                    <><Loader2 size={14} className="animate-spin" /> Đang tạo...</>
                  ) : (
                    <><Plus size={14} /> Tạo khu</>
                  )}
                </button>
              </div>
            )}
          </div>

          {/* Mùa vụ canh tác */}
          {form.cultivationAreaId && (seasonStatus !== 'ready' || seasonChoices.length > 0) && (
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1.5">
                Mùa vụ canh tác <span className="text-xs font-normal text-slate-500">(Tùy chọn)</span>
              </label>
              <SearchSelect
                key={form.cultivationAreaId}
                value={form.seasonId || ''}
                onChange={setExpense('seasonId')}
                options={seasonChoices}
                emptyLabel="-- Chi phí chung / Không theo mùa vụ --"
                noun="mùa vụ"
                status={seasonStatus}
                onRetry={reloadSeasons}
                className={fieldCls()}
                disabled={isSaving}
              />
            </div>
          )}

          {/* Tiêu đề */}
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1.5">
              Tiêu đề chi phí <span className="text-red-500">*</span>
            </label>
            <input type="text" placeholder="Ví dụ: Mua phân bón NPK"
              value={form.title} onChange={setExpense('title')} disabled={isSaving} className={fieldCls(errors.title)} />
            {errors.title && <FieldError msg={errors.title} />}
          </div>

          {/* Hạng mục + Số tiền */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1.5">
                Hạng mục <span className="text-red-500">*</span>
              </label>
              <select value={form.category} onChange={setExpense('category')}
                className={fieldCls(errors.category)} disabled={isSaving}>
                <option value="">-- Chọn hạng mục --</option>
                {CATEGORY_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
              {errors.category && <FieldError msg={errors.category} />}
            </div>
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1.5">
                Tổng số tiền đã chi <span className="text-red-500">*</span>
              </label>
              <MoneyInput
                id="field-amount"
                value={form.amount}
                onValueChange={(val) => {
                  if (!isEditMode) markDraftDirty();
                  setForm(prev => ({ ...prev, amount: val }));
                  setErrors(prev => ({ ...prev, amount: undefined }));
                }}
                onUserType={() => { hasUserEditedRef.current = true; }}
                placeholder="Ví dụ: 2500000"
                disabled={isSaving}
                className={fieldCls(errors.amount)}
                error={errors.amount}
              />
            </div>
          </div>

          {/* Ngày chi + Trạng thái */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1.5">
                Ngày chi <span className="text-red-500">*</span>
              </label>
              <DateInput required value={form.expenseDate} onChange={setExpense('expenseDate')}
                disabled={isSaving} className={fieldCls(errors.expenseDate)} />
              {errors.expenseDate && <FieldError msg={errors.expenseDate} />}
            </div>
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1.5">
                Trạng thái thanh toán <span className="text-red-500">*</span>
              </label>
              <select value={form.paymentStatus} onChange={setExpense('paymentStatus')}
                className={fieldCls()} disabled={isSaving}>
                {PAYMENT_STATUS_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Phương thức thanh toán */}
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1.5">Phương thức thanh toán</label>
            <select value={form.paymentMethod} onChange={setExpense('paymentMethod')}
              className={fieldCls()} disabled={isSaving}>
              {PAYMENT_METHOD_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>

          {/* Nhà cung cấp */}
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1.5">Nhà cung cấp</label>
            <input type="text" placeholder="Ví dụ: Đại lý vật tư nông nghiệp A"
              value={form.supplier} onChange={setExpense('supplier')} disabled={isSaving} className={fieldCls()} />
          </div>

          {/* Ghi chú */}
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1.5">Ghi chú</label>
            <textarea rows={3} placeholder="Ghi chú thêm về khoản chi nếu có"
              value={form.note} onChange={setExpense('note')} disabled={isSaving}
              className={`${fieldCls()} resize-none`} />
          </div>
          </div>
        </form>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 px-7 py-4 border-t border-slate-100 shrink-0">
          <button type="button" onClick={handleClose} disabled={isSaving}
            className="px-5 py-2.5 rounded-xl text-sm font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 transition-colors disabled:opacity-50">
            Hủy
          </button>
          <button type="submit" form="expense-form" disabled={isSaving || conflict?.state === 'reloading' || !isOnline}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 transition-colors disabled:opacity-60 shadow-sm">
            {isSaving ? (
              <><Loader2 size={15} className="animate-spin" /> Đang lưu...</>
            ) : !isOnline ? (
              'Ngoại tuyến'
            ) : isEditMode ? (
              'Cập nhật chi phí'
            ) : (
              'Lưu chi phí'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Style helpers ────────────────────────────────────────────────────────────

function fieldCls(error) {
  const base =
    'w-full px-3.5 py-2.5 bg-slate-50 border rounded-xl text-sm focus:outline-none focus:ring-1 transition-colors disabled:opacity-60 disabled:cursor-not-allowed';
  return error
    ? `${base} border-red-400 focus:border-red-500 focus:ring-red-300`
    : `${base} border-slate-200 focus:border-emerald-500 focus:ring-emerald-300`;
}

function fieldSmCls(error) {
  const base =
    'w-full px-3 py-2 bg-white border rounded-xl text-sm focus:outline-none focus:ring-1 transition-colors disabled:opacity-60 disabled:cursor-not-allowed';
  return error
    ? `${base} border-red-400 focus:border-red-500 focus:ring-red-300`
    : `${base} border-slate-300 focus:border-emerald-500 focus:ring-emerald-300`;
}

function FieldError({ msg }) {
  return <p className="text-xs text-red-500 mt-1 font-medium">{msg}</p>;
}
