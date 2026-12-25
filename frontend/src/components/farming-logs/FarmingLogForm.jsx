import DraftSubmissionStatus from '../ui/DraftSubmissionStatus';
import { useLedgerRequestScope } from '../../hooks/useLedgerRequestScope';
import { useAreaSeasons } from '../../hooks/useAreaSeasons';
import { seasonOptions } from '../../utils/seasonOptions';
import SearchSelect from '../ui/SearchSelect';
import DateInput from '../ui/DateInput';
import { todayDateOnly, toDateOnly } from '../../utils/dateInput';
import {useState, useRef, useEffect, useLayoutEffect } from 'react';
import { Upload, ChevronDown, Loader2, X, ImageIcon, WifiOff, Save, RefreshCw } from 'lucide-react';
import apiClient from '../../services/apiClient';
import useScrollToMessage from '../../hooks/useScrollToMessage';
import { useNetworkStatus } from '../../hooks/useNetworkStatus';
import RecordConflictNotice from '../ui/RecordConflictNotice';
import { isRecordConflict, isUnconfirmedSave, reconcileSave, reloadErrorMessage, UNCONFIRMED_CREATE_MESSAGE } from '../../utils/recordConflict';
import { imageRequestConfig } from '../../utils/imageRequest';
import { useDraft } from '../../hooks/useDraft';
import { ACTIVITY_LABELS } from '../../utils/labels';
import { createDiagnosisPreview } from '../../utils/diagnosisImage';

// ─── Activity type: label → API enum ────────────────────────────────────────
const ENUM_TO_LABEL = ACTIVITY_LABELS;
const ACTIVITY_TYPE_ENUM = Object.fromEntries(Object.entries(ACTIVITY_LABELS).map(([value, label]) => [label, value]));

const ACTIVITY_TYPES = Object.keys(ACTIVITY_TYPE_ENUM);

const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const MAX_IMAGE_COUNT = 5;

// ─── Color maps ──────────────────────────────────────────────────────────────
const ACTIVITY_COLORS = {
  'Bón phân':          'border-green-200 text-green-700 bg-white hover:bg-green-50 hover:border-green-300',
  'Tưới nước':         'border-blue-200 text-blue-700 bg-white hover:bg-blue-50 hover:border-blue-300',
  'Phun thuốc':        'border-orange-200 text-orange-700 bg-white hover:bg-orange-50 hover:border-orange-300',
  'Kiểm tra sâu bệnh': 'border-red-200 text-red-600 bg-white hover:bg-red-50 hover:border-red-300',
  'Làm cỏ':            'border-purple-200 text-purple-700 bg-white hover:bg-purple-50 hover:border-purple-300',
  'Thu hoạch':         'border-emerald-200 text-emerald-700 bg-white hover:bg-emerald-50 hover:border-emerald-300',
  'Ghi chú':           'border-slate-200 text-slate-500 bg-white hover:bg-slate-50 hover:border-slate-300',
  'Khác':              'border-slate-200 text-slate-500 bg-white hover:bg-slate-50 hover:border-slate-300',
};

const ACTIVITY_COLORS_ACTIVE = {
  'Bón phân':          'border-green-500 text-green-800 bg-green-100 shadow-sm ring-1 ring-green-300',
  'Tưới nước':         'border-blue-500 text-blue-800 bg-blue-100 shadow-sm ring-1 ring-blue-300',
  'Phun thuốc':        'border-orange-500 text-orange-800 bg-orange-100 shadow-sm ring-1 ring-orange-300',
  'Kiểm tra sâu bệnh': 'border-red-500 text-red-700 bg-red-100 shadow-sm ring-1 ring-red-300',
  'Làm cỏ':            'border-purple-500 text-purple-800 bg-purple-100 shadow-sm ring-1 ring-purple-300',
  'Thu hoạch':         'border-emerald-500 text-emerald-800 bg-emerald-100 shadow-sm ring-1 ring-emerald-300',
  'Ghi chú':           'border-slate-400 text-slate-700 bg-slate-100 shadow-sm ring-1 ring-slate-300',
  'Khác':              'border-slate-400 text-slate-700 bg-slate-100 shadow-sm ring-1 ring-slate-300',
};

