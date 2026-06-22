import React, { useState } from 'react';
import { BookOpen, Plus, Filter, ChevronDown } from 'lucide-react';
import FarmingLogTable from '../components/farming-logs/FarmingLogTable';
import FarmingLogForm from '../components/farming-logs/FarmingLogForm';

// ─── Sample data ─────────────────────────────────────────────────────────────
const SAMPLE_LOGS = [
  {
    id: 1,
    date: '21/06/2026',
    time: '07:30',
    area: 'Vườn mì',
    activityType: 'Bón phân',
    content: 'Bón phân NPK 16-16-8, Liều lượng: 50kg',
    performer: 'Nguyễn Văn A',
    imageCount: 2,
  },
  {
    id: 2,
    date: '20/06/2026',
    time: '16:00',
    area: 'Vườn mì',
    activityType: 'Tưới nước',
    content: 'Tưới nước toàn bộ vườn, Thời gian: 2 tiếng',
    performer: 'Nguyễn Văn A',
    imageCount: 0,
  },
  {
    id: 3,
    date: '19/06/2026',
    time: '08:15',
    area: 'Vườn mì',
    activityType: 'Phun thuốc',
    content: 'Phun thuốc trừ sâu, Thuốc: Chess 50WG',
    performer: 'Nguyễn Văn A',
    imageCount: 1,
  },
  {
    id: 4,
    date: '18/06/2026',
    time: '09:00',
    area: 'Vườn mì',
    activityType: 'Kiểm tra sâu bệnh',
    content: 'Phát hiện sâu cuốn lá nhẹ, Mức độ: Nhẹ',
    performer: 'Nguyễn Văn A',
    imageCount: 3,
  },
  {
    id: 5,
    date: '17/06/2026',
    time: '07:45',
    area: 'Vườn mì',
    activityType: 'Làm cỏ',
    content: 'Làm cỏ lần 2, Nhân công: 2 người',
    performer: 'Nguyễn Văn A',
    imageCount: 0,
  },
  {
    id: 6,
    date: '16/06/2026',
    time: '18:00',
    area: 'Vườn mì',
    activityType: 'Ghi chú',
    content: 'Theo dõi sinh trưởng, Cây phát triển tốt',
    performer: 'Nguyễn Văn A',
    imageCount: 1,
  },
];

const ACTIVITY_TYPES_FILTER = [
  'Tất cả loại',
  'Bón phân',
  'Tưới nước',
  'Phun thuốc',
  'Kiểm tra sâu bệnh',
  'Làm cỏ',
  'Thu hoạch',
  'Ghi chú',
  'Khác',
];

