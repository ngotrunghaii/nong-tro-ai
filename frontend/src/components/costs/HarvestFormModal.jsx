import DraftSubmissionStatus from '../ui/DraftSubmissionStatus';
import { useLedgerRequestScope } from '../../hooks/useLedgerRequestScope';
import { useAreaSeasons } from '../../hooks/useAreaSeasons';
import { seasonOptions } from '../../utils/seasonOptions';
import SearchSelect from '../ui/SearchSelect';
import DateInput from '../ui/DateInput';
import { todayDateOnly } from '../../utils/dateInput';
import { useState, useEffect, useLayoutEffect, useRef, useCallback } from 'react';
import useDialogFocus from '../../hooks/useDialogFocus';
import { X, Wheat, AlertCircle, Loader2, WifiOff, Save, RefreshCw } from 'lucide-react';
import apiClient from '../../services/apiClient';
import useScrollToMessage from '../../hooks/useScrollToMessage';
import { useNetworkStatus } from '../../hooks/useNetworkStatus';
import RecordConflictNotice from '../ui/RecordConflictNotice';
import { isRecordConflict, isUnconfirmedSave, reconcileSave, reloadErrorMessage, UNCONFIRMED_CREATE_MESSAGE } from '../../utils/recordConflict';
import { useDraft } from '../../hooks/useDraft';
import MoneyInput from '../ui/MoneyInput';
import { parseMoneyInput } from '../../utils/moneyInputValidation';
import { parseHarvestQuantity } from '../../utils/harvestQuantityValidation';
import { getHarvestUnitLabel, HARVEST_UNIT_KG_FACTORS } from '../../utils/harvestUnits';

// ─── Constants ────────────────────────────────────────────────────────────────

const UNIT_OPTIONS = [
  { value: 'kg',      label: 'kg' },
  { value: 'ton',     label: 'Tấn' },
  { value: 'quintal', label: 'Tạ' },
  { value: 'bag',     label: 'Bao' },
  { value: 'piece',   label: 'Cái / Trái' },
  { value: 'other',   label: 'Khác' },
];

const QUALITY_OPTIONS = [
  { value: 'excellent', label: 'Xuất sắc' },
  { value: 'good',      label: 'Tốt' },
  { value: 'average',   label: 'Trung bình' },
  { value: 'poor',      label: 'Kém' },
  { value: 'unknown',   label: 'Chưa đánh giá' },
];

const PAYMENT_STATUS_OPTIONS = [
  { value: 'paid',    label: 'Đã thanh toán' },
  { value: 'pending', label: 'Chưa thanh toán' },
];

const todayStr = () => todayDateOnly();

