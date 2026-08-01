import React, { useState, useEffect } from 'react';
import { 
  MessageSquare, 
  Search, 
  Eye, 
  Loader2,
  X
} from 'lucide-react';
import { adminService } from '../../services/adminService';
import toast from 'react-hot-toast';

export default function AdminFeedback() {
  const [feedbacks, setFeedbacks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [category, setCategory] = useState('');
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  
  const [selectedFeedback, setSelectedFeedback] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [adminNote, setAdminNote] = useState('');
  const [updateStatus, setUpdateStatus] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);

  const fetchFeedbacks = React.useCallback(async (page = 1, searchQuery = search) => {
    try {
      setLoading(true);
      const res = await adminService.getFeedbacks({ page, limit: pagination.limit, search: searchQuery, status, category });
      setFeedbacks(res.data.feedbacks);
      setPagination(res.data.pagination);
    } catch (error) {
      toast.error(error.message || 'Lỗi khi tải danh sách phản hồi');
    } finally {
      setLoading(false);
    }
  }, [pagination.limit, status, category]);

  useEffect(() => {
    let ignore = false;
    const run = async () => {
      if (!ignore) {
        await fetchFeedbacks(pagination.page);
      }
    };
    run();
    return () => { ignore = true; };
  }, [fetchFeedbacks, pagination.page]);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchFeedbacks(1, search);
  };

  const openModal = (fb) => {
    setSelectedFeedback(fb);
    setUpdateStatus(fb.status);
    setAdminNote(fb.adminNote || '');
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setSelectedFeedback(null);
  };

  const handleUpdate = async () => {
    if (!updateStatus) return;
    try {
      setIsUpdating(true);
      const res = await adminService.updateFeedbackStatus(selectedFeedback._id, {
        status: updateStatus,
        adminNote: adminNote.trim() || undefined
      });
      if (res.success) {
        toast.success('Cập nhật trạng thái thành công');
        fetchFeedbacks(pagination.page);
        closeModal();
      }
    } catch (error) {
      toast.error(error.message || 'Lỗi khi cập nhật phản hồi');
    } finally {
      setIsUpdating(false);
    }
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
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
            />
          </form>
          <div className="flex flex-col sm:flex-row gap-3">
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 bg-white"
            >
              <option value="">Tất cả trạng thái</option>
              <option value="NEW">Mới</option>
              <option value="IN_PROGRESS">Đang xử lý</option>
              <option value="RESOLVED">Đã giải quyết</option>
              <option value="CLOSED">Đóng</option>
            </select>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 bg-white"
            >
              <option value="">Tất cả danh mục</option>
              <option value="TECHNICAL">Lỗi kỹ thuật</option>
              <option value="ACCOUNT">Tài khoản</option>
              <option value="SUGGESTION">Góp ý</option>
              <option value="WEATHER">Thời tiết</option>
              <option value="AI_DIAGNOSIS">Chẩn đoán AI</option>
              <option value="OTHER">Khác</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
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
                      >
                        <Eye size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="text-center py-16 text-slate-500 flex flex-col items-center">
              <MessageSquare size={48} className="text-slate-300 mb-4" />
              <p className="text-lg font-medium">Không tìm thấy phản hồi nào</p>
              <p className="text-sm mt-1">Hãy thử thay đổi từ khóa hoặc bộ lọc</p>
            </div>
          )}
        </div>

        {/* Pagination */}
        {pagination.totalPages > 1 && (
          <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
            <span className="text-sm text-slate-500">
              Trang {pagination.page} / {pagination.totalPages}
            </span>
            <div className="flex space-x-2">
              <button
                onClick={() => fetchFeedbacks(pagination.page - 1)}
                disabled={pagination.page === 1}
                className="px-3 py-1 border border-slate-300 rounded bg-white text-sm disabled:opacity-50 hover:bg-slate-50"
              >
                Trước
              </button>
              <button
                onClick={() => fetchFeedbacks(pagination.page + 1)}
                disabled={pagination.page === pagination.totalPages}
                className="px-3 py-1 border border-slate-300 rounded bg-white text-sm disabled:opacity-50 hover:bg-slate-50"
              >
                Sau
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Modal Detail & Update */}
      {isModalOpen && selectedFeedback && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-xl border border-slate-200 flex flex-col">
            <div className="flex justify-between items-center p-5 border-b border-slate-100 shrink-0 sticky top-0 bg-white/95 backdrop-blur z-10">
              <h3 className="text-lg font-bold text-slate-900">Chi tiết phản hồi</h3>
              <button onClick={closeModal} className="text-slate-400 hover:text-slate-600 transition-colors p-1">
                <X size={20} />
              </button>
            </div>
            
            <div className="p-6 flex-1 overflow-y-auto space-y-6">
              {/* User info & subject */}
              <div>
                <h4 className="text-xl font-bold text-slate-900 mb-2">{selectedFeedback.subject}</h4>
                <div className="flex flex-wrap gap-4 text-sm text-slate-600">
                  <div><span className="font-medium text-slate-700">Người gửi:</span> {selectedFeedback.user?.fullName}</div>
                  <div><span className="font-medium text-slate-700">Email LH:</span> {selectedFeedback.contactEmail}</div>
                  <div><span className="font-medium text-slate-700">Danh mục:</span> {getCategoryLabel(selectedFeedback.category)}</div>
                  <div><span className="font-medium text-slate-700">Ngày gửi:</span> {new Date(selectedFeedback.createdAt).toLocaleString('vi-VN')}</div>
                </div>
              </div>

              {/* Message */}
              <div className="bg-slate-50 rounded-xl p-4 border border-slate-100">
                <p className="text-slate-700 whitespace-pre-wrap leading-relaxed">{selectedFeedback.message}</p>
              </div>

              {/* Admin Actions */}
              <div className="border-t border-slate-100 pt-6 space-y-4">
                <h5 className="font-bold text-slate-900">Xử lý phản hồi</h5>
                
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Cập nhật trạng thái</label>
                  <select
                    value={updateStatus}
                    onChange={(e) => setUpdateStatus(e.target.value)}
                    className="w-full md:w-1/2 px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="NEW">Mới</option>
                    <option value="IN_PROGRESS">Đang xử lý</option>
                    <option value="RESOLVED">Đã giải quyết</option>
                    <option value="CLOSED">Đóng</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Ghi chú / Phản hồi của Admin (hiển thị cho user)</label>
                  <textarea
                    value={adminNote}
                    onChange={(e) => setAdminNote(e.target.value)}
                    rows={4}
                    placeholder="Nhập ghi chú hoặc câu trả lời cho người dùng..."
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 resize-none"
                  />
                </div>
              </div>
            </div>

            <div className="p-5 border-t border-slate-100 flex justify-end gap-3 shrink-0 bg-slate-50 rounded-b-2xl">
              <button
                onClick={closeModal}
                className="px-5 py-2.5 text-sm font-medium text-slate-600 bg-white border border-slate-300 rounded-xl hover:bg-slate-50 transition-colors"
              >
                Đóng
              </button>
              <button
                onClick={handleUpdate}
                disabled={isUpdating}
                className="px-5 py-2.5 text-sm font-medium text-white bg-emerald-600 rounded-xl hover:bg-emerald-700 transition-colors flex items-center disabled:opacity-70"
              >
                {isUpdating && <Loader2 size={16} className="animate-spin mr-2" />}
                Lưu thay đổi
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
