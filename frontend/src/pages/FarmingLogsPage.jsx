import DateInput from '../components/ui/DateInput';
import { reportDateInputValidity } from '../utils/dateInput';
import React, { useState, useEffect, useCallback } from 'react';
import { BookOpen, Plus, Filter, ChevronDown, AlertCircle, Loader2 } from 'lucide-react';
import FarmingLogTable from '../components/farming-logs/FarmingLogTable';
import FarmingLogForm from '../components/farming-logs/FarmingLogForm';
import apiClient from '../services/apiClient';

// ─── Constants ────────────────────────────────────────────────────────────────

// Mapping activityType (API enum) → tiếng Việt hiển thị
const ACTIVITY_TYPE_LABEL = {
  fertilizer: 'Bón phân',
  watering:   'Tưới nước',
  pesticide:  'Phun thuốc',
  pest_check: 'Kiểm tra sâu bệnh',
  weeding:    'Làm cỏ',
  harvest:    'Thu hoạch',
  note:       'Ghi chú',
  other:      'Khác',
};

// Mapping tiếng Việt → enum để gửi lên API
const ACTIVITY_TYPE_VALUE = Object.fromEntries(
  Object.entries(ACTIVITY_TYPE_LABEL).map(([k, v]) => [v, k])
);

const ACTIVITY_TYPES_FILTER = [
  { label: 'Tất cả loại', value: '' },
  { label: 'Bón phân',          value: 'fertilizer' },
  { label: 'Tưới nước',         value: 'watering'   },
  { label: 'Phun thuốc',        value: 'pesticide'  },
  { label: 'Kiểm tra sâu bệnh', value: 'pest_check' },
  { label: 'Làm cỏ',            value: 'weeding'    },
  { label: 'Thu hoạch',         value: 'harvest'    },
  { label: 'Ghi chú',           value: 'note'       },
  { label: 'Khác',              value: 'other'      },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Format ISO date string → "dd/mm/yyyy HH:mm" hoặc "dd/mm/yyyy".
 * activityDate từ MongoDB thường là "2026-06-21T00:00:00.000Z"
 */
function formatActivityDate(isoStr) {
  if (!isoStr) return '';
  const d = new Date(isoStr);
  if (isNaN(d.getTime())) return isoStr;

  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  const HH = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');

  // Nếu giờ/phút đều là 00 → chỉ hiện ngày
  if (HH === '00' && min === '00') return `${dd}/${mm}/${yyyy}`;
  return `${dd}/${mm}/${yyyy} ${HH}:${min}`;
}

/**
 * Chuyển document từ API sang shape mà FarmingLogTable cần.
 */
function mapLogToRow(log, areaName) {
  const dateStr = formatActivityDate(log.activityDate);
  // Tách date và time nếu có
  const [datePart, timePart] = dateStr.includes(' ')
    ? dateStr.split(' ')
    : [dateStr, ''];

  return {
    id:           log.id,
    date:         datePart,
    time:         timePart,
    area:         areaName || '',
    activityType: ACTIVITY_TYPE_LABEL[log.activityType] || log.activityType,
    content:      log.content,
    performer:    log.performer || '',
    imageCount:   Array.isArray(log.images) ? log.images.length : 0,
    // Giữ raw data để xử lý sau nếu cần
    _raw: log,
  };
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function FarmingLogsPage() {
  // ── Data state ────────────────────────────────────────────────────────────
  const [areas, setAreas]               = useState([]);
  const [selectedAreaId, setSelectedAreaId] = useState('');
  const [logs, setLogs]                 = useState([]);
  const [isLoadingAreas, setIsLoadingAreas] = useState(true);
  const [isLoadingLogs, setIsLoadingLogs]   = useState(false);
  const [apiError, setApiError]         = useState('');

  // ── UI state ──────────────────────────────────────────────────────────────
  const [showForm, setShowForm]         = useState(false);
  const [editingLog, setEditingLog]     = useState(null);
  const [successMsg, setSuccessMsg]     = useState('');

  // ── Applied filters (sent to API) ─────────────────────────────────────────
  const [filterType, setFilterType]     = useState('');   // enum value
  const [filterFrom, setFilterFrom]     = useState('');
  const [filterTo, setFilterTo]         = useState('');

  // ── Pending filter inputs (before clicking "Lọc") ─────────────────────────
  const [pendingAreaId, setPendingAreaId] = useState('');
  const [pendingType, setPendingType]   = useState('');
  const [pendingFrom, setPendingFrom]   = useState('');
  const [pendingTo, setPendingTo]       = useState('');

  // ── Toast helper ──────────────────────────────────────────────────────────
  const showToast = (msg) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(''), 3500);
  };

  // ── Fetch areas on mount ──────────────────────────────────────────────────
  useEffect(() => {
    const fetchAreas = async () => {
      setIsLoadingAreas(true);
      try {
        const res = await apiClient.get('/cultivation-areas');
        const items = res.data?.data?.items || [];
        setAreas(items);
        if (items.length > 0) {
          setSelectedAreaId('');
          setPendingAreaId('');
        }
      } catch (err) {
        console.error('[FarmingLogs] fetchAreas error:', err);
        setApiError('Không thể tải danh sách khu canh tác. Vui lòng thử lại.');
      } finally {
        setIsLoadingAreas(false);
      }
    };
    fetchAreas();
  }, []);

  // ── Fetch logs whenever selectedAreaId or applied filters change ──────────
  const fetchLogs = useCallback(async (areaId, type, from, to) => {
    if (!areaId && areas.length === 0) {
      setLogs([]);
      return;
    }
    setIsLoadingLogs(true);
    setApiError('');
    try {
      const params = { page: 1, limit: 50 };
      if (type)  params.activityType = type;
      if (from)  params.dateFrom     = from;
      if (to)    params.dateTo       = to;

      if (areaId) {
        const res = await apiClient.get(
          `/cultivation-areas/${areaId}/farming-logs`,
          { params }
        );
        const items = res.data?.data?.items || [];
        const areaName = areas.find((a) => (a.id || a._id) === areaId)?.name || '';
        setLogs(items.map((log) => mapLogToRow(log, areaName)));
      } else {
        // Lấy nhật ký của tất cả khu canh tác
        const promises = areas.map(a =>
          apiClient.get(`/cultivation-areas/${a.id || a._id}/farming-logs`, { params })
            .then(res => {
              const items = res.data?.data?.items || [];
              return items.map(log => mapLogToRow(log, a.name || ''));
            })
            .catch(err => {
              console.error('Lỗi khi tải nhật ký khu vực', a.name, err);
              return [];
            })
        );
        const results = await Promise.all(promises);
        const allLogs = results.flat();
        
        // Sắp xếp theo ngày giảm dần
        allLogs.sort((a, b) => {
          const dateA = new Date(a._raw.activityDate);
          const dateB = new Date(b._raw.activityDate);
          return dateB - dateA;
        });
        
        setLogs(allLogs);
      }
    } catch (err) {
      console.error('[FarmingLogs] fetchLogs error:', err);
      setApiError('Không thể tải danh sách nhật ký canh tác. Vui lòng thử lại.');
      setLogs([]);
    } finally {
      setIsLoadingLogs(false);
    }
  }, [areas]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    fetchLogs(selectedAreaId, filterType, filterFrom, filterTo);
  }, [selectedAreaId, filterType, filterFrom, filterTo]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Apply filter on button click ──────────────────────────────────────────
  const handleApplyFilter = (event) => {
    if (!reportDateInputValidity(event.currentTarget.closest('[data-date-filters]'))) return;
    setSelectedAreaId(pendingAreaId);
    setFilterType(pendingType);
    setFilterFrom(pendingFrom);
    setFilterTo(pendingTo);
  };

  // ── Clear filters ─────────────────────────────────────────────────────────
  const handleClearFilters = () => {
    setPendingAreaId('');
    setPendingType('');
    setPendingFrom('');
    setPendingTo('');
    setSelectedAreaId('');
    setFilterType('');
    setFilterFrom('');
    setFilterTo('');
  };

  const isFiltered = filterType || filterFrom || filterTo ||
    (areas.length > 0 && selectedAreaId !== (areas[0]?.id || areas[0]?._id));

  // ── Handlers for table actions ───────────────────────────────────────────
  const handleEdit = (log) => {
    setEditingLog(log._raw);
    setShowForm(true);
  };

  const handleDelete = async (log) => {
    if (!window.confirm(`Bạn có chắc muốn xóa nhật ký ngày ${log.date} (${log.activityType})?`)) return;
    try {
      const targetAreaId = log._raw.cultivationArea || selectedAreaId;
      await apiClient.patch(`/cultivation-areas/${targetAreaId}/farming-logs/${log.id}/archive`);
      showToast('Xóa nhật ký canh tác thành công.');
      fetchLogs(selectedAreaId, filterType, filterFrom, filterTo);
    } catch (error) {
      console.error('[FarmingLogs] archive error:', error);
      const msg = error.response?.data?.message || 'Lỗi khi xóa nhật ký. Vui lòng thử lại.';
      alert(msg);
    }
  };

  // ── Form save handler — called by FarmingLogForm after successful API call ───
  const handleSave = () => {
    showToast(editingLog ? 'Cập nhật nhật ký canh tác thành công.' : 'Tạo nhật ký canh tác thành công.');
    setShowForm(false);
    setEditingLog(null);
    // Reload bảng với filter đang áp dụng
    fetchLogs(selectedAreaId, filterType, filterFrom, filterTo);
  };

  const handleCancelForm = () => {
    setShowForm(false);
    setEditingLog(null);
  };

  // ─────────────────────────────────────────────────────────────────────────
  return (
    <div className="w-full px-6 py-6 space-y-6">

      {/* ── Page Header ──────────────────────────────────────────────────────── */}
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
            onClick={() => { setEditingLog(null); setShowForm(true); }}
            className="flex items-center justify-center gap-2 px-5 py-2.5 bg-emerald-600 text-white hover:bg-emerald-700 rounded-xl text-sm font-bold transition-colors shadow-sm shrink-0 w-full sm:w-auto"
          >
            <Plus size={16} />
            Ghi nhật ký
          </button>
        </div>
      </div>

      {/* ── Toast ────────────────────────────────────────────────────────────── */}
      {successMsg && (
        <div className="bg-emerald-50 text-emerald-700 p-4 rounded-xl border border-emerald-200 flex items-center gap-2 font-semibold text-sm">
          <span>✓</span> {successMsg}
        </div>
      )}

      {/* ── API error banner ─────────────────────────────────────────────────── */}
      {apiError && (
        <div className="bg-red-50 text-red-600 p-4 rounded-xl border border-red-100 flex items-center gap-2 text-sm">
          <AlertCircle size={18} className="shrink-0" />
          <span>{apiError}</span>
        </div>
      )}

      {/* ── Main content ─────────────────────────────────────────────────────── */}
      <div className={`flex flex-col ${showForm ? 'xl:flex-row' : ''} gap-6 items-start`}>

        {/* ── Left: Filter + Table ─────────────────────────────────────────────── */}
        <div className="flex-1 min-w-0 w-full space-y-4">

          {/* Filter bar */}
          <div data-date-filters className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4">
            <div className="flex flex-col sm:flex-row sm:flex-wrap gap-3 items-end">

              {/* Khu canh tác */}
              <div className="flex flex-col gap-1 w-full sm:min-w-[160px] sm:w-auto">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wide">Khu canh tác</label>
                <div className="relative">
                  <select
                    id="filter-area"
                    value={pendingAreaId}
                    onChange={(e) => setPendingAreaId(e.target.value)}
                    disabled={isLoadingAreas}
                    className="w-full appearance-none px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-emerald-500 pr-7 disabled:opacity-60 min-h-[44px]"
                  >
                    {areas.length === 0 ? (
                      <option value="">Không có khu canh tác</option>
                    ) : (
                      <option value="">Tất cả khu canh tác</option>
                    )}
                    {areas.map((a) => {
                      const id = a.id || a._id;
                      return <option key={id} value={id}>{a.name}</option>;
                    })}
                  </select>
                  <ChevronDown size={13} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                </div>
              </div>

              {/* Loại hoạt động */}
              <div className="flex flex-col gap-1 w-full sm:min-w-[180px] sm:w-auto">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wide">Loại hoạt động</label>
                <div className="relative">
                  <select
                    id="filter-type"
                    value={pendingType}
                    onChange={(e) => setPendingType(e.target.value)}
                    className="w-full appearance-none px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-emerald-500 pr-7 min-h-[44px]"
                  >
                    {ACTIVITY_TYPES_FILTER.map((t) => (
                      <option key={t.value} value={t.value}>{t.label}</option>
                    ))}
                  </select>
                  <ChevronDown size={13} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                </div>
              </div>

              {/* Từ ngày */}
              <div className="flex flex-col gap-1 w-full sm:w-auto">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wide">Từ ngày</label>
                <DateInput
                  id="filter-from"
                  value={pendingFrom}
                  onChange={(e) => setPendingFrom(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-emerald-500 min-h-[44px]"
                />
              </div>

              {/* Đến ngày */}
              <div className="flex flex-col gap-1 w-full sm:w-auto">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wide">Đến ngày</label>
                <DateInput
                  id="filter-to"
                  value={pendingTo}
                  onChange={(e) => setPendingTo(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-emerald-500 min-h-[44px]"
                />
              </div>

              {/* Nút Lọc */}
              <button
                id="filter-apply-btn"
                onClick={handleApplyFilter}
                disabled={isLoadingLogs}
                className="flex justify-center items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-xl text-sm font-bold hover:bg-emerald-700 transition-colors shadow-sm disabled:opacity-60 w-full sm:w-auto min-h-[44px]"
              >
                <Filter size={14} />
                Lọc
              </button>

              {/* Nút Xóa lọc */}
              {isFiltered && (
                <button
                  onClick={handleClearFilters}
                  className="px-3 py-2 text-xs font-semibold text-slate-500 hover:text-slate-700 border border-slate-200 rounded-xl hover:bg-slate-50 transition w-full sm:w-auto min-h-[44px]"
                >
                  Xóa lọc
                </button>
              )}
            </div>
          </div>

          {/* Table card */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center">
              <div>
                <h2 className="text-base font-extrabold text-slate-900">Danh sách nhật ký</h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  {isLoadingLogs ? 'Đang tải...' : `${logs.length} bản ghi`}
                </p>
              </div>
              {isLoadingLogs && (
                <Loader2 size={18} className="text-emerald-500 animate-spin" />
              )}
            </div>

            {/* Loading skeleton */}
            {isLoadingLogs && (
              <div className="p-8 space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-10 bg-slate-100 rounded-xl animate-pulse" />
                ))}
              </div>
            )}

            {/* Empty state — no areas */}
            {!isLoadingLogs && !isLoadingAreas && areas.length === 0 && !apiError && (
              <div className="py-14 px-6 text-center">
                <BookOpen size={40} className="mx-auto text-slate-200 mb-3" />
                <p className="font-semibold text-slate-600 mb-1">Chưa có khu canh tác nào</p>
                <p className="text-sm text-slate-400">Hãy tạo khu canh tác trước để bắt đầu ghi nhật ký.</p>
              </div>
            )}

            {/* Empty state — has area but no logs */}
            {!isLoadingLogs && areas.length > 0 && logs.length === 0 && !apiError && (
              <div className="py-14 px-6 text-center">
                <BookOpen size={40} className="mx-auto text-slate-200 mb-3" />
                <p className="font-semibold text-slate-600 mb-1">Chưa có nhật ký canh tác nào</p>
                <p className="text-sm text-slate-400">Hãy ghi nhật ký đầu tiên để theo dõi quá trình chăm sóc cây trồng.</p>
              </div>
            )}

            {/* Table */}
            {!isLoadingLogs && logs.length > 0 && (
              <FarmingLogTable
                logs={logs}
                onEdit={handleEdit}
                onDelete={handleDelete}
              />
            )}
          </div>
        </div>

        {/* ── Right: Form panel ──────────────────────────────────────────────── */}
        {showForm && (
          <div className="w-full xl:w-[400px] shrink-0">
            <FarmingLogForm
              areas={areas}
              defaultAreaId={selectedAreaId}
              editingLog={editingLog}
              onCancel={handleCancelForm}
              onSave={handleSave}
            />
          </div>
        )}
      </div>
    </div>
  );
}
