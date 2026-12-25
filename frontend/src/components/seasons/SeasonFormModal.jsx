import DateInput from '../ui/DateInput';
import { todayDateOnly, toDateOnly } from '../../utils/dateInput';
import { useState, useRef } from 'react';
import useDialogFocus from '../../hooks/useDialogFocus';
import { useLedgerRequestScope } from '../../hooks/useLedgerRequestScope';
import { HARVEST_UNIT_LABELS } from '../../utils/harvestUnits';
import { X, Sprout, AlertCircle, Loader2 } from 'lucide-react';
import apiClient from '../../services/apiClient';
import useScrollToMessage from '../../hooks/useScrollToMessage';
import { isRecordConflict, isUnconfirmedSave, reconcileSave, RECORD_CONFLICT_MESSAGE, UNCONFIRMED_CREATE_MESSAGE } from '../../utils/recordConflict';
import { CROP_OPTIONS } from '../../utils/cropTypes';

const STATUS_OPTIONS = [{
  value: 'planned',
  label: 'Đang kế hoạch'
}, {
  value: 'active',
  label: 'Đang thực hiện'
}, {
  value: 'completed',
  label: 'Đã hoàn thành'
}, {
  value: 'cancelled',
  label: 'Đã hủy'
}];
const todayStr = () => todayDateOnly();
const INITIAL_FORM = {
  name: '',
  cropType: 'rice',
  seasonCode: '',
  startDate: todayStr(),
  expectedEndDate: '',
  actualEndDate: '',
  status: 'active',
  expectedYield: '',
  yieldUnit: 'kg',
  estimatedBudget: '',
  note: ''
};
export default function SeasonFormModal({
  isOpen,
  onClose,
  cultivationAreaId,
  editingSeason,
  defaultCropType,
  onSuccess,
  onUnconfirmedClose
}) {
  const editedRef = useRef(false);
  const isEditMode = Boolean(editingSeason);
  const scope = useLedgerRequestScope('season-form:' + cultivationAreaId + '|' + isOpen + '|' + (editingSeason?.id || editingSeason?._id || 'new'));
  const seed = (season = editingSeason) => ({
    ...INITIAL_FORM,
    startDate: todayStr(),
    cropType: defaultCropType || 'rice',
    ...(season ? {
      ...season,
      seasonCode: season.seasonCode || '',
      note: season.note || '',
      startDate: toDateOnly(season.startDate),
      expectedEndDate: toDateOnly(season.expectedEndDate),
      actualEndDate: toDateOnly(season.actualEndDate),
      expectedYield: season.expectedYield ?? '',
      estimatedBudget: season.estimatedBudget ?? ''
    } : {})
  });
  const [viewKey, setViewKey] = useState(scope.key),
    [form, setForm] = useState(seed),
    [errors, setErrors] = useState({}),
    [isSaving, setIsSaving] = useState(false),
    [isReloading, setIsReloading] = useState(false),
    // null, 'conflict' (changed elsewhere) or 'unconfirmed' (the answer to the save was lost)
    [conflict, setConflict] = useState(null),
    [saveError, setSaveError] = useState(null),
    [successMsg, setSuccessMsg] = useState('');
  const errorRef = useScrollToMessage(saveError);
  // One key per new season: sending the same save again returns the season that already exists.
  const creationKeyRef = useRef(null);
  if (viewKey !== scope.key) {
    setViewKey(scope.key);
    setForm(seed());
    setErrors({});
    setIsSaving(false);
    setIsReloading(false);
    setConflict(null);
    setSaveError(null);
    setSuccessMsg('');
  }
  const handleClose = () => {
    // A save that was sent but not confirmed may be in the list by now.
    if (creationKeyRef.current) onUnconfirmedClose?.();
    onClose();
  };
  const dialogRef = useDialogFocus(isOpen, () => {
    if (isSaving || (editedRef.current && !window.confirm('Đóng và bỏ các thay đổi chưa lưu?'))) return;
    handleClose();
  });
  const handleChange = field => e => {
    editedRef.current = true;
    setForm(prev => ({
      ...prev,
      [field]: e.target.value
    }));
    if (errors[field]) setErrors(prev => ({
      ...prev,
      [field]: ''
    }));
  };
  const validate = () => {
    const errs = {};
    if (!form.name.trim() || form.name.trim().length < 2 || form.name.trim().length > 120) errs.name = 'T\u00ean m\u00f9a v\u1ee5 ph\u1ea3i c\u00f3 2\u2013120 k\u00fd t\u1ef1.';
    if (!toDateOnly(form.startDate)) errs.startDate = 'Ng\u00e0y b\u1eaft \u0111\u1ea7u kh\u00f4ng h\u1ee3p l\u1ec7.';
    if (!toDateOnly(form.expectedEndDate) || form.expectedEndDate < form.startDate) errs.expectedEndDate = 'Ng\u00e0y k\u1ebft th\u00fac d\u1ef1 ki\u1ebfn kh\u00f4ng h\u1ee3p l\u1ec7.';
    if (form.actualEndDate && form.actualEndDate < form.startDate) errs.actualEndDate = 'Ng\u00e0y k\u1ebft th\u00fac th\u1ef1c t\u1ebf kh\u00f4ng h\u1ee3p l\u1ec7.';
    for (const field of ['expectedYield', 'estimatedBudget']) if (form[field] !== '' && (!Number.isFinite(Number(form[field])) || Number(form[field]) < 0)) errs[field] = 'Gi\u00e1 tr\u1ecb ph\u1ea3i l\u00e0 s\u1ed1 kh\u00f4ng \u00e2m.';
    return errs;
  };
  const handleSubmit = async e => {
    e.preventDefault();
    const ticket = scope.claim('submit');
    if (!ticket) return;
    let waiting = false;
    try {
      setSaveError(null);
      setSuccessMsg('');
      const errs = validate();
      if (Object.keys(errs).length) {
        setErrors(errs);
        return;
      }
      setIsSaving(true);
      const payload = {
        name: form.name.trim(),
        cropType: form.cropType,
        seasonCode: form.seasonCode.trim(),
        startDate: form.startDate,
        expectedEndDate: form.expectedEndDate,
        actualEndDate: form.actualEndDate || null,
        status: form.status,
        expectedYield: form.expectedYield !== '' ? Number(form.expectedYield) : null,
        yieldUnit: form.yieldUnit,
        estimatedBudget: form.estimatedBudget !== '' ? Number(form.estimatedBudget) : 0,
        note: form.note.trim()
      };
      if (isEditMode) payload.version = form.version;
      if (isEditMode) await apiClient.put('/cultivation-areas/' + cultivationAreaId + '/seasons/' + (editingSeason.id || editingSeason._id), payload);else {
        creationKeyRef.current ??= crypto.randomUUID();
        await apiClient.post('/cultivation-areas/' + cultivationAreaId + '/seasons', payload, { headers: { 'Idempotency-Key': creationKeyRef.current } });
        creationKeyRef.current = null;
      }
      if (!scope.current(ticket)) return;
      setSuccessMsg('\u0110\u00e3 l\u01b0u m\u00f9a v\u1ee5 th\u00e0nh c\u00f4ng!');
      waiting = true;
      scope.delay(ticket, () => {
        setIsSaving(false);
        scope.release(ticket);
        onSuccess?.();
        onClose();
      }, 700);
    } catch (e) {
      if (scope.current(ticket)) {
        const unconfirmed = isUnconfirmedSave(e);
        if (e.response?.data?.code === 'DRAFT_SUBMISSION_CONFLICT') creationKeyRef.current = null;
        setConflict(!isEditMode ? null : unconfirmed ? 'unconfirmed' : isRecordConflict(e) ? 'conflict' : null);
        setSaveError(unconfirmed && !isEditMode ? UNCONFIRMED_CREATE_MESSAGE
          : unconfirmed ? 'Chưa xác nhận được kết quả lưu do mất kết nối hoặc máy chủ phản hồi chậm.'
            : e.response?.data?.message || 'Chưa xác nhận kết quả lưu. Hãy kiểm tra danh sách trước khi gửi lại.');
      }
    } finally {
      if (scope.current(ticket) && !waiting) {
        setIsSaving(false);
        scope.release(ticket);
      }
    }
  };
  const handleReloadLatest = async () => {
    const ticket = scope.claim('submit');
    if (!ticket) return;
    setIsSaving(true);
    setIsReloading(true);
    setSaveError(null);
    setSuccessMsg('');
    try {
      const id = editingSeason.id || editingSeason._id;
      const response = await apiClient.get('/cultivation-areas/' + cultivationAreaId + '/seasons/' + id);
      if (!scope.current(ticket)) return;
      const latest = response.data?.data;
      if (!latest || String(latest.id) !== String(id) || !Number.isSafeInteger(latest.version) ||
          latest.version < 0 || typeof latest.name !== 'string' ||
          !toDateOnly(latest.startDate) || !toDateOnly(latest.expectedEndDate)) {
        throw new Error('Invalid season response');
      }
      if (conflict === 'unconfirmed') {
        const result = reconcileSave(form, seed(latest), Object.keys(INITIAL_FORM));
        if (result === 'saved') { onSuccess?.(); onClose(); return; }
        setConflict(result === 'conflict' ? 'conflict' : null);
        setSaveError(result === 'conflict' ? RECORD_CONFLICT_MESSAGE
          : 'Máy chủ chưa ghi nhận thay đổi này. Nội dung đang sửa vẫn được giữ, hãy bấm lưu lại.');
        return;
      }
      setForm(seed(latest));
      setErrors({});
      setConflict(null);
      setSuccessMsg('Đã tải bản mới. Hãy kiểm tra và chỉnh sửa trước khi lưu.');
    } catch (error) {
      if (scope.current(ticket)) {
        setSaveError(error.response?.data?.message || 'Không thể tải bản mới. Nội dung đang sửa vẫn được giữ lại. Hãy thử lại.');
      }
    } finally {
      if (scope.current(ticket)) {
        setIsSaving(false);
        setIsReloading(false);
        scope.release(ticket);
      }
    }
  };
  if (!isOpen) return null;
  const fieldCls = hasErr => `w-full px-3.5 py-2.5 bg-slate-50 border rounded-xl text-sm focus:outline-none focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-400/20 transition ${hasErr ? 'border-red-400 bg-red-50/30' : 'border-slate-200'}`;
  return <div ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label={isEditMode ? 'Chỉnh sửa mùa vụ' : 'Thêm mùa vụ canh tác'} className="farmer-modal fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/40 backdrop-blur-xs animate-in fade-in">
      <div className="farmer-modal-panel bg-white rounded-2xl sm:rounded-3xl border border-slate-100 shadow-2xl max-w-lg w-full max-h-[90dvh] flex flex-col overflow-hidden min-h-0">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shadow-xs">
              <Sprout size={18} />
            </div>
            <div>
              <h3 className="font-extrabold text-slate-900 text-base">
                {isEditMode ? 'Chỉnh sửa mùa vụ' : 'Thêm mùa vụ canh tác'}
              </h3>
              <p className="text-xs text-slate-500">Quản lý mục tiêu và kế hoạch sản xuất</p>
            </div>
          </div>
          <button aria-label="Đóng mùa vụ" onClick={handleClose} disabled={isSaving} className="w-11 h-11 shrink-0 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors">
            <X size={18} />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-4 sm:p-6 min-h-0 overflow-y-auto overscroll-contain space-y-4 flex-1">
          {successMsg && <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-xl text-xs font-bold flex items-center gap-2">
              <span>✓</span> {successMsg}
            </div>}

          {saveError && <div ref={errorRef} role="alert" className="p-3 bg-red-50 border border-red-200 text-red-600 rounded-xl text-xs font-semibold flex items-center gap-2">
              <AlertCircle size={15} className="shrink-0" />
              <span>{saveError}</span>
            </div>}

          {conflict && <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-sm text-amber-900">
            <p>{conflict === 'unconfirmed'
              ? 'Thay đổi có thể đã được lưu hoặc chưa. Nội dung đang sửa được giữ lại. Hãy kiểm tra trước khi lưu lại.'
              : 'Nội dung đang sửa được giữ lại. Nếu vừa mất kết nối, có thể chính lần lưu trước của bạn đã thành công. Tải bản mới sẽ thay nội dung này bằng dữ liệu mới nhất trên máy chủ.'}</p>
            <button type="button" aria-label={conflict === 'unconfirmed' ? 'Kiểm tra kết quả lưu' : 'Tải lại bản mới'} aria-busy={isReloading} onClick={handleReloadLatest} disabled={isSaving} className="mt-2 min-h-11 px-3 py-2 rounded-lg border border-amber-300 font-semibold disabled:opacity-60">
              {isReloading ? <><Loader2 size={15} aria-hidden="true" className="inline animate-spin mr-2" />{conflict === 'unconfirmed' ? 'Đang kiểm tra...' : 'Đang tải lại...'}</> : conflict === 'unconfirmed' ? 'Kiểm tra kết quả lưu' : 'Tải lại bản mới'}
            </button>
          </div>}

          {/* Tên mùa vụ */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Tên mùa vụ <span className="text-red-500">*</span>
            </label>
            <input type="text" placeholder="Ví dụ: Vụ Đông Xuân 2026" value={form.name} onChange={handleChange('name')} disabled={isSaving} className={fieldCls(errors.name)} />
            {errors.name && <p className="text-xs text-red-500 mt-1">{errors.name}</p>}
          </div>

          {/* Cây trồng & Mã vụ */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Loại cây trồng
              </label>
              <select value={form.cropType} onChange={handleChange('cropType')} disabled={isSaving} className={fieldCls()}>
                {CROP_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Mã mùa vụ <span className="text-slate-400 font-normal">(Tùy chọn)</span>
              </label>
              <input type="text" placeholder="VD: DX-2026" value={form.seasonCode} onChange={handleChange('seasonCode')} disabled={isSaving} className={fieldCls()} />
            </div>
          </div>

          {/* Ngày bắt đầu & Ngày dự kiến kết thúc */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Ngày bắt đầu <span className="text-red-500">*</span>
              </label>
              <DateInput required value={form.startDate} onChange={handleChange('startDate')} disabled={isSaving} className={fieldCls(errors.startDate)} />
              {errors.startDate && <p className="text-xs text-red-500 mt-1">{errors.startDate}</p>}
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Dự kiến kết thúc <span className="text-red-500">*</span>
              </label>
              <DateInput required value={form.expectedEndDate} onChange={handleChange('expectedEndDate')} disabled={isSaving} className={fieldCls(errors.expectedEndDate)} />
              {errors.expectedEndDate && <p className="text-xs text-red-500 mt-1">{errors.expectedEndDate}</p>}
            </div>
          </div>

          {/* Trạng thái */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Trạng thái mùa vụ
            </label>
            <select value={form.status} onChange={handleChange('status')} disabled={isSaving} className={fieldCls()}>
              {STATUS_OPTIONS.filter(o => isEditMode || ['planned', 'active'].includes(o.value)).map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>

          {/* Sản lượng & Ngân sách dự kiến */}
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Sản lượng dự kiến
              </label>
              <input type="number" min="0" step="0.1" placeholder="VD: 5000" value={form.expectedYield} onChange={handleChange('expectedYield')} disabled={isSaving} className={fieldCls(errors.expectedYield)} />
              {errors.expectedYield && <p className="text-xs text-red-500 mt-1">{errors.expectedYield}</p>}
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Đơn vị
              </label>
              <select value={form.yieldUnit} onChange={handleChange('yieldUnit')} disabled={isSaving} className={fieldCls()}>
                {Object.entries(HARVEST_UNIT_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Dự toán ngân sách (VND)
            </label>
            <input type="number" min="0" step="10000" placeholder="VD: 15000000" value={form.estimatedBudget} onChange={handleChange('estimatedBudget')} disabled={isSaving} className={fieldCls(errors.estimatedBudget)} />
            {errors.estimatedBudget && <p className="text-xs text-red-500 mt-1">{errors.estimatedBudget}</p>}
          </div>

          {/* Ghi chú */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Ghi chú thêm
            </label>
            <textarea rows={2} placeholder="Mục tiêu năng suất, lưu ý thổ nhưỡng, giống lúa..." value={form.note} onChange={handleChange('note')} disabled={isSaving} className={fieldCls()} />
          </div>

          {/* Buttons */}
          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
            <button type="button" onClick={handleClose} disabled={isSaving} className="px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100 transition-colors">
              Hủy
            </button>
            <button type="submit" disabled={isSaving} className="flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 transition-colors shadow-sm disabled:opacity-60 cursor-pointer">
              {isSaving ? <>
                  <Loader2 size={16} className="animate-spin" />
                  {isReloading ? 'Đang tải lại...' : 'Đang lưu...'}
                </> : isEditMode ? 'Cập nhật' : 'Tạo mùa vụ'}
            </button>
          </div>
        </form>
      </div>
    </div>;
}
