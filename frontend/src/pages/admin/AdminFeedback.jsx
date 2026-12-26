import { useState, useEffect, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { 
  MessageSquare, 
  Search, 
  Eye, 
  Loader2,
} from 'lucide-react';
import { adminService } from '../../services/adminService';
import FeedbackDetail from '../../components/admin/FeedbackDetail';
import { useLedgerRequestScope } from '../../hooks/useLedgerRequestScope';

export default function AdminFeedback() {
  const session = useLedgerRequestScope('admin-feedback');
  const navigate = useNavigate();
  const location = useLocation();
  const linkedId = new URLSearchParams(location.search).get('id'); // from a notification
  const [feedbacks, setFeedbacks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [status, setStatus] = useState('');
  const [category, setCategory] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [selectedId, setSelectedId] = useState(linkedId);
  const [handledLink, setHandledLink] = useState(location.key);
  const [listError, setListError] = useState('');
  const [listSession, setListSession] = useState(session.key);
  const scope = useLedgerRequestScope([page, appliedSearch, status, category].join('|'));
  if (listSession !== session.key) {
    setListSession(session.key); setFeedbacks([]); setLoading(true);
    setSearch(''); setAppliedSearch(''); setStatus(''); setCategory(''); setPage(1);
    setSelectedId(null); setListError('');
    setPagination({ page: 1, limit: 10, total: 0, totalPages: 1 });
  }

  if (handledLink !== location.key) {
    setHandledLink(location.key);
    if (linkedId) setSelectedId(linkedId);
  }

  const fetchFeedbacks = useCallback(() => {
    const request = scope.begin('list');
    return adminService.getFeedbacks({ page, limit: 10, search: appliedSearch, status, category }).then(res => {
      if (!scope.current(request)) return;
      if (!res.success || !Array.isArray(res.data?.feedbacks) || !res.data?.pagination) throw new Error('Invalid feedback response');
      setFeedbacks(res.data.feedbacks); setPagination(res.data.pagination); setListError('');
    }).catch(error => {
      if (!scope.current(request)) return;
      setListError(error.response?.data?.message || 'Không tải được danh sách phản hồi.');
    }).finally(() => {
      if (scope.current(request)) setLoading(false);
    });
  }, [scope, page, appliedSearch, status, category]);

  useEffect(() => { void fetchFeedbacks(); }, [fetchFeedbacks, linkedId]);

  const handleSearch = (e) => {
    e.preventDefault();
    setLoading(true);
    if (appliedSearch === search.trim() && page === 1) void fetchFeedbacks();
    else { setAppliedSearch(search.trim()); setPage(1); }
  };
  const openModal = (fb) => setSelectedId(fb._id);
  const closeModal = () => {
    setSelectedId(null);
    if (linkedId) navigate('/admin/feedback', { replace: true }); // Reloading must not open it again.
  };

  const getStatusBadge = (s) => {
    switch (s) {
      case 'NEW': return <span className="bg-blue-100 text-blue-800 text-xs px-2.5 py-1 rounded-full font-semibold">Mới</span>;
      case 'IN_PROGRESS': return <span className="bg-amber-100 text-amber-800 text-xs px-2.5 py-1 rounded-full font-semibold">Đang xử lý</span>;
      case 'RESOLVED': return <span className="bg-emerald-100 text-emerald-800 text-xs px-2.5 py-1 rounded-full font-semibold">Đã giải quyết</span>;
      case 'CLOSED': return <span className="bg-slate-100 text-slate-800 text-xs px-2.5 py-1 rounded-full font-semibold">Đóng</span>;
      default: return <span className="bg-slate-100 text-slate-800 text-xs px-2.5 py-1 rounded-full font-semibold">{s}</span>;
    }
  };

  const getCategoryLabel = (c) => {
    const cats = {
      TECHNICAL: 'Lỗi kỹ thuật',
      ACCOUNT: 'Tài khoản',
      WEATHER: 'Thời tiết',
      AI_DIAGNOSIS: 'Chẩn đoán AI',
      DATA: 'Dữ liệu',
      SUGGESTION: 'Góp ý',
      OTHER: 'Khác'
    };
    return cats[c] || c;
  };

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center">
            <MessageSquare className="mr-3 text-emerald-600" />
            Phản hồi người dùng
          </h1>
          <p className="text-slate-500 mt-1">Quản lý và giải đáp thắc mắc, báo lỗi từ người dùng.</p>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-4 md:p-5 border-b border-slate-200 bg-slate-50/50 flex flex-col md:flex-row gap-4">
          <form onSubmit={handleSearch} className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input
              type="text"
              placeholder="Tìm theo tiêu đề hoặc email..."
              aria-label="Tìm theo tiêu đề hoặc email"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
            />
          </form>
          <div className="flex flex-col sm:flex-row gap-3">
            <select
              aria-label="Lọc theo trạng thái"
              value={status}
              onChange={(e) => { if (status !== e.target.value) { setStatus(e.target.value); setPage(1); setLoading(true); } }}
              className="px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 bg-white"
            >
              <option value="">Tất cả trạng thái</option>
              <option value="NEW">Mới</option>
              <option value="IN_PROGRESS">Đang xử lý</option>
              <option value="RESOLVED">Đã giải quyết</option>
              <option value="CLOSED">Đóng</option>
            </select>
            <select
              aria-label="Lọc theo danh mục"
              value={category}
              onChange={(e) => { if (category !== e.target.value) { setCategory(e.target.value); setPage(1); setLoading(true); } }}
              className="px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 bg-white"
            >
              <option value="">Tất cả danh mục</option>
              <option value="TECHNICAL">Lỗi kỹ thuật</option>
              <option value="ACCOUNT">Tài khoản</option>
              <option value="SUGGESTION">Góp ý</option>
              <option value="WEATHER">Thời tiết</option>
              <option value="AI_DIAGNOSIS">Chẩn đoán AI</option>
              <option value="DATA">Dữ liệu</option>
              <option value="OTHER">Khác</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          {listError && <div role="alert" className="p-4 text-red-700">{listError} <button type="button" onClick={() => { setLoading(true); void fetchFeedbacks(); }} className="ml-3 shrink-0 px-3 min-h-[44px] rounded-lg border border-current font-semibold hover:bg-white/60">Thử lại</button></div>}
          {loading ? (
            <div className="flex justify-center items-center h-64 text-emerald-600">
              <Loader2 className="w-8 h-8 animate-spin" />
            </div>
          ) : feedbacks.length > 0 ? (
            <table className="w-full text-left text-sm text-slate-600">
              <thead className="bg-slate-50 text-slate-700 font-semibold border-b border-slate-200 uppercase text-xs">
                <tr>
                  <th className="px-6 py-4">Tiêu đề</th>
                  <th className="px-6 py-4">Người gửi</th>
                  <th className="px-6 py-4">Danh mục</th>
                  <th className="px-6 py-4">Ngày gửi</th>
                  <th className="px-6 py-4">Trạng thái</th>
                  <th className="px-6 py-4 text-center">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {feedbacks.map((fb) => (
                  <tr key={fb._id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4 font-medium text-slate-900 max-w-[200px] truncate" title={fb.subject}>
                      {fb.subject}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col">
                        <span className="font-medium text-slate-900 truncate max-w-[150px]">{fb.user?.fullName || 'Người dùng ẩn'}</span>
                        <span className="text-xs text-slate-500 truncate max-w-[150px]">{fb.contactEmail}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">{getCategoryLabel(fb.category)}</td>
                    <td className="px-6 py-4">{new Date(fb.createdAt).toLocaleDateString('vi-VN')}</td>
                    <td className="px-6 py-4">{getStatusBadge(fb.status)}</td>
                    <td className="px-6 py-4 text-center">
                      <button
                        onClick={() => openModal(fb)}
                        className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 hover:bg-emerald-100 transition-colors"
                        title="Xem chi tiết"
                        aria-label={`Xem chi tiết phản hồi ${fb.subject}`}
                      >
                        <Eye size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : !listError && (
            <div className="text-center py-16 text-slate-500 flex flex-col items-center">
              <MessageSquare size={48} className="text-slate-300 mb-4" />
              <p className="text-lg font-medium">Không tìm thấy phản hồi nào</p>
              <p className="text-sm mt-1">Hãy thử thay đổi từ khóa hoặc bộ lọc</p>
            </div>
          )}
        </div>

        {/* Pagination */}
        {!listError && pagination.totalPages > 1 && (
          <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
            <span className="text-sm text-slate-500">
              Trang {pagination.page} / {pagination.totalPages}
            </span>
            <div className="flex space-x-2">
              <button
                onClick={() => { setLoading(true); setPage(page - 1); }}
                disabled={pagination.page === 1}
                className="px-3 py-1 border border-slate-300 rounded bg-white text-sm disabled:opacity-50 hover:bg-slate-50"
              >
                Trước
              </button>
              <button
                onClick={() => { setLoading(true); setPage(page + 1); }}
                disabled={pagination.page === pagination.totalPages}
                className="px-3 py-1 border border-slate-300 rounded bg-white text-sm disabled:opacity-50 hover:bg-slate-50"
              >
                Sau
              </button>
            </div>
          </div>
        )}
      </div>

      {selectedId && <FeedbackDetail key={session.key + '|' + selectedId} feedbackId={selectedId}
        onClose={closeModal} getCategoryLabel={getCategoryLabel}
        onSaved={() => { closeModal(); setLoading(true); void fetchFeedbacks(); }} />}
    </div>
  );
}
