import { useState, useEffect, useMemo, useCallback } from 'react';
import { Plus, BookOpen, AlertCircle, Search } from 'lucide-react';
import apiClient from '../../services/apiClient';
import { deleteErrorMessage, isStaleDelete } from '../../utils/recordConflict';
import { useLedgerRequestScope } from '../../hooks/useLedgerRequestScope';
import CultivationPagination from '../cultivation/CultivationPagination';
import { ACTIVITY_LABELS } from '../../utils/labels';
import { formatRecordTime } from '../../utils/formatUtils';
import FarmingLogTable from './FarmingLogTable';
import FarmingLogForm from './FarmingLogForm';

const PER_PAGE = 10;
const FIRST_VIEW = { page: 1, activityType: '', keyword: '' };
const EMPTY_LIST = { items: [], totalItems: 0, totalPages: 0 };

export default function FarmingLogListSection({ area }) {
  const areaId = area?.id || area?._id;
  const scope = useLedgerRequestScope('area-logs:' + areaId);
  const [viewKey, setViewKey] = useState(scope.key);
  const [view, setView] = useState(FIRST_VIEW);
  const [keywordInput, setKeywordInput] = useState('');
  const [list, setList] = useState(EMPTY_LIST);
  const [isLoading, setIsLoading] = useState(true);
  const [apiError, setApiError] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [editingLog, setEditingLog] = useState(null);

  // Another area or session starts from a clean view.
  if (viewKey !== scope.key) {
    setViewKey(scope.key);
    setView(FIRST_VIEW);
    setKeywordInput('');
    setList(EMPTY_LIST);
    setIsLoading(true);
    setApiError(null);
    setShowForm(false);
    setEditingLog(null);
  }

  const fetchLogs = useCallback(async () => {
    if (!areaId) return;
    const request = scope.begin('read');
    setIsLoading(true);
    setApiError(null);
    try {
      const response = await apiClient.get(`/cultivation-areas/${areaId}/farming-logs`, {
        params: {
          page: view.page,
          limit: PER_PAGE,
          activityType: view.activityType || undefined,
          keyword: view.keyword || undefined,
        },
      });
      if (!scope.current(request)) return;
      const { items, pagination } = response.data?.data ?? {};
      if (!Array.isArray(items)) throw new Error('Invalid farming log list');
      const { totalItems = items.length, totalPages = 1 } = pagination ?? {};
      const lastPage = Math.max(1, totalPages);
      if (view.page > lastPage) {
        // The records of this page are gone: move to the last page that exists.
        setView(current => ({ ...current, page: lastPage }));
        return;
      }
      setList({ items, totalItems, totalPages });
      setIsLoading(false);
    } catch {
      if (!scope.current(request)) return;
      setApiError('Không thể tải nhật ký canh tác. Vui lòng thử lại.');
      setIsLoading(false);
    }
  }, [areaId, scope, view]);

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => { if (!cancelled) void fetchLogs(); });
    return () => { cancelled = true; };
  }, [fetchLogs]);

  useEffect(() => {
    const keyword = keywordInput.trim();
    if (keyword === view.keyword) return;
    const timer = setTimeout(() => setView(current => ({ ...current, keyword, page: 1 })), 300);
    return () => clearTimeout(timer);
  }, [keywordInput, view.keyword]);

  const clearFilters = () => {
    setKeywordInput('');
    setView(FIRST_VIEW);
  };

  const handleAddNew = () => {
    setEditingLog(null);
    setShowForm(true);
  };

  const handleEdit = (logRaw) => {
    setEditingLog(logRaw._raw || logRaw);
    setShowForm(true);
  };

  const handleDelete = async (logRaw) => {
    const rawData = logRaw._raw || logRaw;
    if (!window.confirm('Bạn có chắc muốn xóa nhật ký này?')) return;
    const request = scope.begin('archive:' + (rawData._id || rawData.id));
    try {
      await apiClient.patch(`/cultivation-areas/${areaId}/farming-logs/${rawData._id || rawData.id}/archive`, { version: rawData.version });
      // A new view object reloads whichever page is open when the deletion completes.
      if (scope.current(request)) setView(current => ({ ...current }));
    } catch (error) {
      if (!scope.current(request)) return;
      if (isStaleDelete(error)) setView(current => ({ ...current }));
      alert(deleteErrorMessage(error, 'Xóa nhật ký thất bại.'));
    }
  };

  const handleSaveForm = () => {
    setShowForm(false);
    // A new record is shown from the first page; an edited one keeps the current page.
    setView(current => ({ ...current, page: editingLog ? current.page : 1 }));
    setEditingLog(null);
  };

  const handleCancelForm = () => {
    setShowForm(false);
    setEditingLog(null);
  };

  // Map to format that FarmingLogTable expects
  const formattedLogs = useMemo(() => {
    return list.items.map(log => {
      const d = new Date(log.activityDate);
      return {
        id: log.id || log._id,
        date: d.toLocaleDateString('vi-VN'),
        time: formatRecordTime(log.activityDate),
        area: area.name,
        activityType: ACTIVITY_LABELS[log.activityType] || 'Khác',
        content: log.content,
        performer: log.performer || '---',
        imageCount: log.images?.length || 0,
        _raw: log,
      };
    });
  }, [list.items, area.name]);

  const hasFilter = Boolean(view.activityType || view.keyword);

  return (
    <div className="mt-12 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900 flex items-center gap-2">
            <BookOpen className="text-emerald-500" /> Nhật ký canh tác
          </h2>
          <p className="text-slate-500 text-sm mt-1">Theo dõi các hoạt động chăm sóc cây trồng hằng ngày.</p>
        </div>
        {!showForm && (
          <button
            onClick={handleAddNew}
            className="flex items-center justify-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-bold transition-colors shadow-sm"
          >
            <Plus size={16} /> Thêm nhật ký
          </button>
        )}
      </div>

      {showForm && (
        <div className="bg-slate-50 p-6 rounded-2xl border border-slate-200 shadow-inner mb-6 relative">
          <FarmingLogForm 
            areas={[{id: areaId, name: area.name}]}
            defaultAreaId={areaId}
            editingLog={editingLog}
            onSave={handleSaveForm}
            onCancel={handleCancelForm}
          />
        </div>
      )}

      {!showForm && (
        <>
          <div className="flex flex-col sm:flex-row gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200">
            <div className="relative flex-1">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                aria-label="Tìm nhật ký"
                placeholder="Tìm theo nội dung, người thực hiện..."
                value={keywordInput}
                onChange={e => setKeywordInput(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
              />
            </div>
            <select
              aria-label="Loại hoạt động"
              value={view.activityType}
              onChange={e => setView(current => ({ ...current, activityType: e.target.value, page: 1 }))}
              className="px-4 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
            >
              <option value="">Tất cả hoạt động</option>
              {Object.entries(ACTIVITY_LABELS).map(([code, label]) => <option key={code} value={code}>{label}</option>)}
            </select>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            {isLoading ? (
              <div role="status" className="flex justify-center items-center py-12 text-slate-400">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600"></div>
                <span className="ml-3">Đang tải nhật ký...</span>
              </div>
            ) : apiError ? (
              <div role="alert" className="bg-red-50 text-red-600 p-4 rounded-xl border border-red-100 flex flex-wrap items-center justify-center gap-x-3 gap-y-2 text-sm font-medium">
                <span className="flex items-center"><AlertCircle className="mr-2 shrink-0" size={16} /> {apiError}</span>
                <button type="button" onClick={fetchLogs} className="underline">Thử lại</button>
              </div>
            ) : list.items.length === 0 && hasFilter ? (
              <div className="py-14 px-4 text-center text-slate-500 text-sm">
                <p>Không có nhật ký phù hợp với bộ lọc.</p>
                <button type="button" onClick={clearFilters} className="mt-2 font-bold text-emerald-700 underline">Xóa bộ lọc</button>
              </div>
            ) : (
              <FarmingLogTable
                logs={formattedLogs}
                onEdit={handleEdit}
                onDelete={handleDelete}
              />
            )}
          </div>

          {!apiError && list.totalItems > 0 && (
            <CultivationPagination
              total={list.totalItems}
              page={view.page}
              perPage={PER_PAGE}
              totalPages={list.totalPages}
              itemLabel="nhật ký"
              onPageChange={page => setView(current => ({ ...current, page }))}
            />
          )}
        </>
      )}
    </div>
  );
}
