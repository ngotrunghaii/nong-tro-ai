import { useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useLedgerRequestScope } from '../hooks/useLedgerRequestScope';
import DateInput from '../components/ui/DateInput';
import { reportDateInputValidity } from '../utils/dateInput';
import React, {useState, useEffect, useCallback, useRef, useLayoutEffect } from 'react';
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
export default function FarmingLogsPageRoute() {
 const { sessionRevision, user } = useAuth();
 const location = useLocation();
 const resumeType = location.state?.draftUserId === String(user?.id || user?._id || '') ? location.state?.draftType : null;
 return <FarmingLogsPage key={sessionRevision + '|' + location.key} resumeType={resumeType} />;
}

function FarmingLogsPage({ resumeType }) {
  const scope = useLedgerRequestScope();
  const viewRef = useRef('');
  const [logPage, setLogPage] = useState(1);
  // ── Data state ────────────────────────────────────────────────────────────
  const [areas, setAreas]               = useState([]);
  const [selectedAreaId, setSelectedAreaId] = useState('');
  const [logs, setLogs]                 = useState([]);
  const [isLoadingAreas, setIsLoadingAreas] = useState(true);
  const [isLoadingLogs, setIsLoadingLogs]   = useState(false);
  const [apiError, setApiError]         = useState('');

  // ── UI state ──────────────────────────────────────────────────────────────
  const [showForm, setShowForm]         = useState(resumeType === 'FARMING_LOG');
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
  useLayoutEffect(() => { viewRef.current = [selectedAreaId, filterType, filterFrom, filterTo].join('|'); }, [selectedAreaId, filterType, filterFrom, filterTo]);
  const showToast = msg => { const request=scope.begin('toast');setSuccessMsg(msg);scope.delay(request,()=>setSuccessMsg(''),3500); };
  useEffect(() => {
   const request=scope.begin('areas');
   (async()=>{try{const items=[];let page=1;while(true){const r=await apiClient.get('/cultivation-areas',{params:{page,limit:50}});if(!scope.current(request))return;items.push(...(r.data?.data?.items||[]));const p=r.data?.data?.pagination;if(!p?.hasNextPage&&!(page<p?.totalPages))break;page++;}setAreas(items);}catch{if(scope.current(request))setApiError('Không thể tải khu canh tác. Vui lòng thử lại.');}finally{if(scope.current(request))setIsLoadingAreas(false);}})();
  },[scope]);
  const fetchLogs=useCallback((areaId,type,from,to)=>{
   const request=scope.begin('logs'),resource=viewRef.current;
   const current=()=>scope.current(request)&&resource===viewRef.current;
   if(!areaId&&!areas.length)return Promise.resolve();
   const readLogs=async()=>{
    const targets=areaId?areas.filter(x=>(x.id||x._id)===areaId):areas,rows=[];
    for(const area of targets){let page=1;while(true){const r=await apiClient.get('/cultivation-areas/'+(area.id||area._id)+'/farming-logs',{params:{page,limit:50,activityType:type||undefined,dateFrom:from||undefined,dateTo:to||undefined}});if(!current())return null;rows.push(...(r.data?.data?.items||[]).map(x=>mapLogToRow(x,area.name)));const p=r.data?.data?.pagination;if(!p?.hasNextPage&&!(page<p?.totalPages))break;page++;}}
    return rows.sort((a,b)=>(new Date(b._raw.activityDate).getTime()||0)-(new Date(a._raw.activityDate).getTime()||0));
   };
   return readLogs().then(rows=>{if(rows&&current())setLogs(rows);}).catch(err=>{if(current()){setApiError(err.response?.data?.message||'Kh?ng th? t?i nh?t k?. Vui l?ng th? l?i.');setLogs([]);}}).finally(()=>{if(current())setIsLoadingLogs(false);});
  },[areas,scope]);
  const resourceKey=[selectedAreaId,filterType,filterFrom,filterTo,areas.map(a=>a.id||a._id).join(',')].join('|');
  const [loadedResource,setLoadedResource]=useState(resourceKey);
  if(loadedResource!==resourceKey){setLoadedResource(resourceKey);setIsLoadingLogs(areas.length>0);setApiError('');setLogPage(1);setLogs([]);}
  useEffect(()=>{fetchLogs(selectedAreaId,filterType,filterFrom,filterTo);},[selectedAreaId,filterType,filterFrom,filterTo,fetchLogs]);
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
    const request=scope.claim('archive-'+log.id),resource=viewRef.current;if(!request)return;
    const current=()=>scope.current(request)&&resource===viewRef.current;
    try {
      const targetAreaId = log._raw.cultivationArea || selectedAreaId;
      await apiClient.patch(`/cultivation-areas/${targetAreaId}/farming-logs/${log.id}/archive`);
      if(!current())return;
      showToast('Xóa nhật ký canh tác thành công.');
      fetchLogs(selectedAreaId, filterType, filterFrom, filterTo);
    } catch (error) {
      if(!current())return;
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

          <p className="text-xs text-slate-500">{selectedAreaId ? areas.find(a => (a.id || a._id) === selectedAreaId)?.name : 'Tất cả khu canh tác'}</p>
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
              <>
              <FarmingLogTable
                logs={logs.slice((logPage - 1) * 10, logPage * 10)}
                onEdit={handleEdit}
                onDelete={handleDelete}
              />
              <nav className="flex items-center justify-between p-4 text-sm" aria-label="Log pagination">
               <button id="logs-prev" disabled={logPage<=1} onClick={()=>setLogPage(p=>p-1)}>{'Trang trước'}</button>
               <span>{'Trang '+logPage+' / '+Math.ceil(logs.length/10)+' - '+logs.length+' bản ghi'}</span>
               <button id="logs-next" disabled={logPage>=Math.ceil(logs.length/10)} onClick={()=>setLogPage(p=>p+1)}>{'Trang sau'}</button>
              </nav>
              </>
            )}
          </div>
        </div>

        {/* ── Right: Form panel ──────────────────────────────────────────────── */}
        {showForm && (
          <div className="w-full xl:w-[400px] shrink-0">
            <FarmingLogForm key={scope.sessionRevision + '|' + selectedAreaId}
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
