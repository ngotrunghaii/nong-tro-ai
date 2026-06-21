import React, { useState, useEffect } from 'react';
import { X, Wallet, AlertCircle, Loader2, Plus, ChevronDown, ChevronUp, MapPin } from 'lucide-react';
import apiClient from '../../services/apiClient';

// ─── Constants ────────────────────────────────────────────────────────────────

const CATEGORY_OPTIONS = [
  { value: 'fertilizer',  label: 'Phân bón' },
  { value: 'pesticide',   label: 'Thuốc BVTV' },
  { value: 'seed',        label: 'Giống cây trồng' },
  { value: 'labor',       label: 'Nhân công' },
  { value: 'irrigation',  label: 'Tưới tiêu' },
  { value: 'fuel',        label: 'Nhiên liệu' },
  { value: 'equipment',   label: 'Thiết bị' },
  { value: 'rent',        label: 'Thuê đất / thuê máy' },
  { value: 'maintenance', label: 'Bảo trì' },
  { value: 'transport',   label: 'Vận chuyển' },
  { value: 'other',       label: 'Khác' },
];

const PAYMENT_STATUS_OPTIONS = [
  { value: 'paid',    label: 'Đã thanh toán' },
  { value: 'pending', label: 'Chưa thanh toán' },
];

const PAYMENT_METHOD_OPTIONS = [
  { value: 'cash',          label: 'Tiền mặt' },
  { value: 'bank_transfer', label: 'Chuyển khoản' },
  { value: 'other',         label: 'Khác' },
];

const CROP_TYPE_OPTIONS = [
  { value: 'rice',      label: 'Lúa' },
  { value: 'cassava',   label: 'Mì / Sắn' },
  { value: 'corn',      label: 'Bắp' },
  { value: 'durian',    label: 'Sầu riêng' },
  { value: 'vegetable', label: 'Rau màu' },
  { value: 'fruit',     label: 'Cây ăn trái' },
  { value: 'coffee',    label: 'Cà phê' },
  { value: 'pepper',    label: 'Hồ tiêu' },
  { value: 'other',     label: 'Khác' },
];

const todayStr = () => new Date().toISOString().slice(0, 10);

