import DateInput from '../ui/DateInput';
import { todayDateOnly, toDateOnly } from '../../utils/dateInput';
import React, { useState, useEffect } from 'react';
import { X, Sprout, Calendar, DollarSign, TrendingUp, AlertCircle, Loader2 } from 'lucide-react';
import apiClient from '../../services/apiClient';

const CROP_TYPE_OPTIONS = [
  { value: 'durian', label: 'Sầu riêng' },
  { value: 'rice', label: 'Lúa' },
  { value: 'cassava', label: 'Mì / sắn' },
  { value: 'corn', label: 'Bắp' },
  { value: 'vegetable', label: 'Rau màu' },
  { value: 'fruit', label: 'Cây ăn trái' },
  { value: 'coffee', label: 'Cà phê' },
  { value: 'pepper', label: 'Hồ tiêu' },
  { value: 'other', label: 'Khác' },
];

const STATUS_OPTIONS = [
  { value: 'planned', label: 'Đang kế hoạch' },
  { value: 'active', label: 'Đang thực hiện' },
  { value: 'completed', label: 'Đã hoàn thành' },
  { value: 'cancelled', label: 'Đã hủy' },
];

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
  note: '',
};

export default function SeasonFormModal({
  isOpen,
  onClose,
  cultivationAreaId,
  editingSeason,
  defaultCropType,
  onSuccess,
}) {
  const isEditMode = Boolean(editingSeason);
  const [form, setForm] = useState({ ...INITIAL_FORM, cropType: defaultCropType || 'rice' });
  const [errors, setErrors] = useState({});
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState(null);
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    if (isOpen) {
      if (editingSeason) {
        setForm({
          name: editingSeason.name || '',
          cropType: editingSeason.cropType || defaultCropType || 'rice',
          seasonCode: editingSeason.seasonCode || '',
          startDate: editingSeason.startDate ? toDateOnly(editingSeason.startDate) : todayStr(),
          expectedEndDate: editingSeason.expectedEndDate ? toDateOnly(editingSeason.expectedEndDate) : '',
          actualEndDate: editingSeason.actualEndDate ? toDateOnly(editingSeason.actualEndDate) : '',
          status: editingSeason.status || 'active',
          expectedYield: editingSeason.expectedYield !== null && editingSeason.expectedYield !== undefined ? String(editingSeason.expectedYield) : '',
          yieldUnit: editingSeason.yieldUnit || 'kg',
          estimatedBudget: editingSeason.estimatedBudget !== null && editingSeason.estimatedBudget !== undefined ? String(editingSeason.estimatedBudget) : '',
          note: editingSeason.note || '',
        });
      } else {
        setForm({ ...INITIAL_FORM, cropType: defaultCropType || 'rice', startDate: todayStr() });
      }
      setErrors({});
      setSaveError(null);
      setSuccessMsg('');
    }
  }, [isOpen, editingSeason, defaultCropType]);

  if (!isOpen) return null;

  const handleChange = (field) => (e) => {
    const value = e.target.value;
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: '' }));
  };

  const validate = () => {
    const errs = {};
    if (!form.name.trim() || form.name.trim().length < 2) {
      errs.name = 'Tên mùa vụ phải có ít nhất 2 ký tự.';
    }
    if (!form.startDate) {
      errs.startDate = 'Vui lòng chọn ngày bắt đầu.';
    }
    if (!form.expectedEndDate) {
      errs.expectedEndDate = 'Vui lòng chọn ngày dự kiến kết thúc.';
    } else if (form.startDate && new Date(form.expectedEndDate) < new Date(form.startDate)) {
      errs.expectedEndDate = 'Ngày kết thúc dự kiến không được trước ngày bắt đầu.';
    }
    if (form.expectedYield !== '' && Number(form.expectedYield) < 0) {
      errs.expectedYield = 'Sản lượng không được âm.';
    }
    if (form.estimatedBudget !== '' && Number(form.estimatedBudget) < 0) {
      errs.estimatedBudget = 'Ngân sách không được âm.';
    }
    return errs;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaveError(null);

    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }

    setIsSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        cropType: form.cropType,
        seasonCode: form.seasonCode.trim() || undefined,
        startDate: form.startDate,
        expectedEndDate: form.expectedEndDate,
        actualEndDate: form.actualEndDate || undefined,
        status: form.status,
        expectedYield: form.expectedYield !== '' ? Number(form.expectedYield) : null,
        yieldUnit: form.yieldUnit || 'kg',
        estimatedBudget: form.estimatedBudget !== '' ? Number(form.estimatedBudget) : 0,
        note: form.note.trim() || undefined,
      };

      if (isEditMode) {
        const seasonId = editingSeason.id || editingSeason._id;
        await apiClient.put(`/cultivation-areas/${cultivationAreaId}/seasons/${seasonId}`, payload);
        setSuccessMsg('Cập nhật mùa vụ thành công!');
      } else {
        await apiClient.post(`/cultivation-areas/${cultivationAreaId}/seasons`, payload);
        setSuccessMsg('Tạo mùa vụ mới thành công!');
      }

      setTimeout(() => {
        setSuccessMsg('');
        onClose();
        if (onSuccess) onSuccess();
      }, 700);
    } catch (err) {
      console.error('Lỗi khi lưu mùa vụ:', err);
      const msg = err.response?.data?.message || 'Không thể lưu mùa vụ. Vui lòng thử lại.';
      setSaveError(msg);
    } finally {
      setIsSaving(false);
    }
  };

  const fieldCls = (hasErr) =>
    `w-full px-3.5 py-2.5 bg-slate-50 border rounded-xl text-sm focus:outline-none focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-400/20 transition ${
      hasErr ? 'border-red-400 bg-red-50/30' : 'border-slate-200'
    }`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in">
      <div className="bg-white rounded-3xl border border-slate-100 shadow-2xl max-w-lg w-full max-h-[90vh] flex flex-col overflow-hidden">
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
          <button
            onClick={onClose}
            disabled={isSaving}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4 flex-1">
          {successMsg && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-xl text-xs font-bold flex items-center gap-2">
              <span>✓</span> {successMsg}
            </div>
          )}

          {saveError && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-600 rounded-xl text-xs font-semibold flex items-center gap-2">
              <AlertCircle size={15} className="shrink-0" />
              <span>{saveError}</span>
            </div>
          )}

          {/* Tên mùa vụ */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Tên mùa vụ <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              placeholder="Ví dụ: Vụ Đông Xuân 2026"
              value={form.name}
              onChange={handleChange('name')}
              disabled={isSaving}
              className={fieldCls(errors.name)}
            />
            {errors.name && <p className="text-xs text-red-500 mt-1">{errors.name}</p>}
          </div>

          {/* Cây trồng & Mã vụ */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Loại cây trồng
              </label>
              <select
                value={form.cropType}
                onChange={handleChange('cropType')}
                disabled={isSaving}
                className={fieldCls()}
              >
                {CROP_TYPE_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Mã mùa vụ <span className="text-slate-400 font-normal">(Tùy chọn)</span>
              </label>
              <input
                type="text"
                placeholder="VD: DX-2026"
                value={form.seasonCode}
                onChange={handleChange('seasonCode')}
                disabled={isSaving}
                className={fieldCls()}
              />
            </div>
          </div>

          {/* Ngày bắt đầu & Ngày dự kiến kết thúc */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Ngày bắt đầu <span className="text-red-500">*</span>
              </label>
              <DateInput
                required
                value={form.startDate}
                onChange={handleChange('startDate')}
                disabled={isSaving}
                className={fieldCls(errors.startDate)}
              />
              {errors.startDate && <p className="text-xs text-red-500 mt-1">{errors.startDate}</p>}
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Dự kiến kết thúc <span className="text-red-500">*</span>
              </label>
              <DateInput
                required
                value={form.expectedEndDate}
                onChange={handleChange('expectedEndDate')}
                disabled={isSaving}
                className={fieldCls(errors.expectedEndDate)}
              />
              {errors.expectedEndDate && <p className="text-xs text-red-500 mt-1">{errors.expectedEndDate}</p>}
            </div>
          </div>

          {/* Trạng thái */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Trạng thái mùa vụ
            </label>
            <select
              value={form.status}
              onChange={handleChange('status')}
              disabled={isSaving}
              className={fieldCls()}
            >
              {STATUS_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>

          {/* Sản lượng & Ngân sách dự kiến */}
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Sản lượng dự kiến
              </label>
              <input
                type="number"
                min="0"
                step="0.1"
                placeholder="VD: 5000"
                value={form.expectedYield}
                onChange={handleChange('expectedYield')}
                disabled={isSaving}
                className={fieldCls(errors.expectedYield)}
              />
              {errors.expectedYield && <p className="text-xs text-red-500 mt-1">{errors.expectedYield}</p>}
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Đơn vị
              </label>
              <select
                value={form.yieldUnit}
                onChange={handleChange('yieldUnit')}
                disabled={isSaving}
                className={fieldCls()}
              >
                <option value="kg">kg</option>
                <option value="tấn">tấn</option>
                <option value="tạ">tạ</option>
                <option value="bao">bao</option>
                <option value="trái">trái</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Dự toán ngân sách (VND)
            </label>
            <input
              type="number"
              min="0"
              step="10000"
              placeholder="VD: 15000000"
              value={form.estimatedBudget}
              onChange={handleChange('estimatedBudget')}
              disabled={isSaving}
              className={fieldCls(errors.estimatedBudget)}
            />
            {errors.estimatedBudget && <p className="text-xs text-red-500 mt-1">{errors.estimatedBudget}</p>}
          </div>

          {/* Ghi chú */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Ghi chú thêm
            </label>
            <textarea
              rows={2}
              placeholder="Mục tiêu năng suất, lưu ý thổ nhưỡng, giống lúa..."
              value={form.note}
              onChange={handleChange('note')}
              disabled={isSaving}
              className={fieldCls()}
            />
          </div>

          {/* Buttons */}
          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100 transition-colors"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 transition-colors shadow-sm disabled:opacity-60 cursor-pointer"
            >
              {isSaving ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Đang lưu...
                </>
              ) : isEditMode ? (
                'Cập nhật'
              ) : (
                'Tạo mùa vụ'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