// ─── Shared field wrapper ────────────────────────────────────────────────────
function Field({ label, required, error, children }) {
  return (
    <div className="space-y-1.5">
      <label className="block text-xs font-bold text-slate-700">
        {label}
        {required && <span className="text-red-500 ml-0.5">*</span>}
      </label>
      {children}
      {error && <p className="text-xs text-red-500">{error}</p>}
    </div>
  );
}

const inputClass = (hasError) =>
  `w-full px-3 py-2.5 bg-white border rounded-xl text-sm focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition placeholder-slate-400 ${
    hasError ? 'border-red-400 bg-red-50/30' : 'border-slate-200'
  }`;

const buildDefault = (areas, defaultAreaId) => ({
  areaId:       defaultAreaId || (areas.length > 0 ? (areas[0].id || areas[0]._id) : ''),
  seasonId:     '',
  activityType: '',
  date:         todayDateOnly(),
  content:      '',
  performer:    '',
  note:         '',
});

const logToForm = (log, defaultAreaId) => ({
  areaId:       log.cultivationArea || defaultAreaId,
  seasonId:     log.season?._id || log.season?.id || (typeof log.season === 'string' ? log.season : ''),
  activityType: ENUM_TO_LABEL[log.activityType] || '',
  date:         log.activityDate ? toDateOnly(log.activityDate) : '',
  content:      log.content || '',
  performer:    log.performer || '',
  note:         log.note || '',
  version:      log.version ?? 0,
});