const AREA_FILTER = ['Tất cả khu', 'Vườn mì', 'Ruộng lúa', 'Vườn cam'];

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function FarmingLogsPage() {
  const [logs, setLogs] = useState(SAMPLE_LOGS);
  const [showForm, setShowForm] = useState(false);

  // Filters
  const [filterArea, setFilterArea] = useState('Tất cả khu');
  const [filterType, setFilterType] = useState('Tất cả loại');
  const [filterFrom, setFilterFrom] = useState('');
  const [filterTo, setFilterTo] = useState('');

  // Success toast
  const [successMsg, setSuccessMsg] = useState('');

  // ── Computed filtered list ───────────────────────────────────────────────
  const filteredLogs = logs.filter((log) => {
    if (filterArea !== 'Tất cả khu' && log.area !== filterArea) return false;
    if (filterType !== 'Tất cả loại' && log.activityType !== filterType) return false;
    // Date filter: log.date is "DD/MM/YYYY" — convert for comparison
    if (filterFrom || filterTo) {
      const [d, m, y] = log.date.split('/');
      const logDateStr = `${y}-${m}-${d}`; // ISO format YYYY-MM-DD
      if (filterFrom && logDateStr < filterFrom) return false;
      if (filterTo && logDateStr > filterTo) return false;
    }
    return true;
  });

  // ── Handlers ─────────────────────────────────────────────────────────────
  const handleEdit = (log) => {
    console.log('[Demo] Sửa nhật ký:', log);
    setSuccessToast('Chức năng sửa sẽ được bổ sung khi nối API thật.');
  };

  const setSuccessToast = (msg) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(''), 3000);
  };

  const handleDelete = (log) => {
    if (!window.confirm(`Bạn có chắc muốn xóa nhật ký ngày ${log.date} (${log.activityType})?`)) return;
    setLogs((prev) => prev.filter((l) => l.id !== log.id));
    setSuccessToast('Đã xóa nhật ký (demo).');
  };

  const handleSave = (formData) => {
    // Demo: just prepend to list
    const newLog = {
      id: Date.now(),
      date: formData.date
        ? new Date(formData.date).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' })
        : '',
      time: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
      area: formData.areaId === 'vuon-mi'
        ? 'Vườn mì' : formData.areaId === 'ruong-lua'
        ? 'Ruộng lúa' : 'Vườn cam',
      activityType: formData.activityType || 'Khác',
      content: formData.content,
      performer: formData.performer || 'Nguyễn Văn A',
      imageCount: 0,
    };
    setLogs((prev) => [newLog, ...prev]);
    setShowForm(false);
    setSuccessToast('Đã ghi nhật ký mới (demo).');
  };

  const handleClearFilters = () => {
    setFilterArea('Tất cả khu');
    setFilterType('Tất cả loại');
    setFilterFrom('');
    setFilterTo('');
  };

  return (
    <div className="w-full px-6 py-6 space-y-6">

      {/* ── Page Header ────────────────────────────────────────────────────── */}
      <div className="rounded-3xl border border-slate-200 shadow-sm bg-gradient-to-r from-emerald-50 via-white to-lime-50 p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center">
                <BookOpen size={20} className="text-emerald-600" />
              </div>
              <span className="text-xs font-bold uppercase tracking-widest text-emerald-600 bg-emerald-100 px-2.5 py-1 rounded-full">
                Nhật ký canh tác
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 leading-tight mt-3">
              Nhật ký canh tác
            </h1>
            <p className="text-slate-500 mt-1.5 text-sm max-w-lg">
              Ghi chép và theo dõi toàn bộ hoạt động canh tác theo từng khu
            </p>
          </div>
          <button
            id="farming-log-add-btn"
            onClick={() => setShowForm(true)}
            className="flex items-center gap-2 px-5 py-2.5 bg-emerald-600 text-white hover:bg-emerald-700 rounded-xl text-sm font-bold transition-colors shadow-sm shrink-0 self-start sm:self-center"
          >
            <Plus size={16} />
            Ghi nhật ký
          </button>
        </div>
      </div>

      {/* ── Toast ──────────────────────────────────────────────────────────── */}
      {successMsg && (
        <div className="bg-emerald-50 text-emerald-700 p-4 rounded-xl border border-emerald-200 flex items-center gap-2 font-semibold text-sm">
          <span>✓</span> {successMsg}
        </div>
      )}

      {/* ── Main content: table + form ──────────────────────────────────────── */}
      <div className={`flex flex-col ${showForm ? 'xl:flex-row' : ''} gap-6 items-start`}>

        {/* ── Left: Filter + Table ──────────────────────────────────────────── */}
        <div className="flex-1 min-w-0 w-full space-y-4">

          {/* Filter bar */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4">
            <div className="flex flex-wrap gap-3 items-end">
              {/* Khu canh tác */}
              <div className="flex flex-col gap-1 min-w-[160px]">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wide">Khu canh tác</label>
                <div className="relative">
                  <select
                    id="filter-area"
                    value={filterArea}
                    onChange={(e) => setFilterArea(e.target.value)}
                    className="w-full appearance-none px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-emerald-500 pr-7"
                  >
                    {AREA_FILTER.map((a) => (
                      <option key={a}>{a}</option>
                    ))}
                  </select>
                  <ChevronDown size={13} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                </div>
              </div>

              {/* Loại hoạt động */}
              <div className="flex flex-col gap-1 min-w-[180px]">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wide">Loại hoạt động</label>
                <div className="relative">
                  <select
                    id="filter-type"
                    value={filterType}
                    onChange={(e) => setFilterType(e.target.value)}
                    className="w-full appearance-none px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-emerald-500 pr-7"
                  >
                    {ACTIVITY_TYPES_FILTER.map((t) => (
                      <option key={t}>{t}</option>
                    ))}
                  </select>
                  <ChevronDown size={13} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                </div>
              </div>

              {/* Từ ngày */}
              <div className="flex flex-col gap-1">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wide">Từ ngày</label>
                <input
                  id="filter-from"
                  type="date"
                  value={filterFrom}
                  onChange={(e) => setFilterFrom(e.target.value)}
                  className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-emerald-500"
                />
              </div>

              {/* Đến ngày */}
              <div className="flex flex-col gap-1">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wide">Đến ngày</label>
                <input
                  id="filter-to"
                  type="date"
                  value={filterTo}
                  onChange={(e) => setFilterTo(e.target.value)}
                  className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-emerald-500"
                />
              </div>

              {/* Nút lọc */}
              <button
                id="filter-apply-btn"
                className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-xl text-sm font-bold hover:bg-emerald-700 transition-colors shadow-sm self-end"
              >
                <Filter size={14} />
                Lọc
              </button>

              {/* Clear */}
              {(filterArea !== 'Tất cả khu' || filterType !== 'Tất cả loại' || filterFrom || filterTo) && (
                <button
                  onClick={handleClearFilters}
                  className="px-3 py-2 text-xs font-semibold text-slate-500 hover:text-slate-700 border border-slate-200 rounded-xl hover:bg-slate-50 transition self-end"
                >
                  Xóa lọc
                </button>
              )}
            </div>
          </div>

          {/* Table */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center">
              <div>
                <h2 className="text-base font-extrabold text-slate-900">Danh sách nhật ký</h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Hiển thị {filteredLogs.length} / {logs.length} bản ghi
                </p>
              </div>
            </div>
            <FarmingLogTable
              logs={filteredLogs}
              onEdit={handleEdit}
              onDelete={handleDelete}
            />
          </div>
        </div>

        {/* ── Right: Form panel ─────────────────────────────────────────────── */}
        {showForm && (
          <div className="w-full xl:w-[400px] shrink-0">
            <FarmingLogForm
              onCancel={() => setShowForm(false)}
              onSave={handleSave}
            />
          </div>
        )}
      </div>
    </div>
  );
}