const INITIAL_EXPENSE_FORM = {
  cultivationAreaId: '',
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

// ─── Component ────────────────────────────────────────────────────────────────

/**
 * Modal form ghi chi phí mới, tích hợp form tạo khu canh tác nhanh.
 *
 * Props:
 *  - isOpen: boolean
 *  - onClose: () => void
 *  - areas: [{ id, name }]     — danh sách khu canh tác thật
 *  - defaultAreaId: string     — khu đang chọn trên trang chính
 *  - onSuccess: (newAreaId?) => void — callback reload sau khi lưu
 *  - onAreasRefresh: () => void — callback yêu cầu trang chính reload lại areas
 */
export default function ExpenseFormModal({
  isOpen,
  onClose,
  areas: propAreas,
  defaultAreaId,
  onSuccess,
  onAreasRefresh,
}) {
  const [areas, setAreas] = useState(propAreas || []);

  // Sync khi trang chính cập nhật areas (ví dụ sau khi tạo khu mới)
  useEffect(() => { setAreas(propAreas || []); }, [propAreas]);

  // ── Expense form state ──────────────────────────────────────────────────
  const [form, setForm] = useState({ ...INITIAL_EXPENSE_FORM, cultivationAreaId: defaultAreaId || '' });
  const [errors, setErrors] = useState({});
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState(null);
  const [successMsg, setSuccessMsg] = useState('');

  // ── Quick-create area panel state ───────────────────────────────────────
  const [showQuickCreate, setShowQuickCreate] = useState(false);
  const [areaForm, setAreaForm] = useState({ ...INITIAL_AREA_FORM });
  const [areaErrors, setAreaErrors] = useState({});
  const [isCreatingArea, setIsCreatingArea] = useState(false);
  const [areaCreateError, setAreaCreateError] = useState(null);

  // Đồng bộ khu mặc định khi modal mở lại
  useEffect(() => {
    if (isOpen) {
      setForm({ ...INITIAL_EXPENSE_FORM, cultivationAreaId: defaultAreaId || '' });
      setErrors({});
      setSaveError(null);
      setSuccessMsg('');
      setShowQuickCreate(false);
      setAreaForm({ ...INITIAL_AREA_FORM });
      setAreaErrors({});
      setAreaCreateError(null);
    }
  }, [isOpen, defaultAreaId]);

  // Đóng modal bằng phím Escape
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e) => { if (e.key === 'Escape' && !isSaving && !isCreatingArea) onClose(); };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose, isSaving, isCreatingArea]);

  if (!isOpen) return null;

  // ── Helpers ──────────────────────────────────────────────────────────────

  const setExpense = (field) => (e) =>
    setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const setArea = (field) => (e) =>
    setAreaForm((prev) => ({ ...prev, [field]: e.target.value }));

  // ── Expense validation & submit ──────────────────────────────────────────

  const validateExpense = () => {
    const errs = {};
    if (!form.cultivationAreaId) errs.cultivationAreaId = 'Vui lòng chọn khu canh tác.';
    if (!form.title.trim() || form.title.trim().length < 2)
      errs.title = 'Tiêu đề phải có ít nhất 2 ký tự.';
    if (!form.category) errs.category = 'Vui lòng chọn hạng mục.';
    if (!form.amount || Number(form.amount) <= 0)
      errs.amount = 'Số tiền phải lớn hơn 0.';
    if (!form.expenseDate) errs.expenseDate = 'Vui lòng chọn ngày chi.';
    return errs;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaveError(null);

    const errs = validateExpense();
    if (Object.keys(errs).length > 0) { setErrors(errs); return; }

    setErrors({});
    setIsSaving(true);
    try {
      const body = {
        title: form.title.trim(),
        category: form.category,
        amount: Number(form.amount),
        expenseDate: form.expenseDate,
        paymentStatus: form.paymentStatus,
        paymentMethod: form.paymentMethod || undefined,
        supplier: form.supplier.trim() || undefined,
        note: form.note.trim() || undefined,
      };

      await apiClient.post(`/cultivation-areas/${form.cultivationAreaId}/expenses`, body);

      setSuccessMsg('Đã ghi chi phí mới.');
      setTimeout(() => {
        setSuccessMsg('');
        onClose();
        onSuccess();
      }, 700);
    } catch (err) {
      console.error('Lỗi khi lưu chi phí:', err);
      setSaveError(err.response?.data?.message || 'Lưu chi phí thất bại. Vui lòng thử lại.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleClose = () => { if (isSaving) return; onClose(); };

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
      // Backend route dùng uploadCultivationImage middleware (multer).
      // Khi không có file, multer bỏ qua và Express đọc body bình thường
      // nếu Content-Type là application/json.
      const res = await apiClient.post('/cultivation-areas', {
        name: areaForm.name.trim(),
        cropType: areaForm.cropType,
        areaSize: Number(areaForm.areaSize),
        areaUnit: areaForm.areaUnit,
        location: areaForm.location.trim(),
        currentStage: 'planning', // mặc định khi tạo nhanh
      });

      const newArea = res.data.data;
      const newId = newArea.id || newArea._id;

      // Reload danh sách khu từ trang chính
      if (onAreasRefresh) await onAreasRefresh();

      // Cập nhật local areas và tự chọn khu vừa tạo
      setAreas((prev) => [...prev, { id: newId, _id: newId, name: newArea.name }]);
      setForm((prev) => ({ ...prev, cultivationAreaId: String(newId) }));

      // Reset panel tạo khu và đóng lại
      setAreaForm({ ...INITIAL_AREA_FORM });
      setShowQuickCreate(false);
    } catch (err) {
      console.error('Lỗi khi tạo khu canh tác nhanh:', err);
      setAreaCreateError(err.response?.data?.message || 'Tạo khu thất bại. Vui lòng thử lại.');
    } finally {
      setIsCreatingArea(false);
    }
  };

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(15, 23, 42, 0.45)' }}
      onClick={(e) => { if (e.target === e.currentTarget) handleClose(); }}
    >
      <div className="w-full max-w-xl bg-white rounded-3xl shadow-2xl flex flex-col max-h-[90vh]">

        {/* ── Header ─────────────────────────────────────────────────────── */}
        <div className="flex items-start justify-between px-7 pt-6 pb-4 border-b border-slate-100 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-red-100 flex items-center justify-center shrink-0">
              <Wallet size={20} className="text-red-600" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-slate-900 leading-tight">Ghi chi phí mới</h2>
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

        {/* ── Body (scrollable) ───────────────────────────────────────────── */}
        <form id="expense-form" onSubmit={handleSubmit} className="overflow-y-auto px-7 py-5 space-y-4">

          {/* Success banner */}
          {successMsg && (
            <div className="flex items-center gap-2 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-xl px-4 py-3 text-sm font-semibold">
              <span>✓</span> {successMsg}
            </div>
          )}

          {/* Error banner */}
          {saveError && (
            <div className="flex items-start gap-2 bg-red-50 text-red-600 border border-red-200 rounded-xl px-4 py-3 text-sm">
              <AlertCircle size={16} className="mt-0.5 shrink-0" />
              <span>{saveError}</span>
            </div>
          )}

          {/* ── Khu canh tác ─────────────────────────────────────────────── */}
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1.5">
              Khu canh tác <span className="text-red-500">*</span>
            </label>
            <select
              value={form.cultivationAreaId}
              onChange={setExpense('cultivationAreaId')}
              className={fieldCls(errors.cultivationAreaId)}
              disabled={isSaving}
            >
              <option value="">-- Chọn khu canh tác --</option>
              {areas.map((a) => (
                <option key={a.id || a._id} value={String(a.id || a._id)}>{a.name}</option>
              ))}
            </select>
            {errors.cultivationAreaId && <FieldError msg={errors.cultivationAreaId} />}

            {/* Link tạo khu nhanh */}
            <button
              type="button"
              onClick={() => { setShowQuickCreate((v) => !v); setAreaErrors({}); setAreaCreateError(null); }}
              className="mt-2 flex items-center gap-1 text-xs font-semibold text-emerald-600 hover:text-emerald-700 transition-colors"
            >
              {showQuickCreate ? <ChevronUp size={13} /> : <Plus size={13} />}
              {showQuickCreate ? 'Ẩn form tạo khu' : 'Chưa có khu canh tác? Tạo khu nhanh'}
            </button>

            {/* ── Quick-create area panel ───────────────────────────────── */}
            {showQuickCreate && (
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

                {/* Tên khu */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Tên khu canh tác <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="Ví dụ: Vườn sầu riêng"
                    value={areaForm.name}
                    onChange={setArea('name')}
                    disabled={isCreatingArea}
                    className={fieldSmCls(areaErrors.name)}
                  />
                  {areaErrors.name && <FieldError msg={areaErrors.name} />}
                </div>

                {/* Loại cây */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Loại cây <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={areaForm.cropType}
                    onChange={setArea('cropType')}
                    disabled={isCreatingArea}
                    className={fieldSmCls(areaErrors.cropType)}
                  >
                    <option value="">-- Chọn loại cây --</option>
                    {CROP_TYPE_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>{o.label}</option>
                    ))}
                  </select>
                  {areaErrors.cropType && <FieldError msg={areaErrors.cropType} />}
                </div>

                {/* Diện tích + Đơn vị */}
                <div className="grid grid-cols-3 gap-2">
                  <div className="col-span-2">
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Diện tích <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder="0.5"
                      value={areaForm.areaSize}
                      onChange={setArea('areaSize')}
                      disabled={isCreatingArea}
                      className={fieldSmCls(areaErrors.areaSize)}
                    />
                    {areaErrors.areaSize && <FieldError msg={areaErrors.areaSize} />}
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Đơn vị</label>
                    <select
                      value={areaForm.areaUnit}
                      onChange={setArea('areaUnit')}
                      disabled={isCreatingArea}
                      className={fieldSmCls()}
                    >
                      <option value="ha">ha</option>
                      <option value="m2">m²</option>
                    </select>
                  </div>
                </div>

                {/* Vị trí */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Vị trí <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="Ví dụ: Tây Ninh"
                    value={areaForm.location}
                    onChange={setArea('location')}
                    disabled={isCreatingArea}
                    className={fieldSmCls(areaErrors.location)}
                  />
                  {areaErrors.location && <FieldError msg={areaErrors.location} />}
                </div>

                {/* Nút tạo khu */}
                <button
                  type="button"
                  onClick={handleCreateArea}
                  disabled={isCreatingArea}
                  className="w-full flex items-center justify-center gap-2 py-2 rounded-xl text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 transition-colors disabled:opacity-60"
                >
                  {isCreatingArea ? (
                    <><Loader2 size={14} className="animate-spin" /> Đang tạo...</>
                  ) : (
                    <><Plus size={14} /> Tạo khu</>
                  )}
                </button>
              </div>
            )}
          </div>

          {/* ── Tiêu đề chi phí ─────────────────────────────────────────── */}
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1.5">
              Tiêu đề chi phí <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              placeholder="Ví dụ: Mua phân bón NPK"
              value={form.title}
              onChange={setExpense('title')}
              disabled={isSaving}
              className={fieldCls(errors.title)}
            />
            {errors.title && <FieldError msg={errors.title} />}
          </div>

          {/* ── Hạng mục + Số tiền ──────────────────────────────────────── */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1.5">
                Hạng mục <span className="text-red-500">*</span>
              </label>
              <select
                value={form.category}
                onChange={setExpense('category')}
                className={fieldCls(errors.category)}
                disabled={isSaving}
              >
                <option value="">-- Chọn hạng mục --</option>
                {CATEGORY_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
              {errors.category && <FieldError msg={errors.category} />}
            </div>
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1.5">
                Số tiền (đ) <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                min="0"
                placeholder="2500000"
                value={form.amount}
                onChange={setExpense('amount')}
                disabled={isSaving}
                className={fieldCls(errors.amount)}
              />
              {errors.amount && <FieldError msg={errors.amount} />}
            </div>
          </div>

          {/* ── Ngày chi + Trạng thái ────────────────────────────────────── */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1.5">
                Ngày chi <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                value={form.expenseDate}
                onChange={setExpense('expenseDate')}
                disabled={isSaving}
                className={fieldCls(errors.expenseDate)}
              />
              {errors.expenseDate && <FieldError msg={errors.expenseDate} />}
            </div>
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1.5">
                Trạng thái thanh toán <span className="text-red-500">*</span>
              </label>
              <select
                value={form.paymentStatus}
                onChange={setExpense('paymentStatus')}
                className={fieldCls()}
                disabled={isSaving}
              >
                {PAYMENT_STATUS_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>
          </div>

          {/* ── Phương thức thanh toán ───────────────────────────────────── */}
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1.5">Phương thức thanh toán</label>
            <select
              value={form.paymentMethod}
              onChange={setExpense('paymentMethod')}
              className={fieldCls()}
              disabled={isSaving}
            >
              {PAYMENT_METHOD_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>

          {/* ── Nhà cung cấp ─────────────────────────────────────────────── */}
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1.5">Nhà cung cấp</label>
            <input
              type="text"
              placeholder="Ví dụ: Đại lý vật tư nông nghiệp A"
              value={form.supplier}
              onChange={setExpense('supplier')}
              disabled={isSaving}
              className={fieldCls()}
            />
          </div>

          {/* ── Ghi chú ──────────────────────────────────────────────────── */}
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1.5">Ghi chú</label>
            <textarea
              rows={3}
              placeholder="Ghi chú thêm về khoản chi nếu có"
              value={form.note}
              onChange={setExpense('note')}
              disabled={isSaving}
              className={`${fieldCls()} resize-none`}
            />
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
            form="expense-form"
            disabled={isSaving}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 transition-colors disabled:opacity-60 shadow-sm"
          >
            {isSaving ? (
              <><Loader2 size={15} className="animate-spin" /> Đang lưu...</>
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

// Nhỏ hơn một chút cho panel tạo khu bên trong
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
