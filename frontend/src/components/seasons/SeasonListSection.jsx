import { useState, useEffect, useCallback } from 'react';
import { useLedgerRequestScope } from '../../hooks/useLedgerRequestScope';
import { getHarvestUnitLabel } from '../../utils/harvestUnits';
import { Plus, Search, CalendarDays, Sprout, TrendingUp, DollarSign, Edit, Trash2, Clock, CheckCircle2 } from 'lucide-react';
import apiClient from '../../services/apiClient';
import { deleteErrorMessage, isRecordConflict } from '../../utils/recordConflict';
import { seasonStatusLabel } from '../../utils/seasonOptions';
import { cropCodeToLabel } from '../../utils/cropTypes';
import SeasonFormModal from './SeasonFormModal';
const SEASON_STATUS_COLORS = {
  planned: 'bg-blue-100 text-blue-700',
  active: 'bg-emerald-100 text-emerald-700',
  completed: 'bg-slate-100 text-slate-700',
  cancelled: 'bg-red-100 text-red-700'
};

export default function SeasonListSection({
  cultivationAreaId,
  defaultCropType
}) {
  const scope = useLedgerRequestScope('seasons:' + cultivationAreaId);
  const [viewKey, setViewKey] = useState(scope.key);
  const [seasons, setSeasons] = useState([]),
    [isLoading, setIsLoading] = useState(true),
    [apiError, setApiError] = useState(null);
  const [search, setSearch] = useState(''),
    [statusFilter, setStatusFilter] = useState('all'),
    [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    totalPages: 0,
    totalItems: 0
  });
  const [isModalOpen, setIsModalOpen] = useState(false),
    [editingSeason, setEditingSeason] = useState(null),
    [toastMsg, setToastMsg] = useState(''),
    [archiving, setArchiving] = useState(false);
  if (viewKey !== scope.key) {
    setViewKey(scope.key);
    setSeasons([]);
    setIsLoading(true);
    setApiError(null);
    setSearch('');
    setStatusFilter('all');
    setPage(1);
    setPagination({
      totalPages: 0,
      totalItems: 0
    });
    setIsModalOpen(false);
    setEditingSeason(null);
    setToastMsg('');
    setArchiving(false);
  }
  const fetchSeasons = useCallback(async () => {
    if (!cultivationAreaId) return;
    const ticket = scope.begin('read');
    setIsLoading(true);
    setApiError(null);
    try {
      const r = await apiClient.get('/cultivation-areas/' + cultivationAreaId + '/seasons', {
        params: {
          page,
          limit: 10,
          search: search.trim() || undefined,
          status: statusFilter === 'all' ? undefined : statusFilter
        }
      });
      if (!scope.current(ticket)) return;
      setSeasons(r.data?.data?.items || []);
      const info = r.data?.data?.pagination || {
        totalPages: 0,
        totalItems: 0
      };
      setPagination(info);
      if (page > 1 && page > info.totalPages) setPage(Math.max(1, info.totalPages));
    } catch (e) {
      if (scope.current(ticket)) setApiError(e.response?.data?.message || 'Kh\u00f4ng th\u1ec3 t\u1ea3i m\u00f9a v\u1ee5. Vui l\u00f2ng th\u1eed l\u1ea1i.');
    } finally {
      if (scope.current(ticket)) setIsLoading(false);
    }
  }, [cultivationAreaId, page, search, statusFilter, scope]);
  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (!cancelled) void fetchSeasons();
    });
    return () => {
      cancelled = true;
    };
  }, [fetchSeasons]);
  const handleOpenCreate = () => {
    setEditingSeason(null);
    setIsModalOpen(true);
  };
  const handleOpenEdit = season => {
    setEditingSeason(season);
    setIsModalOpen(true);
  };
  const notify = message => {
    const ticket = scope.begin('toast');
    setToastMsg(message);
    scope.delay(ticket, () => setToastMsg(''), 3000);
  };
  const handleArchive = async season => {
    const ticket = scope.claim('archive');
    if (!ticket) return;
    try {
      if (!window.confirm('L\u01b0u tr\u1eef m\u00f9a v\u1ee5 ' + season.name + '?')) return;
      setArchiving(true);
      await apiClient.patch('/cultivation-areas/' + cultivationAreaId + '/seasons/' + (season.id || season._id) + '/archive', { version: season.version });
      if (!scope.current(ticket)) return;
      notify('\u0110\u00e3 l\u01b0u tr\u1eef m\u00f9a v\u1ee5.');
      await fetchSeasons();
    } catch (e) {
      if (isRecordConflict(e) && scope.current(ticket)) {
        await fetchSeasons();
        if (scope.current(ticket)) window.alert(deleteErrorMessage(e));
      } else if (scope.current(ticket)) setApiError(e.response?.data?.message || 'Kh\u00f4ng th\u1ec3 l\u01b0u tr\u1eef m\u00f9a v\u1ee5. Vui l\u00f2ng th\u1eed l\u1ea1i.');
    } finally {
      if (scope.current(ticket)) {
        setArchiving(false);
        scope.release(ticket);
      }
    }
  };
  const filteredSeasons = seasons;
  const isFiltered = Boolean(search.trim()) || statusFilter !== 'all';
  return <div className="mt-12 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900">Mùa vụ canh tác</h2>
          <p className="text-slate-500 text-sm mt-1">Quản lý từng vụ trồng, thời gian, mục tiêu và ngân sách.</p>
        </div>
        <button onClick={handleOpenCreate} className="flex items-center justify-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-bold transition-colors shadow-sm cursor-pointer">
          <Plus size={16} /> Thêm mùa vụ
        </button>
      </div>

      {toastMsg && <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-xl text-xs font-bold flex items-center gap-2">
          <CheckCircle2 size={15} /> {toastMsg}
        </div>}

      <div className="flex flex-col sm:flex-row gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input type="text" placeholder="Tìm theo tên hoặc mã vụ..." value={search} onChange={e => {
          setSearch(e.target.value);
          setPage(1);
        }} className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500" />
        </div>
        <select value={statusFilter} onChange={e => {
        setStatusFilter(e.target.value);
        setPage(1);
      }} className="px-4 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500">
          <option value="all">Tất cả trạng thái</option>
          <option value="planned">Đang kế hoạch</option>
          <option value="active">Đang thực hiện</option>
          <option value="completed">Đã hoàn thành</option>
          <option value="cancelled">Đã hủy</option>
        </select>
      </div>

      {isLoading ? <div className="flex justify-center items-center py-12 text-slate-400">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600"></div>
          <span className="ml-3">Đang tải danh sách mùa vụ...</span>
        </div> : apiError ? <div className="bg-red-50 text-red-600 p-4 rounded-xl border border-red-100 flex items-center justify-center text-sm font-medium">
          {apiError}<button type="button" onClick={fetchSeasons} className="ml-3 underline">Thử lại</button>
        </div> : filteredSeasons.length > 0 ? <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredSeasons.map(season => {
        const start = new Date(season.startDate);
        const end = new Date(season.expectedEndDate);
        const diffDays = Math.ceil((end - start) / (1000 * 60 * 60 * 24));
        return <div key={season.id || season._id} className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow flex flex-col overflow-hidden">
                <div className="p-5 flex-1">
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <h3 className="font-bold text-slate-900 truncate">{season.name}</h3>
                      {season.seasonCode && <p className="text-xs text-slate-500 font-mono mt-0.5">{season.seasonCode}</p>}
                    </div>
                    <span className={`shrink-0 inline-flex items-center text-[10px] font-bold px-2.5 py-1 rounded-full ${SEASON_STATUS_COLORS[season.status] || 'bg-slate-100 text-slate-700'}`}>
                      {seasonStatusLabel(season.status)}
                    </span>
                  </div>
                  
                  <div className="space-y-3 mt-4 text-sm">
                    <div className="flex items-center gap-2 text-slate-600">
                      <Sprout size={14} className="text-emerald-500 shrink-0" />
                      <span>{cropCodeToLabel(season.cropType)}</span>
                    </div>
                    <div className="flex items-center gap-2 text-slate-600">
                      <CalendarDays size={14} className="text-blue-500 shrink-0" />
                      <span>
                        {start.toLocaleDateString('vi-VN')} 
                        {' - '} 
                        {end.toLocaleDateString('vi-VN')}
                      </span>
                    </div>
                    {diffDays > 0 && <div className="flex items-center gap-2 text-slate-600">
                        <Clock size={14} className="text-indigo-400 shrink-0" />
                        <span>Khoảng thời gian: {diffDays} ngày</span>
                      </div>}
                    {season.expectedYield !== null && season.expectedYield !== undefined && <div className="flex items-center gap-2 text-slate-600">
                        <TrendingUp size={14} className="text-amber-500 shrink-0" />
                        <span>Dự kiến: {season.expectedYield} {getHarvestUnitLabel(season.yieldUnit)}</span>
                      </div>}
                    {season.estimatedBudget !== null && season.estimatedBudget !== undefined && season.estimatedBudget > 0 && <div className="flex items-center gap-2 text-slate-600">
                        <DollarSign size={14} className="text-purple-500 shrink-0" />
                        <span>Ngân sách: {season.estimatedBudget.toLocaleString()} đ</span>
                      </div>}
                  </div>
                </div>
                
                {/* Action buttons */}
                <div className="flex items-center gap-2 p-4 pt-0 mt-auto border-t border-slate-100 bg-slate-50">
                  <button onClick={() => handleOpenEdit(season)} className="mt-4 flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold text-blue-700 bg-blue-100/50 hover:bg-blue-100 border border-blue-200 transition-colors cursor-pointer">
                    <Edit size={14} /> Sửa
                  </button>
                  <button disabled={archiving} onClick={() => handleArchive(season)} className="mt-4 flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold text-slate-700 bg-slate-200/50 hover:bg-slate-200 border border-slate-300 transition-colors cursor-pointer">
                    <Trash2 size={14} /> Lưu trữ
                  </button>
                </div>
              </div>;
      })}
        </div> : <div className="bg-white rounded-2xl border-2 border-dashed border-slate-200 py-16 flex flex-col items-center text-center px-6">
          <div className="w-16 h-16 bg-emerald-50 rounded-full flex items-center justify-center mb-4 text-emerald-500">
            <Sprout size={32} />
          </div>
          <h3 className="text-lg font-bold text-slate-800 mb-2">{isFiltered ? 'Không tìm thấy mùa vụ phù hợp' : 'Chưa có mùa vụ nào'}</h3>
          <p className="text-slate-500 text-sm max-w-sm mb-6">
            {isFiltered ? 'Không có mùa vụ nào phù hợp với bộ lọc hiện tại.' : 'Hãy tạo mùa vụ đầu tiên để bắt đầu quản lý canh tác cho khu này.'}
          </p>
          {isFiltered ? <button type="button" onClick={() => {
          setSearch('');
          setStatusFilter('all');
          setPage(1);
        }} className="px-5 py-2.5 min-h-[44px] bg-slate-100 text-slate-700 hover:bg-slate-200 rounded-xl text-sm font-bold transition-colors cursor-pointer">
            Xóa bộ lọc
          </button> : <button onClick={handleOpenCreate} className="px-5 py-2.5 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded-xl text-sm font-bold transition-colors cursor-pointer">
            + Tạo mùa vụ
          </button>}
        </div>}

      <div className="flex items-center justify-end gap-3 text-sm">
        <span>{pagination.totalItems} mùa vụ</span>
        <button type="button" disabled={isLoading || page <= 1} onClick={() => setPage(p => p - 1)}>Trang trước</button>
        <span>{page}/{Math.max(1, pagination.totalPages)}</span>
        <button type="button" disabled={isLoading || page >= pagination.totalPages} onClick={() => setPage(p => p + 1)}>Trang sau</button>
      </div>
      {/* Season Modal */}
      <SeasonFormModal key={scope.key + '|' + isModalOpen + '|' + (editingSeason?.id || editingSeason?._id || 'new')} isOpen={isModalOpen} onClose={() => {
      setIsModalOpen(false);
      setEditingSeason(null);
    }} onUnconfirmedClose={fetchSeasons} cultivationAreaId={cultivationAreaId} defaultCropType={defaultCropType} editingSeason={editingSeason} onSuccess={() => {
      notify('\u0110\u00e3 l\u01b0u m\u00f9a v\u1ee5.');
      void fetchSeasons();
    }} />
    </div>;
}
