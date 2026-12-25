import { useLedgerRequestScope } from '../../hooks/useLedgerRequestScope';
import { useState, useEffect, useCallback } from 'react';
import { adminService } from '../../services/adminService';

import useDialogFocus from '../../hooks/useDialogFocus';

const ACTIONS = {
  USER_LOCKED: 'USER_LOCKED',
  USER_UNLOCKED: 'USER_UNLOCKED',
};

const ACTION_LABELS_MAP = {
  [ACTIONS.USER_LOCKED]: 'Khóa tài khoản',
  [ACTIONS.USER_UNLOCKED]: 'Mở khóa tài khoản',
};

const ACTION_COLORS_MAP = {
  [ACTIONS.USER_LOCKED]: 'bg-red-100 text-red-700 border-red-200',
  [ACTIONS.USER_UNLOCKED]: 'bg-green-100 text-green-700 border-green-200',
};

const TARGET_TYPE_LABELS = { User: 'Người dùng' };

export default function AdminActivities() {
  const session = useLedgerRequestScope('admin-activities');
  const [viewSession, setViewSession] = useState(session.key);
  const [page, setPage] = useState(1);
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, totalPages: 1 });
  const [filters, setFilters] = useState({ search: '', action: '', dateFrom: '', dateTo: '' });
  const [searchInput, setSearchInput] = useState('');
  const [selectedActivityId, setSelectedActivityId] = useState(null);
  const [activityDetails, setActivityDetails] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState('');
  const scope = useLedgerRequestScope(JSON.stringify(['admin-activities-list', page, filters]));
  if (viewSession !== session.key) {
    setViewSession(session.key); setActivities([]); setPage(1); setLoading(true); setError(''); setFilters({ search: '', action: '', dateFrom: '', dateTo: '' }); setSearchInput('');
    setPagination({ page: 1, limit: 20, total: 0, totalPages: 1 }); setSelectedActivityId(null); setActivityDetails(null); setDetailsLoading(false); setDetailsError('');
  }
  useEffect(() => {
    const ticket = session.capture();
    const timer = setTimeout(() => {
      if (session.current(ticket) && searchInput !== filters.search) { setLoading(true); setFilters(prev => ({ ...prev, search: searchInput })); setPage(1); }
    }, 500);
    return () => clearTimeout(timer);
  }, [searchInput, filters.search, session]);
  const fetchActivities = useCallback(() => {
    const ticket = scope.begin('list');
    return adminService.getActivities({ page, limit: 20, ...filters }).then(res => {
      if (!scope.current(ticket)) return;
      if (!res.success || !Array.isArray(res.data?.activities) || !res.data.pagination) throw new Error('Invalid admin list');
      setActivities(res.data.activities); setPagination(res.data.pagination); setError('');
    }).catch(() => { if (scope.current(ticket)) setError('Kh\u00f4ng t\u1ea3i \u0111\u01b0\u1ee3c d\u1eef li\u1ec7u qu\u1ea3n tr\u1ecb.');
    }).finally(() => { if (scope.current(ticket)) setLoading(false); });
  }, [scope, page, filters]);
  useEffect(() => { void fetchActivities(); }, [fetchActivities]);
  const handleFilterChange = (key, value) => { setLoading(true); setFilters(prev => ({ ...prev, [key]: value })); setPage(1); };
  const handlePageChange = value => { if (value >= 1 && value <= pagination.totalPages) { setLoading(true); setPage(value); } };
  const fetchActivityDetails = async id => {
    const ticket = session.begin('detail');
    setSelectedActivityId(id); setActivityDetails(null); setDetailsLoading(true); setDetailsError('');
    try {
      const res = await adminService.getActivityDetails(id);
      if (!session.current(ticket)) return;
      if (!res.success || !res.data) throw new Error('Invalid admin detail');
      setActivityDetails(res.data);
    } catch { if (session.current(ticket)) setDetailsError('Kh\u00f4ng t\u1ea3i \u0111\u01b0\u1ee3c chi ti\u1ebft.');
    } finally { if (session.current(ticket)) setDetailsLoading(false); }
  };
  const openDetails = id => { void fetchActivityDetails(id); };
  const closeDetails = () => { session.begin('detail'); setSelectedActivityId(null); setActivityDetails(null); setDetailsError('');  };

  const detailsRef = useDialogFocus(Boolean(selectedActivityId), closeDetails);

  return (
    <div className="sm:p-6 max-w-7xl mx-auto">
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Hoạt động hệ thống</h1>
          <p className="text-slate-500 text-sm mt-1">Theo dõi các thao tác quản trị quan trọng</p>
        </div>
        <button
          onClick={() => { setLoading(true); void fetchActivities(); }}
          className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 hover:text-emerald-600 transition-colors shadow-sm"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          Làm mới
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 mb-6 flex flex-wrap gap-4">
        <div className="flex-1 min-w-[200px] relative">
          <svg className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            type="text"
            placeholder="Tìm theo quản trị viên, đối tượng, nội dung..."
            aria-label="Tìm hoạt động"
            className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
        </div>
        
        <select
          className="px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 bg-white min-w-[150px]"
          aria-label="Lọc theo hành động"
          value={filters.action}
          onChange={(e) => handleFilterChange('action', e.target.value)}
        >
          <option value="">Tất cả hành động</option>
          {Object.entries(ACTION_LABELS_MAP).map(([key, label]) => (
            <option key={key} value={key}>{label}</option>
          ))}
        </select>

        <input
          type="date"
          className="px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
          value={filters.dateFrom}
          onChange={(e) => handleFilterChange('dateFrom', e.target.value)}
          title="Từ ngày"
          aria-label="Từ ngày"
        />
        <span className="self-center text-slate-400">-</span>
        <input
          type="date"
          className="px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
          value={filters.dateTo}
          onChange={(e) => handleFilterChange('dateTo', e.target.value)}
          title="Đến ngày"
          aria-label="Đến ngày"
        />
      </div>

      {/* Main Content */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-600">
            <thead className="bg-slate-50 text-slate-700 font-medium border-b border-slate-200">
              <tr>
                <th className="px-6 py-4">Thời gian</th>
                <th className="px-6 py-4">Quản trị viên</th>
                <th className="px-6 py-4">Hành động</th>
                <th className="px-6 py-4">Đối tượng</th>
                <th className="px-6 py-4">Nội dung</th>
                <th className="px-6 py-4 text-center">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan="6" className="px-6 py-8 text-center text-slate-500">
                    <div className="flex items-center justify-center gap-2">
                      <div className="w-5 h-5 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
                      Đang tải dữ liệu...
                    </div>
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan="6" className="px-6 py-8 text-center text-red-500">{error}<button type="button" onClick={() => { setLoading(true); void fetchActivities(); }} className="ml-3 shrink-0 px-3 min-h-[44px] rounded-lg border border-current font-semibold hover:bg-white/60">Thử lại</button></td>
                </tr>
              ) : activities.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-6 py-8 text-center text-slate-500">
                    Không có hoạt động nào phù hợp.
                  </td>
                </tr>
              ) : (
                activities.map(activity => (
                  <tr key={activity._id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap text-slate-500">
                      {new Date(activity.createdAt).toLocaleString('vi-VN')}
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-medium text-slate-800">{activity.actorName}</div>
                      <div className="text-xs text-slate-500">{activity.actorEmail}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2.5 py-1 text-xs font-medium rounded-full border ${ACTION_COLORS_MAP[activity.action] || 'bg-slate-100 text-slate-700 border-slate-200'}`}>
                        {ACTION_LABELS_MAP[activity.action] || activity.action}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-slate-800">{activity.targetName}</div>
                      <div className="text-xs text-slate-500">{TARGET_TYPE_LABELS[activity.targetType] || activity.targetType}</div>
                    </td>
                    <td className="px-6 py-4 max-w-[200px] truncate" title={activity.description}>
                      {activity.description}
                    </td>
                    <td className="px-6 py-4 text-center">
                      <button
                        onClick={() => openDetails(activity._id)}
                        className="text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 px-3 py-1.5 rounded-lg transition-colors inline-flex items-center gap-1"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </svg>
                        Chi tiết
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {!loading && !error && pagination.totalPages > 1 && (
          <div className="px-6 py-4 border-t border-slate-200 flex items-center justify-between">
            <p className="text-sm text-slate-500">
              Hiển thị trang <span className="font-medium text-slate-700">{pagination.page}</span> / <span className="font-medium text-slate-700">{pagination.totalPages}</span>
              {' '}(Tổng số: {pagination.total})
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => handlePageChange(pagination.page - 1)}
                disabled={pagination.page === 1}
                className="px-3 py-1 border border-slate-200 rounded text-slate-600 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-50"
              >
                Trước
              </button>
              <button
                onClick={() => handlePageChange(pagination.page + 1)}
                disabled={pagination.page === pagination.totalPages}
                className="px-3 py-1 border border-slate-200 rounded text-slate-600 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-50"
              >
                Sau
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Details Modal */}
      {selectedActivityId && (
        <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center p-4 z-50">
          <div ref={detailsRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Chi tiết hoạt động" className="bg-white rounded-xl shadow-xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h2 className="text-lg font-bold text-slate-800">Chi tiết hoạt động</h2>
              <button onClick={closeDetails} aria-label="Đóng chi tiết" className="min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-400 hover:text-slate-600 transition-colors">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto">
              {detailsLoading ? (
                <div className="flex justify-center items-center py-12">
                  <div className="w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
                </div>
              ) : detailsError ? (
                <div className="text-center py-8 text-red-500 bg-red-50 rounded-lg">{detailsError}<button type="button" onClick={() => fetchActivityDetails(selectedActivityId)} className="ml-3 shrink-0 px-3 min-h-[44px] rounded-lg border border-current font-semibold hover:bg-white/60">Thử lại</button></div>
              ) : activityDetails ? (
                <div className="space-y-6">
                  {/* Action Info */}
                  <div className="flex flex-col sm:flex-row items-start justify-between gap-3">
                    <div>
                      <span className={`px-3 py-1.5 text-sm font-semibold rounded-full border inline-block mb-3 ${ACTION_COLORS_MAP[activityDetails.action] || 'bg-slate-100 text-slate-700 border-slate-200'}`}>
                        {ACTION_LABELS_MAP[activityDetails.action] || activityDetails.action}
                      </span>
                      <p className="text-slate-600">{activityDetails.description}</p>
                    </div>
                    <div className="sm:text-right">
                      <p className="text-xs text-slate-400 uppercase tracking-wider mb-1">Thời gian</p>
                      <p className="text-slate-800 font-medium">
                        {new Date(activityDetails.createdAt).toLocaleString('vi-VN')}
                      </p>
                    </div>
                  </div>

                  <hr className="border-slate-100" />

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Actor */}
                    <div className="bg-slate-50 p-4 rounded-lg border border-slate-100">
                      <p className="text-xs text-slate-500 uppercase tracking-wider mb-3 font-semibold">Người thực hiện</p>
                      <div className="space-y-2">
                        <div>
                          <p className="text-xs text-slate-400">Họ tên</p>
                          <p className="font-medium text-slate-800">{activityDetails.actorName}</p>
                        </div>
                        <div>
                          <p className="text-xs text-slate-400">Email</p>
                          <p className="text-slate-600 break-all">{activityDetails.actorEmail}</p>
                        </div>
                      </div>
                    </div>

                    {/* Target */}
                    <div className="bg-slate-50 p-4 rounded-lg border border-slate-100">
                      <p className="text-xs text-slate-500 uppercase tracking-wider mb-3 font-semibold">Đối tượng tác động</p>
                      <div className="space-y-2">
                        <div>
                          <p className="text-xs text-slate-400">Loại đối tượng</p>
                          <p className="text-slate-600">{TARGET_TYPE_LABELS[activityDetails.targetType] || activityDetails.targetType}</p>
                        </div>
                        <div>
                          <p className="text-xs text-slate-400">Tên/Thông tin</p>
                          <p className="font-medium text-slate-800">{activityDetails.targetName}</p>
                        </div>
                        <div>
                          <p className="text-xs text-slate-400">ID</p>
                          <p className="text-xs text-slate-500 font-mono">{activityDetails.targetId}</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Context Info */}
                  <div className="space-y-3">
                    <p className="text-xs text-slate-500 uppercase tracking-wider font-semibold">Thông tin truy cập</p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="flex flex-col">
                        <span className="text-xs text-slate-400 mb-1">Địa chỉ IP</span>
                        <span className="text-sm text-slate-700 font-mono">{activityDetails.ipAddress || 'Không có'}</span>
                      </div>
                      <div className="flex flex-col">
                        <span className="text-xs text-slate-400 mb-1">Trình duyệt / thiết bị</span>
                        <span className="text-sm text-slate-700 break-all">{activityDetails.userAgent || 'Không có'}</span>
                      </div>
                    </div>
                  </div>

                  {/* Metadata */}
                  {activityDetails.metadata && Object.keys(activityDetails.metadata).length > 0 && (
                    <div className="space-y-3 pt-4 border-t border-slate-100">
                      <p className="text-xs text-slate-500 uppercase tracking-wider font-semibold">Dữ liệu bổ sung</p>
                      <div className="bg-slate-800 rounded-lg p-4 overflow-x-auto">
                        <pre className="text-xs text-emerald-400 font-mono m-0">
                          {JSON.stringify(activityDetails.metadata, null, 2)}
                        </pre>
                      </div>
                    </div>
                  )}
                </div>
              ) : null}
            </div>
            
            <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex justify-end">
              <button 
                onClick={closeDetails}
                className="px-4 py-2 bg-white border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 font-medium transition-colors"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
