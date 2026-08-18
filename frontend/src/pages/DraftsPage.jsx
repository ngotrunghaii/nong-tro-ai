import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { indexedDBService } from '../utils/indexedDB';
import { useAuth } from '../contexts/AuthContext';
import { useNetworkStatus } from '../hooks/useNetworkStatus';
import { Save, Trash2, ArrowRight, Wallet, Wheat, BookOpen, WifiOff, Clock } from 'lucide-react';

export default function DraftsPage() {
  const { user } = useAuth();
  const userId = user?.id || user?._id;
  const isOnline = useNetworkStatus();
  const navigate = useNavigate();

  const [drafts, setDrafts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadDrafts = async () => {
    setIsLoading(true);
    try {
      const data = await indexedDBService.getDraftsByUser(userId);
      setDrafts(data.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt)));
    } catch (error) {
      console.error('Lỗi khi tải bản nháp:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (userId) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      loadDrafts();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  const handleDelete = async (draftId) => {
    if (!window.confirm('Bạn có chắc muốn xóa bản nháp này?')) return;
    try {
      await indexedDBService.deleteDraft(draftId);
      loadDrafts();
    } catch (error) {
      console.error('Lỗi khi xóa bản nháp:', error);
    }
  };

  const handleClearAll = async () => {
    if (!window.confirm('Bạn có chắc muốn xóa TẤT CẢ bản nháp? Hành động này không thể hoàn tác.')) return;
    try {
      await indexedDBService.clearUserDrafts(userId);
      loadDrafts();
    } catch (error) {
      console.error('Lỗi khi xóa tất cả bản nháp:', error);
    }
  };

  const handleContinue = (type) => {
    // Navigate to the respective page
    if (type === 'EXPENSE' || type === 'HARVEST') {
      navigate('/costs-harvests');
    } else if (type === 'FARMING_LOG') {
      navigate('/farming-logs');
    }
  };

  const getDraftMeta = (type) => {
    switch (type) {
      case 'EXPENSE': return { title: 'Ghi chi phí', icon: Wallet, color: 'text-red-600', bg: 'bg-red-50' };
      case 'HARVEST': return { title: 'Ghi thu hoạch', icon: Wheat, color: 'text-amber-600', bg: 'bg-amber-50' };
      case 'FARMING_LOG': return { title: 'Nhật ký canh tác', icon: BookOpen, color: 'text-emerald-600', bg: 'bg-emerald-50' };
      default: return { title: 'Bản nháp', icon: Save, color: 'text-slate-600', bg: 'bg-slate-50' };
    }
  };

  return (
    <div className="w-full space-y-4 sm:space-y-6 max-w-7xl mx-auto">
      <div className="rounded-2xl sm:rounded-3xl border border-slate-200 shadow-xs bg-gradient-to-r from-slate-50 via-white to-slate-50 p-4 sm:p-6 md:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <div className="w-8 h-8 rounded-lg bg-slate-200 flex items-center justify-center">
                <Save size={16} className="text-slate-700" />
              </div>
              <span className="text-[10px] font-bold uppercase tracking-widest text-slate-600 bg-slate-200 px-2 py-0.5 rounded-full">
                Quản lý
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold text-slate-800 leading-tight">
              Bản nháp ngoại tuyến
            </h1>
            <p className="text-slate-500 mt-1 text-xs sm:text-sm max-w-lg">
              Các bản ghi đang nhập dở hoặc chưa thể gửi do mất mạng.
            </p>
          </div>
          {drafts.length > 0 && (
            <button
              onClick={handleClearAll}
              className="flex items-center justify-center gap-2 px-4 py-2.5 bg-white border border-red-200 text-red-600 hover:bg-red-50 rounded-xl text-xs sm:text-sm font-bold transition-colors shadow-xs shrink-0 w-full sm:w-auto min-h-[44px]"
            >
              <Trash2 size={16} />
              Xóa tất cả
            </button>
          )}
        </div>
      </div>

      {!isOnline && (
        <div className="bg-amber-50 border border-amber-200 text-amber-800 text-xs sm:text-sm font-semibold px-4 py-3 rounded-2xl flex items-center gap-2">
          <WifiOff size={18} className="shrink-0" />
          Bạn đang ngoại tuyến. Hãy kết nối Internet để đồng bộ các bản nháp này.
        </div>
      )}

      {isLoading ? (
        <div className="py-12 text-center text-slate-500">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600 mx-auto mb-4"></div>
          Đang tải danh sách bản nháp...
        </div>
      ) : drafts.length === 0 ? (
        <div className="py-20 px-6 text-center bg-white rounded-3xl border border-slate-200 shadow-sm">
          <Save size={48} className="mx-auto text-slate-200 mb-4" />
          <p className="font-semibold text-slate-700 text-lg mb-2">Không có bản nháp nào</p>
          <p className="text-sm text-slate-500 max-w-sm mx-auto">
            Tất cả dữ liệu của bạn đã được đồng bộ an toàn với máy chủ.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {drafts.map((draft) => {
            const meta = getDraftMeta(draft.type);
            const Icon = meta.icon;
            
            return (
              <div key={draft.draftId} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 hover:border-emerald-200 transition-colors flex flex-col h-full">
                <div className="flex items-start justify-between mb-4">
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${meta.bg}`}>
                    <Icon size={24} className={meta.color} />
                  </div>
                  <button
                    onClick={() => handleDelete(draft.draftId)}
                    className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                    title="Xóa bản nháp này"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
                
                <div className="flex-1">
                  <h3 className="font-semibold text-lg text-slate-800 mb-1">{meta.title}</h3>
                  <div className="flex items-center gap-1.5 text-xs text-slate-500 mb-4 font-medium">
                    <Clock size={12} />
                    Cập nhật: {new Date(draft.updatedAt).toLocaleString('vi-VN')}
                  </div>
                  
                  {/* Tóm tắt nội dung form */}
                  <div className="bg-slate-50 rounded-xl p-3 text-sm text-slate-600 space-y-1 mb-5">
                    {draft.formData?.title && <p><span className="font-medium text-slate-700">Tiêu đề:</span> {draft.formData.title}</p>}
                    {draft.formData?.content && <p className="truncate"><span className="font-medium text-slate-700">Nội dung:</span> {draft.formData.content}</p>}
                    {draft.formData?.amount && <p><span className="font-medium text-slate-700">Số tiền:</span> {Number(draft.formData.amount).toLocaleString('vi-VN')} đ</p>}
                    {draft.images && draft.images.length > 0 && (
                      <p><span className="font-medium text-emerald-600">+ {draft.images.length} hình ảnh đính kèm</span></p>
                    )}
                  </div>
                </div>

                <button
                  onClick={() => handleContinue(draft.type)}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-100 hover:bg-emerald-50 text-slate-700 hover:text-emerald-700 rounded-xl text-sm font-semibold transition-colors"
                >
                  Mở form tiếp tục <ArrowRight size={14} />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