// ─── Component ───────────────────────────────────────────────────────────────
export default function FarmingLogForm({ areas = [], defaultAreaId = '', editingLog = null, onCancel, onSave }) {
  const [form, setForm]           = useState(() => buildDefault(areas, defaultAreaId));
  const hasUserEditedRef = useRef(false);
  const seededLogRef = useRef(null);
  const [errors, setErrors]       = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError]   = useState('');
  const errorRef = useScrollToMessage(submitError);
  const [submissionRecovery, setSubmissionRecovery] = useState(null);
  const [conflict, setConflict] = useState(null);
  const isOnline = useNetworkStatus();
  const scope = useLedgerRequestScope([defaultAreaId, editingLog?.id || editingLog?._id || 'new', form.areaId].join('|'));
  const [submitScope, setSubmitScope] = useState(scope.key);
  if (submitScope !== scope.key) {
    setSubmitScope(scope.key);
    setConflict(null);
    setSubmissionRecovery(null);
    setIsSubmitting(false);
    setSubmitError('');

  }


  const isEditing = !!editingLog;

  // Every season of the current area, plus the one already saved with the log
  const { status: seasonStatus, seasons, reload: reloadSeasons } = useAreaSeasons(form.areaId);
  const seasonChoices = seasonOptions(seasons, form.seasonId, editingLog?.season, seasonStatus === 'ready');

  // ── Image state ───────────────────────────────────────────────────────────
  // Each item: { file: File, previewUrl: string }
  const [imageFiles, setImageFiles] = useState([]);
  const previewFilesRef = useRef(imageFiles);
  useLayoutEffect(() => { previewFilesRef.current = imageFiles; }, [imageFiles]);
  useEffect(() => () => { previewFilesRef.current.forEach(({ previewUrl }) => URL.revokeObjectURL(previewUrl)); }, []);
  const [imageError, setImageError] = useState('');
  const [dragOver, setDragOver]     = useState(false);
  const fileInputRef = useRef(null);
  const [isCheckingImages, setIsCheckingImages] = useState(false);
  const imageCheckRef = useRef(null);
  const cancelImageCheck = () => {
    imageCheckRef.current?.abort();
    imageCheckRef.current = null;
    setIsCheckingImages(false);
  };
  useEffect(() => () => imageCheckRef.current?.abort(), []);

  // ── Draft integration ─────────────────────────────────────────────────────
  const { draftStatus, hasUnsyncedDraft, draftData, canAutosave, retryLoadDraft, markDraftDirty, getSubmissionKey, saveDraft, saveDraftDebounced, flushDraft, deleteDraft, isDraftReady } = useDraft('FARMING_LOG', 'FARMING_LOG_FORM');
  const [showDraftPrompt, setShowDraftPrompt] = useState(false);
  const [draftPromptDismissed, setDraftPromptDismissed] = useState(false);

  // Sync draft check
  useEffect(() => {
    if (!isEditing && hasUnsyncedDraft && draftData && !draftPromptDismissed) {
      setShowDraftPrompt(true);
    } else {
      setShowDraftPrompt(false);
    }
  }, [isEditing, hasUnsyncedDraft, draftData, draftPromptDismissed]);

  // Auto-save draft on form change or image change
  useLayoutEffect(() => {
    if (canAutosave && (!hasUnsyncedDraft || draftPromptDismissed) && !isEditing && !showDraftPrompt && !isSubmitting) {
      const isModified = Object.keys(form).some(k => form[k] && form[k] !== buildDefault(areas, defaultAreaId)[k]);
      const hasImages = imageFiles.length > 0;
      if (isModified || hasImages) {
        const filesToSave = imageFiles.map(img => img.file);
        saveDraftDebounced(form, filesToSave, form.areaId);
      }
    }
  }, [canAutosave, hasUnsyncedDraft, draftPromptDismissed, form, imageFiles, isEditing, showDraftPrompt, isSubmitting, areas, defaultAreaId, saveDraftDebounced]);

  useEffect(() => {
    {
      // A new `areas` array must not bring back the old copy over edited or reloaded content.
      if (editingLog && seededLogRef.current === editingLog) return;
      seededLogRef.current = editingLog;
      if (editingLog) {
        setForm(logToForm(editingLog, defaultAreaId));
        // Clear any previous images when switching to edit mode
        imageCheckRef.current?.abort();
        imageCheckRef.current = null;
        setIsCheckingImages(false);
        setImageFiles([]);
      } else if (!hasUserEditedRef.current) {
        setForm(buildDefault(areas, defaultAreaId));
      }
      setErrors({});
      setSubmitError('');
      setConflict(null);
    }
  }, [editingLog, areas, defaultAreaId]);

  const handleChange = (field, value) => {
    hasUserEditedRef.current = true;
    if (!isEditing) markDraftDirty();
    setForm((prev) => ({ ...prev, [field]: value, ...(field === 'areaId' ? { seasonId: '' } : {}) }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: '' }));
    if (submitError)   setSubmitError('');
  };

  // ── Image handlers ────────────────────────────────────────────────────────
  const addFiles = async (fileList) => {
    if (imageCheckRef.current) return;
    setImageError('');
    const incoming = Array.from(fileList);
    const current  = imageFiles.length;

    const valid = [];
    for (const file of incoming) {
      if (!ALLOWED_TYPES.includes(file.type)) {
        setImageError('Chỉ hỗ trợ ảnh JPG, PNG hoặc WEBP.');
        return;
      }
      if (file.size > MAX_FILE_SIZE) {
        setImageError(`Ảnh "${file.name}" vượt quá 5MB.`);
        return;
      }
      if (file.size === 0) {
        setImageError(`Ảnh "${file.name}" rỗng (0 byte). Vui lòng chọn ảnh khác.`);
        return;
      }
      valid.push(file);
    }

    if (current + valid.length > MAX_IMAGE_COUNT) {
      setImageError(`Chỉ được chọn tối đa ${MAX_IMAGE_COUNT} ảnh.`);
      return;
    }

    if (!valid.length) return;

    // Decode before accepting, so a renamed or damaged file never reaches the form or its draft.
    const check = imageCheckRef.current = new AbortController();
    const newItems = [];
    let failed = null;
    setIsCheckingImages(true);
    try {
      for (const file of valid) {
        failed = file;
        newItems.push({ file, previewUrl: await createDiagnosisPreview(file, check.signal) });
      }
      failed = null;
    } catch {
      newItems.forEach(({ previewUrl }) => URL.revokeObjectURL(previewUrl));
    }
    if (check.signal.aborted) {
      if (!failed) newItems.forEach(({ previewUrl }) => URL.revokeObjectURL(previewUrl));
      return;
    }
    imageCheckRef.current = null;
    setIsCheckingImages(false);
    if (failed) {
      setImageError(`Ảnh "${failed.name}" bị hỏng hoặc không đúng định dạng nên các ảnh vừa chọn chưa được thêm. Vui lòng chọn ảnh khác.`);
      return;
    }
    if (!isEditing) markDraftDirty();
    setImageFiles((prev) => [...prev, ...newItems]);
  };

  const removeImage = (index) => {
    if (!isEditing) markDraftDirty();
    setImageFiles((prev) => {
      URL.revokeObjectURL(prev[index].previewUrl);
      return prev.filter((_, i) => i !== index);
    });
    setImageError('');
  };

  // ── Draft Actions ──────────────────────────────────────────────────────────
  const handleRestoreDraft = () => {
    cancelImageCheck();
    hasUserEditedRef.current = true;
    if (!isEditing) markDraftDirty();
    if (draftData) {
      if (draftData.formData) setForm(previous => ({ ...previous, ...draftData.formData }));
      if (draftData.images && Array.isArray(draftData.images)) {
        const restoredImages = draftData.images.map(file => ({
          file,
          previewUrl: URL.createObjectURL(file)
        }));
        setImageFiles(restoredImages);
      }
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

  // ── Validate ──────────────────────────────────────────────────────────────
  const validate = () => {
    const errs = {};
    if (!form.areaId)                              errs.areaId       = 'Vui lòng chọn khu canh tác.';
    if (!form.activityType)                        errs.activityType = 'Vui lòng chọn loại hoạt động.';
    if (!form.date)                                errs.date         = 'Vui lòng chọn ngày thực hiện.';
    if (!form.content.trim() || form.content.trim().length < 2)
                                                   errs.content      = 'Nội dung phải có ít nhất 2 ký tự.';
    return errs;
  };

  // ── Submit ────────────────────────────────────────────────────────────────
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (imageCheckRef.current) return;
    const attempt = scope.claim('submit');
    if (!attempt) return;
    const isCurrent = () => scope.current(attempt);
    let sentSubmission = null;
    setSubmissionRecovery(null);

    const errs = validate();
    if (Object.keys(errs).length > 0) { setErrors(errs); scope.release(attempt); return; }

    setSubmitError('');
    setConflict(null);

    // An offline submit can only request a local save. The draft indicator reports its outcome.
    if (!isOnline && !isEditing) {
      await saveDraft(form, imageFiles.map(item => item.file), form.areaId);
      scope.release(attempt);
      return;
    }

    if (!isOnline && isEditing) {
      setSubmitError('Không thể cập nhật nhật ký khi ngoại tuyến.');
      scope.release(attempt); return;
    }

    setIsSubmitting(true);

    try {
      const submittedDraft = !isEditing ? await saveDraft(form, imageFiles.map(item => item.file), form.areaId) : null;
      if (!isEditing && !submittedDraft) throw new Error("Chưa lưu được bản nháp. Vui lòng thử lại trước khi gửi.");
      const submissionKey = getSubmissionKey();
      if (!isCurrent()) return;
      if (!isEditing) sentSubmission = { areaId: form.areaId, submissionKey };
      let response;

      if (isEditing) {
        response = await apiClient.put(
          `/cultivation-areas/${form.areaId}/farming-logs/${editingLog._id || editingLog.id}`,
          {
            activityType: ACTIVITY_TYPE_ENUM[form.activityType],
            activityDate: form.date,
            content:      form.content.trim(),
            performer:    form.performer.trim(),
            note:         form.note.trim(),
            seasonId:     form.seasonId || null,
            version:      form.version,
          }
        );
      } else if (imageFiles.length > 0) {
        // Use FormData for multipart upload
        const fd = new FormData();
        fd.append('activityType', ACTIVITY_TYPE_ENUM[form.activityType]);
        fd.append('activityDate', form.date);
        fd.append('content',      form.content.trim());
        fd.append('performer',    form.performer.trim());
        fd.append('note',         form.note.trim());
        if (form.seasonId) fd.append('seasonId', form.seasonId);
        imageFiles.forEach(({ file }) => fd.append('images', file));

        // Do NOT set Content-Type — let browser set multipart boundary automatically
        response = await apiClient.post(
          `/cultivation-areas/${form.areaId}/farming-logs`,
          fd,
          { ...imageRequestConfig(true, imageFiles.length), headers: { 'Content-Type': undefined, 'Idempotency-Key': submissionKey } }
        );
      } else {
        // Plain JSON — no images
        response = await apiClient.post(
          `/cultivation-areas/${form.areaId}/farming-logs`,
          {
            activityType: ACTIVITY_TYPE_ENUM[form.activityType],
            activityDate: form.date,
            content:      form.content.trim(),
            performer:    form.performer.trim(),
            note:         form.note.trim(),
            seasonId:     form.seasonId || undefined,
          },
          { headers: { 'Idempotency-Key': submissionKey } }
        );
      }

      if (!isCurrent()) return;
      if (!isEditing) await deleteDraft(submittedDraft);
      if (!isCurrent()) return; // Xóa bản nháp sau khi gửi thành công

      // Clean up object URLs
      imageFiles.forEach(({ previewUrl }) => URL.revokeObjectURL(previewUrl));
      setImageFiles([]);
      setImageError('');
      setForm(buildDefault(areas, defaultAreaId));
      setErrors({});
      setSubmitError('');

      if (onSave) onSave(response.data?.data);
    } catch (err) {
      if (!isCurrent()) return;
      if (sentSubmission) setSubmissionRecovery(sentSubmission);
      const unconfirmed = isUnconfirmedSave(err);
      if (isEditing && (unconfirmed || isRecordConflict(err))) { setConflict({ state: 'conflict', unconfirmed }); return; }
      console.error('[FarmingLogForm] submit error:', err);
      const msg = unconfirmed ? UNCONFIRMED_CREATE_MESSAGE : err.response?.data?.message || `Không thể ${isEditing ? 'cập nhật' : 'tạo'} nhật ký canh tác. Vui lòng thử lại.`;
      setSubmitError(msg);
    } finally {
      if (isCurrent()) { scope.release(attempt); setIsSubmitting(false); }
    }
  };

  // Replace the edited content with the server copy, only when the user asks for it.
  const handleReloadLatest = async () => {
    const ticket = scope.claim('submit');
    if (!ticket) return;
    const unconfirmed = Boolean(conflict?.unconfirmed);
    setConflict({ state: 'reloading', unconfirmed });
    try {
      const id = editingLog.id || editingLog._id;
      const response = await apiClient.get(`/cultivation-areas/${editingLog.cultivationArea || defaultAreaId}/farming-logs/${id}`);
      if (!scope.current(ticket)) return;
      const latest = response.data?.data;
      if (!latest || String(latest.id) !== String(id)) throw new Error('Invalid farming-logs response');
      const latestForm = logToForm(latest, defaultAreaId);
      if (unconfirmed) {
        const result = reconcileSave(form, latestForm);
        if (result === 'saved') onSave?.(latest); else setConflict({ state: result });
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

  const handleCancel = async () => {
    const ticket = scope.begin('close');
    if (!await flushDraft() || !scope.current(ticket)) return;
    imageFiles.forEach(({ previewUrl }) => URL.revokeObjectURL(previewUrl));
    setImageFiles([]);
    setImageError('');
    setForm(buildDefault(areas, defaultAreaId));
    setErrors({});
    setSubmitError('');
    if (onCancel) onCancel();
  };

  // ─────────────────────────────────────────────────────────────────────────
  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
      {/* ── Header ───────────────────────────────────────────────────────────── */}
      <div className="px-6 py-4 border-b border-slate-100 bg-gradient-to-r from-emerald-50 to-white shrink-0">
        <h2 className="text-sm font-extrabold text-slate-900">{isEditing ? 'Sửa nhật ký canh tác' : 'Ghi nhật ký canh tác'}</h2>
        <p className="text-xs text-slate-500 mt-0.5">{isEditing ? 'Cập nhật lại thông tin nhật ký' : 'Ghi lại hoạt động canh tác trong ngày'}</p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
        <div className="px-4 sm:px-6 py-5 space-y-4">

          {submissionRecovery && <DraftSubmissionStatus key={scope.key + submissionRecovery.submissionKey} {...submissionRecovery} flow='farming-logs' />}

          <RecordConflictNotice conflict={conflict} onReload={handleReloadLatest} />

          {/* API submit error */}
          {submitError && (
            <div ref={errorRef} role="alert" className="bg-red-50 border border-red-200 text-red-600 text-xs font-semibold px-3 py-2.5 rounded-xl">
              {submitError}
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
              {draftStatus === 'ERROR' && <button type="button" onClick={() => saveDraft(form, imageFiles.map(item => item.file), form.areaId)}>Thử lưu lại bản nháp</button>}
              {draftStatus === 'LOAD_ERROR' && <button type="button" onClick={retryLoadDraft}>Thử đọc lại bản nháp</button>}
              {draftStatus === 'INVALID' && <button type="button" onClick={handleDiscardDraft}>Xóa bản nháp hỏng</button>}
            </div>
          )}

          {/* Draft status indicator */}
          {!isEditing && draftStatus && !showDraftPrompt && (
            <div className="flex items-center justify-end text-xs text-slate-500 gap-1.5">
              {draftStatus === 'SAVING' && <><Loader2 size={12} className="animate-spin" /> Đang lưu bản nháp...</>}
              {draftStatus === 'SAVED' && <><Save size={12} className="text-emerald-500" /> Đã lưu bản nháp</>}
            </div>
          )}

          {/* Draft Prompt Overlay */}
          {showDraftPrompt && draftData && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-5 text-center my-2">
              <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center mx-auto mb-3 shadow-sm text-emerald-600">
                <RefreshCw size={20} />
              </div>
              <h4 className="font-bold text-slate-900 mb-1">Khôi phục bản nháp</h4>
              <p className="text-sm text-slate-600 mb-4">
                Bạn có một bản nháp chưa hoàn tất. Bạn có muốn khôi phục không?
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

          <div inert={!isEditing && !isDraftReady} className={showDraftPrompt ? 'opacity-50 pointer-events-none transition-opacity' : 'transition-opacity'}>
            {/* Khu canh tác */}
            <Field label="Khu canh tác" required error={errors.areaId}>
              <div className="relative">
              <select
                id="farminglog-area"
                value={form.areaId}
                onChange={(e) => handleChange('areaId', e.target.value)}
                disabled={isSubmitting || isEditing}
                className={`${inputClass(errors.areaId)} appearance-none pr-8 disabled:opacity-60`}
              >
                <option value="">-- Chọn khu canh tác --</option>
                {areas.map((a) => {
                  const id = a.id || a._id;
                  return <option key={id} value={id}>{a.name}</option>;
                })}
              </select>
              <ChevronDown size={14} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            </div>
          </Field>

          {/* Mùa vụ canh tác */}
          {form.areaId && (seasonStatus !== 'ready' || seasonChoices.length > 0) && (
            <Field label="Mùa vụ canh tác (Tùy chọn)">
              <SearchSelect
                key={form.areaId}
                id="farminglog-season"
                value={form.seasonId || ''}
                onChange={(e) => handleChange('seasonId', e.target.value)}
                options={seasonChoices}
                emptyLabel="-- Nhật ký chung / Không theo mùa vụ --"
                noun="mùa vụ"
                status={seasonStatus}
                onRetry={reloadSeasons}
                disabled={isSubmitting}
                className={`${inputClass(false)} appearance-none pr-8 disabled:opacity-60`}
                chevron
              />
            </Field>
          )}

          {/* Loại hoạt động */}
          <Field label="Loại hoạt động" required error={errors.activityType}>
            <div className="grid grid-cols-2 gap-2">
              {ACTIVITY_TYPES.map((type) => {
                const isActive = form.activityType === type;
                return (
                  <button
                    key={type}
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => handleChange('activityType', type)}
                    className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-all text-center cursor-pointer disabled:opacity-60 ${
                      isActive ? ACTIVITY_COLORS_ACTIVE[type] : ACTIVITY_COLORS[type]
                    }`}
                  >
                    {type}
                  </button>
                );
              })}
            </div>
          </Field>

          {/* Ngày thực hiện */}
          <Field label="Ngày thực hiện" required error={errors.date}>
            <DateInput
              id="farminglog-date"
              required
              value={form.date}
              onChange={(e) => handleChange('date', e.target.value)}
              disabled={isSubmitting}
              className={`${inputClass(errors.date)} disabled:opacity-60`}
            />
          </Field>

          {/* Nội dung công việc */}
          <Field label="Nội dung công việc" required error={errors.content}>
            <textarea
              id="farminglog-content"
              rows={3}
              placeholder="Mô tả chi tiết hoạt động canh tác..."
              value={form.content}
              onChange={(e) => handleChange('content', e.target.value)}
              disabled={isSubmitting}
              className={`${inputClass(errors.content)} resize-none disabled:opacity-60`}
            />
          </Field>

          {/* Người thực hiện */}
          <Field label="Người thực hiện">
            <input
              id="farminglog-performer"
              type="text"
              placeholder="Tên người thực hiện"
              value={form.performer}
              onChange={(e) => handleChange('performer', e.target.value)}
              disabled={isSubmitting}
              className={`${inputClass(false)} disabled:opacity-60`}
            />
          </Field>

          {/* ── Hình ảnh minh chứng ─────────────────────────────────────────── */}
          {!isEditing && (
            <Field label="Hình ảnh minh chứng" error={imageError}>
              {/* Previews */}
              {imageFiles.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-2">
                  {imageFiles.map(({ previewUrl, file }, idx) => (
                    <div key={idx} className="relative group w-16 h-16 rounded-lg overflow-hidden border border-slate-200 shrink-0">
                      <img
                        src={previewUrl}
                        alt={file.name}
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => removeImage(idx)}
                        disabled={isSubmitting}
                        className="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-red-500 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity disabled:opacity-60"
                        title="Bỏ ảnh này"
                      >
                        <X size={10} />
                      </button>
                    </div>
                  ))}
                  {/* Slot thêm ảnh nếu chưa đủ 5 */}
                  {imageFiles.length < MAX_IMAGE_COUNT && (
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => fileInputRef.current?.click()}
                      className="w-16 h-16 rounded-lg border-2 border-dashed border-slate-200 flex items-center justify-center text-slate-300 hover:border-emerald-300 hover:text-emerald-400 transition-colors disabled:opacity-60"
                      title="Thêm ảnh"
                    >
                      <ImageIcon size={20} />
                    </button>
                  )}
                </div>
              )}

              {/* Drop zone — hiện khi chưa có ảnh nào */}
              {imageFiles.length === 0 && (
                <div
                  onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragOver(false);
                    addFiles(e.dataTransfer.files);
                  }}
                  onClick={() => !isSubmitting && fileInputRef.current?.click()}
                  className={`border-2 border-dashed rounded-xl py-5 px-4 text-center cursor-pointer transition-colors ${
                    dragOver
                      ? 'border-emerald-400 bg-emerald-50'
                      : 'border-slate-200 bg-slate-50 hover:border-emerald-300 hover:bg-emerald-50/40'
                  } ${isSubmitting ? 'opacity-60 pointer-events-none' : ''}`}
                >
                  <Upload size={18} className="mx-auto text-slate-300 mb-1.5" />
                  <p className="text-xs text-slate-500 font-medium">Kéo thả hoặc bấm để chọn ảnh</p>
                  <p className="text-xs text-slate-400 mt-0.5">JPG, PNG, WEBP — tối đa {MAX_IMAGE_COUNT} ảnh, mỗi ảnh ≤ 5MB</p>
                </div>
              )}

              {/* Hidden file input */}
              <input
                ref={fileInputRef}
                type="file"
                id="farminglog-images"
                accept="image/jpeg,image/jpg,image/png,image/webp"
                multiple
                className="hidden"
                onChange={(e) => {
                  addFiles(e.target.files);
                  e.target.value = ''; // allow re-selecting same file
                }}
              />

              {isCheckingImages && <p role="status" className="text-xs text-slate-500 mt-1">Đang kiểm tra ảnh...</p>}
              {imageFiles.length > 0 && (
                <p className="text-xs text-slate-400 mt-1">
                  {imageFiles.length}/{MAX_IMAGE_COUNT} ảnh đã chọn
                </p>
              )}
            </Field>
          )}

          {/* Ghi chú thêm */}
          <Field label="Ghi chú thêm">
            <textarea
              id="farminglog-note"
              rows={2}
              placeholder="Thông tin bổ sung (nếu có)..."
              value={form.note}
              onChange={(e) => handleChange('note', e.target.value)}
              disabled={isSubmitting}
              className={`${inputClass(false)} resize-none disabled:opacity-60`}
            />
          </Field>
          </div>

        </div>

        {/* ── Footer cố định ──────────────────────────────────────────────────── */}
        <div className="shrink-0 px-6 py-4 border-t border-slate-100 bg-slate-50/60 flex gap-3">
          <button
            type="button"
            onClick={handleCancel}
            disabled={isSubmitting || isCheckingImages}
            className="flex-1 px-4 py-2.5 border border-slate-300 rounded-xl text-sm font-semibold text-slate-600 bg-white hover:bg-slate-50 transition-colors disabled:opacity-60"
          >
            Hủy
          </button>
          <button
            type="submit"
            id="farminglog-submit"
            disabled={isSubmitting || isCheckingImages || conflict?.state === 'reloading' || !isOnline}
            className="flex-1 px-4 py-2.5 bg-emerald-600 text-white rounded-xl text-sm font-bold hover:bg-emerald-700 active:bg-emerald-800 transition-colors shadow-sm disabled:opacity-70 flex items-center justify-center gap-2"
          >
            {isSubmitting ? (
              <>
                <Loader2 size={14} className="animate-spin" />
                {isEditing ? 'Đang cập nhật...' : (imageFiles.length > 0 ? 'Đang tải ảnh...' : 'Đang lưu...')}
              </>
            ) : (
              !isOnline ? 'Ngoại tuyến' : (isEditing ? 'Cập nhật nhật ký' : 'Lưu nhật ký')
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