const INITIAL_FORM = {
  cultivationAreaId: '',
  seasonId: '',
  title: '',
  harvestDate: todayStr(),
  quantity: '',
  unit: 'kg',
  unitPrice: '',
  buyer: '',
  quality: 'good',
  paymentStatus: 'paid',
  note: '',
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

const fmtVND = (n) => {
  const num = Number(n);
  if (!num || isNaN(num)) return '—';
  return num.toLocaleString('vi-VN') + ' đ';
};

const harvestToForm = (harvest, defaultAreaId) => ({
  cultivationAreaId: String(harvest.cultivationArea || defaultAreaId || ''),
  seasonId: harvest.season?._id || harvest.season?.id || (typeof harvest.season === 'string' ? harvest.season : ''),
  title: harvest.title || '',
  harvestDate: harvest.harvestDate ? harvest.harvestDate.substring(0, 10) : todayStr(),
  quantity: harvest.quantity ?? '',
  unit: harvest.unit || 'kg',
  unitPrice: harvest.unitPrice !== undefined ? harvest.unitPrice : '',
  buyer: harvest.buyer || '',
  quality: harvest.quality || 'good',
  paymentStatus: harvest.paymentStatus || 'paid',
  note: harvest.note || '',
  version: harvest.version ?? 0,
});

// ─── Component ────────────────────────────────────────────────────────────────

/**
 * Modal form ghi thu hoạch mới.
 *
 * Props:
 *  - isOpen: boolean
 *  - onClose: () => void
 *  - areas: [{ id, name }]    — danh sách khu canh tác thật
 *  - defaultAreaId: string    — khu đang chọn trên trang chính
 *  - onSuccess: () => void    — callback reload data sau khi lưu thành công
 */
export default function HarvestFormModal({ isOpen, onClose, areas, defaultAreaId, onSuccess, editingHarvest }) {
  const dialogRef = useDialogFocus(isOpen);
  const [form, setForm] = useState({ ...INITIAL_FORM, cultivationAreaId: defaultAreaId || '' });
  const [errors, setErrors] = useState({});
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState(null);
  const errorRef = useScrollToMessage(saveError);
  const [submissionRecovery, setSubmissionRecovery] = useState(null);
  const [conflict, setConflict] = useState(null);
  const [successMsg, setSuccessMsg] = useState('');
  const isOnline = useNetworkStatus();
  const scope = useLedgerRequestScope([isOpen, defaultAreaId, editingHarvest?.id || editingHarvest?._id || 'new', form.cultivationAreaId].join('|'));
  const [submitScope, setSubmitScope] = useState(scope.key);
  if (submitScope !== scope.key) {
    setSubmitScope(scope.key);
    setConflict(null);
    setSubmissionRecovery(null);
    setIsSaving(false);
    setSaveError(null);
    setSuccessMsg('');
  }


  // Every season of the current area, plus the one already saved with the record
  const { status: seasonStatus, seasons, reload: reloadSeasons } = useAreaSeasons(form.cultivationAreaId, isOpen);
  const seasonChoices = seasonOptions(seasons, form.seasonId, editingHarvest?.season, seasonStatus === 'ready');

  // Draft integration
  const { draftStatus, hasUnsyncedDraft, draftData, canAutosave, retryLoadDraft, markDraftDirty, getSubmissionKey, saveDraft, saveDraftDebounced, flushDraft, deleteDraft, isDraftReady } = useDraft('HARVEST', 'HARVEST_FORM');
  const [showDraftPrompt, setShowDraftPrompt] = useState(false);
  const [draftPromptDismissed, setDraftPromptDismissed] = useState(false);
  const isEditMode = Boolean(editingHarvest);
  const hasUserEditedRef = useRef(false);

  // Sync draft check
  useEffect(() => {
    if (!isEditMode && hasUnsyncedDraft && draftData && !draftPromptDismissed) {
      setShowDraftPrompt(true);
    } else {
      setShowDraftPrompt(false);
    }
  }, [isOpen, isEditMode, hasUnsyncedDraft, draftData, draftPromptDismissed]);

  // Auto-save draft on form change
  useLayoutEffect(() => {
    if (canAutosave && (!hasUnsyncedDraft || draftPromptDismissed) && !isEditMode && !showDraftPrompt && !isSaving && isOpen) {
      const isModified = Object.keys(form).some(k => form[k] && form[k] !== (k === 'cultivationAreaId' ? defaultAreaId || '' : INITIAL_FORM[k]));
      if (isModified) {
        saveDraftDebounced(form, [], form.cultivationAreaId);
      }
    }
  }, [canAutosave, hasUnsyncedDraft, draftPromptDismissed, defaultAreaId, form, isEditMode, showDraftPrompt, isSaving, isOpen, saveDraftDebounced]);

  // Đồng bộ khu mặc định khi modal mở lại hoặc khi có editingHarvest
  useEffect(() => {
    if (!isOpen) { hasUserEditedRef.current = false; return; }
    {
      if (editingHarvest) {
        setForm(harvestToForm(editingHarvest, defaultAreaId));
      } else if (!hasUserEditedRef.current) {
        setForm({ ...INITIAL_FORM, cultivationAreaId: defaultAreaId || '' });
      }
      setErrors({});
      setSaveError(null);
      setConflict(null);
      setSuccessMsg('');

    }
  }, [isOpen, defaultAreaId, editingHarvest]);

  // Đóng modal bằng phím Escape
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
    const handleKey = e => { if (e.key === 'Escape') handleClose(); };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, handleClose]);

  if (!isOpen) return null;

  // ── Helpers ──────────────────────────────────────────────────────────────

  const set = (field) => (e) => {
    hasUserEditedRef.current = true;
    if (!isEditMode) markDraftDirty();
    setForm((prev) => ({ ...prev, [field]: e.target.value, ...(field === 'cultivationAreaId' ? { seasonId: '' } : {}) }));
  };

  const parsedQuantity = parseHarvestQuantity(form.quantity);
  const quantityError = (String(form.quantity ?? '') !== '' && parsedQuantity.error) || errors.quantity;

  // Doanh thu tạm tính hiển thị cho người dùng xem (không gửi lên backend).
  // Đơn giá là giá cho 1 đơn vị đã chọn, khớp với cách backend tính quantity × unitPrice.
  const parsedUnitPrice = parseMoneyInput(form.unitPrice, { allowEmpty: true, allowZero: true, label: 'Đơn giá' });
  const formFactor = HARVEST_UNIT_KG_FACTORS[form.unit || 'kg'];
  const dbUnitPrice = parsedUnitPrice.error ? 0 : parsedUnitPrice.value;

  const previewRevenue = (!parsedUnitPrice.error && !parsedQuantity.error)
    ? parsedQuantity.value * dbUnitPrice
    : null;
  const unitLabel = getHarvestUnitLabel(form.unit);
  const displayLabel = 'đ/' + unitLabel;

  // ── Draft Actions ──────────────────────────────────────────────────────────
  const handleRestoreDraft = () => {
    hasUserEditedRef.current = true;
    if (!isEditMode) markDraftDirty();
    if (draftData && draftData.formData) {
      const restored = draftData.formData;
      setForm(previous => ({ ...previous, ...restored }));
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

  // ── Validate ─────────────────────────────────────────────────────────────

  const validate = () => {
    const errs = {};
    if (!form.cultivationAreaId) errs.cultivationAreaId = 'Vui lòng chọn khu canh tác.';
    if (!form.title.trim() || form.title.trim().length < 2)
      errs.title = 'Tiêu đề phải có ít nhất 2 ký tự.';
    if (!form.harvestDate) errs.harvestDate = 'Vui lòng chọn ngày thu hoạch.';
    if (parsedQuantity.error) errs.quantity = parsedQuantity.error;
    const price = parseMoneyInput(form.unitPrice, { allowEmpty: true, allowZero: true, label: 'Đơn giá' });
    if (price.error) errs.unitPrice = price.error;
    return errs;
  };

  // ── Submit ───────────────────────────────────────────────────────────────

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

    const errs = validate();
    if (Object.keys(errs).length > 0) { setErrors(errs); scope.release(attempt); return; }

    setErrors({});

    // An offline submit can only request a local save. The draft indicator reports its outcome.
    if (!isOnline && !isEditMode) {
      await saveDraft(form, [], form.cultivationAreaId);
      scope.release(attempt);
      return;
    }

    if (!isOnline && isEditMode) {
      setSaveError('Không thể cập nhật thu hoạch khi ngoại tuyến.');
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
        harvestDate: form.harvestDate,
        quantity: parsedQuantity.value,
        unit: form.unit,
        unitPrice: parseMoneyInput(form.unitPrice, { allowEmpty: true, allowZero: true, label: 'Đơn giá' }).value,
        buyer: form.buyer.trim() || undefined,
        quality: form.quality,
        paymentStatus: form.paymentStatus,
        note: form.note.trim() || undefined,
        seasonId: form.seasonId || null,
      };

      if (editingHarvest) {
        const harvestId = editingHarvest.id || editingHarvest._id;
        const response = await apiClient.put(
          `/cultivation-areas/${form.cultivationAreaId}/harvests/${harvestId}`,
          { ...body, version: form.version }
        );
        if (!isCurrent()) return;
        saved = response.data?.data;
        setSuccessMsg('Cập nhật thu hoạch thành công.');
      } else {
        await apiClient.post(
          `/cultivation-areas/${form.cultivationAreaId}/harvests`,
          body,
          { headers: { 'Idempotency-Key': submissionKey } }
        );
        if (!isCurrent()) return;
        setSuccessMsg('Đã ghi thu hoạch mới.');
        await deleteDraft(submittedDraft); // Xóa bản nháp sau khi gửi thành công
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
      console.error('Lỗi khi lưu thu hoạch:', err);
      setSaveError(
        unconfirmed ? UNCONFIRMED_CREATE_MESSAGE : err.response?.data?.message || 'Lưu thu hoạch thất bại. Vui lòng thử lại.'
      );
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
      const id = editingHarvest.id || editingHarvest._id;
      const response = await apiClient.get(`/cultivation-areas/${editingHarvest.cultivationArea || defaultAreaId}/harvests/${id}`);
      if (!scope.current(ticket)) return;
      const latest = response.data?.data;
      if (!latest || String(latest.id) !== String(id)) throw new Error('Invalid harvests response');
      const latestForm = harvestToForm(latest, defaultAreaId);
      if (unconfirmed) {
        const result = reconcileSave({ ...form, quantity: parsedQuantity.value, unitPrice: dbUnitPrice }, latestForm);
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

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div
      ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label={isEditMode ? 'Sửa thu hoạch' : 'Ghi thu hoạch mới'}
      className="farmer-modal fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4"
      style={{ backgroundColor: 'rgba(15, 23, 42, 0.45)' }}
      onClick={(e) => { if (e.target === e.currentTarget) handleClose(); }}
    >
      <div className="farmer-modal-panel w-full max-w-xl bg-white rounded-2xl sm:rounded-3xl shadow-2xl flex flex-col max-h-[90dvh] overflow-hidden min-h-0">

        {/* ── Header ─────────────────────────────────────────────────────── */}
        <div className="flex items-start justify-between px-7 pt-6 pb-4 border-b border-slate-100 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center shrink-0">
              <Wheat size={20} className="text-amber-600" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-slate-900 leading-tight">
                {editingHarvest ? 'Sửa thu hoạch' : 'Ghi thu hoạch mới'}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">Ghi nhận sản lượng, đơn giá và doanh thu</p>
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

        {/* ── Body (scrollable) ───────────────────────────────────────────── */}
        <form id="harvest-form" onSubmit={handleSubmit} className="min-h-0 overflow-y-auto overscroll-contain px-4 sm:px-7 py-4 sm:py-5 space-y-4">

          {/* Success banner */}
          {successMsg && (
            <div className="flex items-center gap-2 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-xl px-4 py-3 text-sm font-semibold">
              <span>✓</span> {successMsg}
            </div>
          )}

          {/* Error banner */}
          {submissionRecovery && <DraftSubmissionStatus key={scope.key + submissionRecovery.submissionKey} {...submissionRecovery} flow='harvests' />}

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
            {/* ── Khu canh tác ─────────────────────────────────────────────── */}
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1.5">
                Khu canh tác <span className="text-red-500">*</span>
              </label>
            <select
              value={form.cultivationAreaId}
              onChange={set('cultivationAreaId')}
              className={fieldCls(errors.cultivationAreaId)}
              disabled={isSaving}
            >
              <option value="">-- Chọn khu canh tác --</option>
              {areas.map((a) => (
                <option key={a.id || a._id} value={String(a.id || a._id)}>{a.name}</option>
              ))}
            </select>
            {errors.cultivationAreaId && <FieldError msg={errors.cultivationAreaId} />}
          </div>

          {/* ── Mùa vụ canh tác ─────────────────────────────────────────── */}
          {form.cultivationAreaId && (seasonStatus !== 'ready' || seasonChoices.length > 0) && (
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1.5">
                Mùa vụ canh tác <span className="text-xs font-normal text-slate-500">(Tùy chọn)</span>
              </label>
              <SearchSelect
                key={form.cultivationAreaId}
                value={form.seasonId || ''}
                onChange={set('seasonId')}
                options={seasonChoices}
                emptyLabel="-- Thu hoạch chung / Không theo mùa vụ --"
                noun="mùa vụ"
                status={seasonStatus}
                onRetry={reloadSeasons}
                className={fieldCls()}
                disabled={isSaving}
              />
            </div>
          )}

          {/* ── Tiêu đề ──────────────────────────────────────────────────── */}
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1.5">
              Tiêu đề thu hoạch <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              placeholder="Ví dụ: Thu hoạch đợt 2"
              value={form.title}
              onChange={set('title')}
              disabled={isSaving}
              className={fieldCls(errors.title)}
            />
            {errors.title && <FieldError msg={errors.title} />}
          </div>

          {/* ── Ngày thu hoạch ───────────────────────────────────────────── */}
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1.5">
              Ngày thu hoạch <span className="text-red-500">*</span>
            </label>
            <DateInput
              required
              value={form.harvestDate}
              onChange={set('harvestDate')}
              disabled={isSaving}
              className={fieldCls(errors.harvestDate)}
            />
            {errors.harvestDate && <FieldError msg={errors.harvestDate} />}
          </div>

          {/* ── Sản lượng + Đơn vị ──────────────────────────────────────── */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="field-quantity" className="block text-sm font-bold text-slate-700 mb-1.5">
                Sản lượng <span className="text-red-500">*</span>
              </label>
              <input
                id="field-quantity"
                type="text"
                inputMode="decimal"
                autoComplete="off"
                placeholder="500"
                value={form.quantity}
                onChange={(e) => {
                  set('quantity')(e);
                  setErrors(prev => ({ ...prev, quantity: undefined }));
                }}
                disabled={isSaving}
                className={fieldCls(quantityError)}
                aria-invalid={Boolean(quantityError)}
                aria-describedby={quantityError ? 'field-quantity-hint field-quantity-error' : 'field-quantity-hint'}
              />
              <p id="field-quantity-hint" className="text-xs text-slate-500 mt-1">Ví dụ: 2,5 hoặc 2.5. Không dùng dấu phân cách hàng nghìn.</p>
              {formFactor && formFactor !== 1 && !parsedQuantity.error && parsedQuantity.value > 0 && (
                <p className="text-xs text-emerald-600 mt-1 font-medium">
                  Quy đổi: {form.quantity} {unitLabel} = {(parsedQuantity.value * formFactor).toLocaleString('vi-VN')} kg
                </p>
              )}
              {quantityError && <p id="field-quantity-error" role="alert" className="text-xs text-red-500 mt-1 font-medium">{quantityError}</p>}
            </div>
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1.5">Đơn vị</label>
              <select
                value={form.unit}
                onChange={set('unit')}
                className={fieldCls()}
                disabled={isSaving}
              >
                {UNIT_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>
          </div>

          {/* ── Đơn giá + Doanh thu tạm tính ─────────────────────────────── */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="field-unitPrice" className="block text-sm font-bold text-slate-700 mb-1.5">
                Đơn giá ({displayLabel})
              </label>
              <MoneyInput
                id="field-unitPrice"
                value={form.unitPrice}
                onValueChange={(val) => {
                  if (!isEditMode) markDraftDirty();
                  setForm(prev => ({ ...prev, unitPrice: val }));
                  setErrors(prev => ({ ...prev, unitPrice: undefined }));
                }}
                onUserType={() => { hasUserEditedRef.current = true; }}
                placeholder="Ví dụ: 320000"
                disabled={isSaving}
                className={fieldCls(errors.unitPrice)}
                error={errors.unitPrice}
                allowEmpty
                allowZero
                label="Đơn giá"
              />
              <p className="text-xs text-slate-500 mt-1">
                {`Giá bán cho 1 ${unitLabel}.`}
              </p>
            </div>
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1.5">Doanh thu tạm tính</label>
              <div className={`${fieldCls()} bg-slate-100 cursor-default flex flex-col justify-center min-h-[42px]`}>
                {previewRevenue !== null ? (
                  <>
                    <div className="font-bold text-emerald-700 text-base">{fmtVND(previewRevenue)}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      {form.quantity} {unitLabel} × {dbUnitPrice.toLocaleString('vi-VN')} đ/{unitLabel}
                    </div>
                  </>
                ) : (
                  <span className="text-slate-400 font-medium">—</span>
                )}
              </div>
              
              {/* Warning for unusually high numbers */}
              {((parsedUnitPrice.value > 1000000 && form.unit !== 'ton') || previewRevenue > 1000000000) && (
                <div className="mt-2 flex items-start gap-1.5 text-xs text-amber-600 bg-amber-50 p-2 rounded-lg border border-amber-200">
                  <AlertCircle size={14} className="mt-0.5 shrink-0" />
                  <span>Số tiền này có vẻ rất cao. Bạn kiểm tra có nhập dư số 0 không?</span>
                </div>
              )}
            </div>
          </div>

          {/* ── Người mua ────────────────────────────────────────────────── */}
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1.5">Người mua / Thương lái</label>
            <input
              type="text"
              placeholder="Ví dụ: Thương lái Tây Ninh"
              value={form.buyer}
              onChange={set('buyer')}
              disabled={isSaving}
              className={fieldCls()}
            />
          </div>

          {/* ── Chất lượng + Trạng thái thanh toán ───────────────────────── */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1.5">Chất lượng</label>
              <select
                value={form.quality}
                onChange={set('quality')}
                className={fieldCls()}
                disabled={isSaving}
              >
                {QUALITY_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1.5">Trạng thái thanh toán</label>
              <select
                value={form.paymentStatus}
                onChange={set('paymentStatus')}
                className={fieldCls()}
                disabled={isSaving}
              >
                {PAYMENT_STATUS_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>
          </div>

          {/* ── Ghi chú ──────────────────────────────────────────────────── */}
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1.5">Ghi chú</label>
            <textarea
              rows={3}
              placeholder="Ghi chú thêm nếu có"
              value={form.note}
              onChange={set('note')}
              disabled={isSaving}
              className={`${fieldCls()} resize-none`}
            />
          </div>
          </div>
        </form>

        {/* ── Footer ─────────────────────────────────────────────────────── */}
        <div className="flex items-center justify-end gap-3 px-7 py-4 border-t border-slate-100 shrink-0">
          <button
            type="button"
            onClick={handleClose}
            disabled={isSaving}
            className="px-5 py-2.5 rounded-xl text-sm font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 transition-colors disabled:opacity-50"
          >
            Hủy
          </button>
          <button
            type="submit"
            form="harvest-form"
            disabled={isSaving || conflict?.state === 'reloading' || !isOnline}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 transition-colors disabled:opacity-60 shadow-sm"
          >
            {isSaving ? (
              <><Loader2 size={15} className="animate-spin" /> Đang lưu...</>
            ) : !isOnline ? (
              'Ngoại tuyến'
            ) : (
              editingHarvest ? 'Cập nhật thu hoạch' : 'Lưu thu hoạch'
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

function FieldError({ msg }) {
  return <p className="text-xs text-red-500 mt-1 font-medium">{msg}</p>;
}
