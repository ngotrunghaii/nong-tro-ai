import { useLedgerRequestScope } from '../../hooks/useLedgerRequestScope';
import { useState, useEffect, useCallback } from 'react';
import { 
  Users, Search, Filter, Eye, Lock, Unlock, 
  ChevronLeft, ChevronRight, X, AlertTriangle, Shield, CheckCircle, AlertCircle, UserCheck
} from 'lucide-react';
import { adminService } from '../../services/adminService';
import { useAuth } from '../../contexts/AuthContext';
import useDialogFocus from '../../hooks/useDialogFocus';

export default function AdminUsers() {
  const { user: currentUser } = useAuth();
  const session = useLedgerRequestScope('admin-users');
  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [page, setPage] = useState(1);
  const [refresh, setRefresh] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filters, setFilters] = useState({ search: '', status: '', role: '' });
  const [searchInput, setSearchInput] = useState('');
  const [selectedUser, setSelectedUser] = useState(null);
  const [detailsModalOpen, setDetailsModalOpen] = useState(false);
  const [userDetailsLoading, setUserDetailsLoading] = useState(false);
  const [userDetailsData, setUserDetailsData] = useState(null);
  const [detailsError, setDetailsError] = useState('');
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [actionUser, setActionUser] = useState(null);
  const [actionType, setActionType] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState('');
  const [viewSession, setViewSession] = useState(session.key);
  const scope = useLedgerRequestScope(JSON.stringify(['admin-users-list', page, filters, refresh]));
  if (viewSession !== session.key) {
    setViewSession(session.key); setUsers([]); setPagination({ page: 1, limit: 10, total: 0, totalPages: 1 });
    setPage(1); setRefresh(0); setLoading(true); setError(null); setFilters({ search: '', status: '', role: '' }); setSearchInput('');
    setSelectedUser(null); setDetailsModalOpen(false); setUserDetailsLoading(false); setUserDetailsData(null); setDetailsError('');
    setConfirmModalOpen(false); setActionUser(null); setActionType(''); setActionLoading(false); setActionError('');
  }
  const fetchUsers = useCallback(() => {
    const ticket = scope.begin('list');
    return adminService.getUsers({ page, limit: 10, ...filters }).then(res => {
      if (!scope.current(ticket)) return;
      if (!res.success || !Array.isArray(res.data?.users) || !res.data.pagination) throw new Error('Invalid admin response');
      setUsers(res.data.users); setPagination(res.data.pagination); setError(null);
    }).catch(() => { if (scope.current(ticket)) setError('Kh\u00f4ng t\u1ea3i \u0111\u01b0\u1ee3c danh s\u00e1ch ng\u01b0\u1eddi d\u00f9ng.');
    }).finally(() => { if (scope.current(ticket)) setLoading(false); });
  }, [scope, page, filters]);
  useEffect(() => { void fetchUsers(); }, [fetchUsers]);
  const handleSearch = e => { e.preventDefault(); setLoading(true); setError(null); setFilters(prev => ({ ...prev, search: searchInput.trim() })); setPage(1); setRefresh(v => v + 1); };
  const handleFilterChange = (key, value) => { setLoading(true); setError(null); setFilters(prev => ({ ...prev, [key]: value })); setPage(1); };
  const handlePageChange = value => { if (value >= 1 && value <= pagination.totalPages) { setLoading(true); setError(null); setPage(value); } };
  const openDetails = async user => {
    const ticket = session.begin('detail');
    setSelectedUser(user); setDetailsModalOpen(true); setUserDetailsLoading(true); setUserDetailsData(null); setDetailsError('');
    try {
      const res = await adminService.getUserDetails(user._id);
      if (!session.current(ticket)) return;
      if (!res.success || !res.data?.stats) throw new Error('Invalid admin detail');
      setUserDetailsData(res.data);
    } catch { if (session.current(ticket)) setDetailsError('Kh\u00f4ng t\u1ea3i \u0111\u01b0\u1ee3c chi ti\u1ebft ng\u01b0\u1eddi d\u00f9ng.');
    } finally { if (session.current(ticket)) setUserDetailsLoading(false); }
  };
  const closeDetails = () => { session.begin('detail'); setDetailsModalOpen(false); setSelectedUser(null); setUserDetailsData(null); setDetailsError(''); };
  const confirmAction = (user, type) => { setActionUser(user); setActionType(type); setActionError(''); setConfirmModalOpen(true); };
  const executeAction = async () => {
    if (!actionUser) return;
    const ticket = session.claim('action'); if (!ticket) return;
    setActionLoading(true); setActionError('');
    try {
      const res = await adminService.updateUserStatus(actionUser._id, actionType === 'unlock');
      if (!session.current(ticket)) return;
      if (!res.success || String(res.data?.id) !== String(actionUser._id)) throw new Error('Invalid status result');
      setConfirmModalOpen(false); setActionUser(null); setLoading(true); setRefresh(value => value + 1);
    } catch { if (session.current(ticket)) setActionError('Ch\u01b0a x\u00e1c nh\u1eadn c\u1eadp nh\u1eadt. Vui l\u00f2ng t\u1ea3i l\u1ea1i \u0111\u1ec3 ki\u1ec3m tra ho\u1eb7c th\u1eed l\u1ea1i.');
    } finally { if (session.current(ticket)) { setActionLoading(false); session.release(ticket); } }
  };

  const detailsRef = useDialogFocus(detailsModalOpen && Boolean(selectedUser), closeDetails);
  const confirmRef = useDialogFocus(confirmModalOpen && Boolean(actionUser), () => { if (!actionLoading) setConfirmModalOpen(false); });

  return (
    <div className="sm:p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-800 flex items-center">
          <Users className="mr-2 text-emerald-600" />
          Quản lý người dùng
        </h1>
        <p className="text-slate-500 mt-1">Quản lý tài khoản và trạng thái hoạt động.</p>
      </div>

      {/* Filters & Search */}
      <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 flex flex-col md:flex-row gap-4 justify-between items-center">
        <form onSubmit={handleSearch} className="relative w-full md:w-96">
          <input
            type="text"
            placeholder="Tìm theo tên hoặc email..."
            aria-label="Tìm người dùng theo tên hoặc email"
            className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
          <Search className="absolute left-3 top-2.5 text-slate-400" size={20} />
          <button type="submit" className="hidden">Tìm</button>
        </form>

        <div className="flex flex-wrap lg:flex-nowrap gap-3 w-full md:w-auto">
          <div className="flex items-center gap-2">
            <Filter size={18} className="text-slate-400" />
            <select
              aria-label="Lọc theo trạng thái"
              className="border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
              value={filters.status}
              onChange={(e) => handleFilterChange('status', e.target.value)}
            >
              <option value="">Tất cả trạng thái</option>
              <option value="active">Hoạt động</option>
              <option value="locked">Bị khóa</option>
            </select>
          </div>
          <div className="flex items-center gap-2">
            <Shield size={18} className="text-slate-400" />
            <select
              aria-label="Lọc theo vai trò"
              className="border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
              value={filters.role}
              onChange={(e) => handleFilterChange('role', e.target.value)}
            >
              <option value="">Tất cả vai trò</option>
              <option value="farmer">Nông dân</option>
              <option value="admin">Quản trị viên</option>
            </select>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden">
        {error ? (
          <div className="p-8 text-center text-red-500">
            <AlertCircle className="mx-auto mb-2" size={32} />
            <p>{error}</p><button type="button" onClick={() => { setLoading(true); void fetchUsers(); }} className="ml-3 shrink-0 px-3 min-h-[44px] rounded-lg border border-current font-semibold hover:bg-white/60">Thử lại</button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-medium">
                  <th className="p-4">Họ tên</th>
                  <th className="p-4">Email</th>
                  <th className="p-4">Vai trò</th>
                  <th className="p-4">Khu CT</th>
                  <th className="p-4">Trạng thái</th>
                  <th className="p-4">Ngày đăng ký</th>
                  <th className="p-4 text-center">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {loading ? (
                  <tr>
                    <td colSpan="7" className="p-8 text-center text-slate-500">Đang tải dữ liệu...</td>
                  </tr>
                ) : users.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="p-8 text-center text-slate-500">Không tìm thấy người dùng nào.</td>
                  </tr>
                ) : (
                  users.map(user => (
                    <tr key={user._id} className="hover:bg-slate-50 transition-colors">
                      <td className="p-4 font-medium text-slate-800">{user.fullName}</td>
                      <td className="p-4 text-slate-500">{user.email}</td>
                      <td className="p-4">
                        <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                          user.role === 'admin' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'
                        }`}>
                          {user.role === 'admin' ? 'Quản trị viên' : 'Nông dân'}
                        </span>
                      </td>
                      <td className="p-4 text-slate-500 text-center">{user.cultivationAreaCount || 0}</td>
                      <td className="p-4">
                        <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                          user.isActive !== false ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'
                        }`}>
                          {user.isActive !== false ? 'Hoạt động' : 'Bị khóa'}
                        </span>
                      </td>
                      <td className="p-4 text-slate-500">
                        {new Date(user.createdAt).toLocaleDateString('vi-VN')}
                      </td>
                      <td className="p-4 flex justify-center gap-2">
                        <button
                          onClick={() => openDetails(user)}
                          className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          title="Xem chi tiết"
                          aria-label={`Xem chi tiết ${user.fullName}`}
                        >
                          <Eye size={18} />
                        </button>
                        
                        {user.role !== 'admin' && currentUser?._id !== user._id && (
                          user.isActive !== false ? (
                            <button
                              onClick={() => confirmAction(user, 'lock')}
                              className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                              title="Khóa tài khoản"
                              aria-label={`Khóa tài khoản ${user.fullName}`}
                            >
                              <Lock size={18} />
                            </button>
                          ) : (
                            <button
                              onClick={() => confirmAction(user, 'unlock')}
                              className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                              title="Mở khóa tài khoản"
                              aria-label={`Mở khóa tài khoản ${user.fullName}`}
                            >
                              <Unlock size={18} />
                            </button>
                          )
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
        
        {/* Pagination */}
        {!loading && !error && users.length > 0 && (
          <div className="p-4 border-t border-slate-100 flex flex-wrap gap-3 items-center justify-between text-sm text-slate-500">
            <div>
              Hiển thị từ {(pagination.page - 1) * pagination.limit + 1} đến {Math.min(pagination.page * pagination.limit, pagination.total)} trong tổng số {pagination.total} người dùng
            </div>
            <div className="flex gap-1">
              <button
                aria-label="Trang trước"
                disabled={pagination.page <= 1}
                onClick={() => handlePageChange(pagination.page - 1)}
                className="p-1 rounded hover:bg-slate-100 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <ChevronLeft size={20} />
              </button>
              <span className="px-3 py-1 bg-slate-100 rounded font-medium text-slate-700">
                Trang {pagination.page} / {pagination.totalPages}
              </span>
              <button
                aria-label="Trang sau"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => handlePageChange(pagination.page + 1)}
                className="p-1 rounded hover:bg-slate-100 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <ChevronRight size={20} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Details Modal */}
      {detailsModalOpen && selectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div ref={detailsRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Chi tiết người dùng" className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h2 className="text-lg font-bold text-slate-800 flex items-center">
                <UserCheck className="mr-2 text-emerald-600" />
                Chi tiết người dùng
              </h2>
              <button onClick={closeDetails} aria-label="Đóng chi tiết" className="min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-400 hover:text-slate-600 p-1">
                <X size={20} />
              </button>
            </div>
            <div className="p-6 overflow-y-auto">
              {userDetailsLoading ? (
                <div className="flex justify-center p-8 text-slate-500">Đang tải dữ liệu...</div>
              ) : detailsError ? (<div role="alert">{detailsError}<button type="button" onClick={() => openDetails(selectedUser)} className="ml-3 shrink-0 px-3 min-h-[44px] rounded-lg border border-current font-semibold hover:bg-white/60">Thử lại</button></div>) : userDetailsData ? (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-slate-50 p-4 rounded-lg">
                      <p className="text-sm text-slate-500 mb-1">Họ tên</p>
                      <p className="font-medium text-slate-800">{userDetailsData.fullName}</p>
                    </div>
                    <div className="bg-slate-50 p-4 rounded-lg">
                      <p className="text-sm text-slate-500 mb-1">Email</p>
                      <p className="font-medium text-slate-800 break-all">{userDetailsData.email}</p>
                    </div>
                    <div className="bg-slate-50 p-4 rounded-lg">
                      <p className="text-sm text-slate-500 mb-1">Số điện thoại</p>
                      <p className="font-medium text-slate-800">{userDetailsData.phone || 'Không có'}</p>
                    </div>
                    <div className="bg-slate-50 p-4 rounded-lg">
                      <p className="text-sm text-slate-500 mb-1">Ngày đăng ký</p>
                      <p className="font-medium text-slate-800">{new Date(userDetailsData.createdAt).toLocaleDateString('vi-VN')}</p>
                    </div>
                  </div>

                  <div className="border-t border-slate-100 pt-6">
                    <h3 className="text-md font-bold text-slate-800 mb-4">Thống kê hoạt động</h3>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div className="border border-emerald-100 bg-emerald-50 p-4 rounded-lg text-center">
                        <p className="text-2xl font-bold text-emerald-700">{userDetailsData.stats.cultivationAreas}</p>
                        <p className="text-xs text-emerald-600 uppercase mt-1 font-medium">Khu canh tác</p>
                      </div>
                      <div className="border border-orange-100 bg-orange-50 p-4 rounded-lg text-center">
                        <p className="text-2xl font-bold text-orange-700">{userDetailsData.stats.expenses}</p>
                        <p className="text-xs text-orange-600 uppercase mt-1 font-medium">Chi phí</p>
                      </div>
                      <div className="border border-blue-100 bg-blue-50 p-4 rounded-lg text-center">
                        <p className="text-2xl font-bold text-blue-700">{userDetailsData.stats.harvests}</p>
                        <p className="text-xs text-blue-600 uppercase mt-1 font-medium">Thu hoạch</p>
                      </div>
                      <div className="border border-purple-100 bg-purple-50 p-4 rounded-lg text-center">
                        <p className="text-2xl font-bold text-purple-700">{userDetailsData.stats.farmingLogs}</p>
                        <p className="text-xs text-purple-600 uppercase mt-1 font-medium">Nhật ký</p>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center text-slate-500 py-4">Không thể tải thông tin.</div>
              )}
            </div>
            <div className="p-4 border-t border-slate-100 bg-slate-50 flex justify-end">
              <button onClick={closeDetails} className="px-4 py-2 bg-white border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 font-medium">
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Action Modal */}
      {confirmModalOpen && actionUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div ref={confirmRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label={actionType === 'lock' ? 'Xác nhận khóa tài khoản' : 'Xác nhận mở khóa tài khoản'} className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden">
            <div className={`p-4 border-b ${actionType === 'lock' ? 'bg-red-50 border-red-100' : 'bg-emerald-50 border-emerald-100'} flex items-center`}>
              {actionType === 'lock' ? (
                <AlertTriangle className="text-red-600 mr-2" size={24} />
              ) : (
                <CheckCircle className="text-emerald-600 mr-2" size={24} />
              )}
              <h2 className={`text-lg font-bold ${actionType === 'lock' ? 'text-red-700' : 'text-emerald-700'}`}>
                Xác nhận {actionType === 'lock' ? 'khóa' : 'mở khóa'}
              </h2>
            </div>
            <div className="p-6">{actionError && <p role="alert" className="text-red-600">{actionError}</p>}
              <p className="text-slate-700">
                Bạn có chắc chắn muốn {actionType === 'lock' ? 'khóa' : 'mở khóa'} tài khoản <strong className="break-all">{actionUser.fullName}</strong> (<span className="break-all">{actionUser.email}</span>)?
              </p>
              {actionType === 'lock' && (
                <p className="mt-3 text-sm text-red-600 bg-red-50 p-3 rounded-lg border border-red-100">
                  Tài khoản bị khóa sẽ không thể đăng nhập vào hệ thống cho đến khi được mở khóa lại.
                </p>
              )}
            </div>
            <div className="p-4 border-t border-slate-100 bg-slate-50 flex justify-end gap-3">
              <button 
                onClick={() => setConfirmModalOpen(false)} 
                className="px-4 py-2 bg-white border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 font-medium disabled:opacity-50"
                disabled={actionLoading}
              >
                Hủy
              </button>
              <button 
                onClick={executeAction}
                disabled={actionLoading}
                className={`px-4 py-2 rounded-lg font-medium text-white flex items-center disabled:opacity-70 ${
                  actionType === 'lock' ? 'bg-red-600 hover:bg-red-700' : 'bg-emerald-600 hover:bg-emerald-700'
                }`}
              >
                {actionLoading ? 'Đang xử lý...' : `Xác nhận ${actionType === 'lock' ? 'khóa' : 'mở khóa'}`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
