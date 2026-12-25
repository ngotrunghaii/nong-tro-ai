import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { indexedDBService, isValidDraft, draftRevision } from '../utils/indexedDB';
import { useLedgerRequestScope } from '../hooks/useLedgerRequestScope';
import { useAuth } from '../contexts/AuthContext';
import { useNetworkStatus } from '../hooks/useNetworkStatus';
import { Save, Trash2, ArrowRight, Wallet, Wheat, BookOpen, WifiOff, Clock } from 'lucide-react';

export default function DraftsPageRoute() {
  const { sessionRevision } = useAuth();
  return <DraftsPage key={sessionRevision} />;
}

function DraftsPage() {
  const { user } = useAuth();
  const userId = String(user?.id || user?._id || '');
  const isOnline = useNetworkStatus();
  const navigate = useNavigate();

  const [drafts, setDrafts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const scope = useLedgerRequestScope('draft-list|' + userId);
  const [loadError, setLoadError] = useState('');
  const [action, setAction] = useState(null);
  const loadDrafts = useCallback(async () => {
    const ticket = scope.begin('load');
    setIsLoading(true);
    setLoadError('');
    try {
      const data = await indexedDBService.getDraftsByUser(userId, { isCurrent: () => scope.current(ticket) });
      if (scope.current(ticket)) setDrafts((data || []).sort((a, b) => (Date.parse(b.updatedAt) || 0) - (Date.parse(a.updatedAt) || 0)));
    } catch {
      if (scope.current(ticket)) setLoadError('Không thể đọc bản nháp trên thiết bị. Vui lòng thử lại.');
    } finally {
      if (scope.current(ticket)) setIsLoading(false);
    }
  }, [scope, userId]);
  useEffect(() => {
    const ticket = scope.capture();
    Promise.resolve().then(() => { if (scope.current(ticket) && userId) loadDrafts(); });
  }, [scope, userId, loadDrafts]);
  const handleDelete = async (draft) => {
    if (!window.confirm('Bạn có chắc muốn xóa bản nháp này?')) return;
    const ticket = scope.claim('mutation');
    if (!ticket) return;
    setAction(draft.draftId);
    try {
      await indexedDBService.deleteDraft(draft.draftId, { userId, revision: draftRevision(draft), isCurrent: () => scope.current(ticket) });
      if (scope.current(ticket)) await loadDrafts();
    } catch {
      if (scope.current(ticket)) setLoadError('Không thể xóa bản nháp. Dữ liệu trên thiết bị được giữ lại.');
    } finally {
      if (scope.current(ticket)) { scope.release(ticket); setAction(null); }
    }
  };
  const handleClearAll = async () => {
    if (!window.confirm('Bạn có chắc muốn xóa TẤT CẢ bản nháp? Hành động này không thể hoàn tác.')) return;
    const ticket = scope.claim('mutation');
    if (!ticket) return;
    setAction('all');
    try {
      await indexedDBService.clearUserDrafts(userId, { snapshots: drafts.map(draft => ({ draftId: draft.draftId, revision: draftRevision(draft) })), isCurrent: () => scope.current(ticket) });
      if (scope.current(ticket)) await loadDrafts();
    } catch {
      if (scope.current(ticket)) setLoadError('Không thể xóa bản nháp. Dữ liệu trên thiết bị được giữ lại.');
    } finally {
      if (scope.current(ticket)) { scope.release(ticket); setAction(null); }
    }
  };
  const handleContinue = (draft) => {
    if (!isValidDraft(draft) || draft.userId !== userId) return;
    navigate(draft.type === 'FARMING_LOG' ? '/farming-logs' : '/costs-harvests',
      { state: { draftType: draft.type, draftUserId: userId } });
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
              Chỉ lưu nháp trên thiết bị này khi tạo nhật ký canh tác, chi phí hoặc thu hoạch.
              Trước khi tải lại hoặc đóng trình duyệt, hãy chờ thông báo đã lưu. Khu canh tác và mùa vụ chưa hỗ trợ lưu nháp.
            </p>
          </div>
          {drafts.length > 0 && (
            <button
              onClick={handleClearAll}
              disabled={!!action}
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
          Bạn đang ngoại tuyến. Khi có mạng, mở từng bản nháp để kiểm tra và gửi. Ứng dụng không tự đồng bộ.
        </div>
      )}

      {loadError && <div role="alert">{loadError}<button type="button" onClick={loadDrafts}>Thử lại</button></div>}
      {isLoading ? (
        <div className="py-12 text-center text-slate-500">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600 mx-auto mb-4"></div>
          Đang tải danh sách bản nháp...
        </div>
      ) : loadError ? null : drafts.length === 0 ? (
        <div className="py-20 px-6 text-center bg-white rounded-3xl border border-slate-200 shadow-sm">
          <Save size={48} className="mx-auto text-slate-200 mb-4" />
          <p className="font-semibold text-slate-700 text-lg mb-2">Không có bản nháp nào</p>
          <p className="text-sm text-slate-500 max-w-sm mx-auto">
            Không có bản nháp trên thiết bị cho tài khoản này.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {drafts.map((draft) => {
            const meta = getDraftMeta(draft.type);
            const Icon = meta.icon;
            const valid = isValidDraft(draft);
            
            return (
              <div key={draft.draftId} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 hover:border-emerald-200 transition-colors flex flex-col h-full">
                <div className="flex items-start justify-between mb-4">
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${meta.bg}`}>
                    <Icon size={24} className={meta.color} />
                  </div>
                  <button
                    onClick={() => handleDelete(draft)}
                    disabled={!!action}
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
                  
                  {!valid ? (
                    <p role="alert" className="mb-5 text-sm text-amber-800">
                      Bản nháp không hợp lệ. Dữ liệu gốc vẫn được giữ trên thiết bị.
                    </p>
                  ) : (
                    <div className="bg-slate-50 rounded-xl p-3 text-sm text-slate-600 space-y-1 mb-5">
                      {typeof draft.formData?.title === 'string' && draft.formData.title && <p><span className="font-medium text-slate-700">Tiêu đề:</span> {draft.formData.title}</p>}
                      {typeof draft.formData?.content === 'string' && draft.formData.content && <p className="truncate"><span className="font-medium text-slate-700">Nội dung:</span> {draft.formData.content}</p>}
                      {(typeof draft.formData?.amount === 'string' || typeof draft.formData?.amount === 'number') && draft.formData.amount && <p><span className="font-medium text-slate-700">Số tiền:</span> {Number(draft.formData.amount).toLocaleString('vi-VN')} đ</p>}
                      {Array.isArray(draft.images) && draft.images.length > 0 && (
                        <p><span className="font-medium text-emerald-600">+ {draft.images.length} hình ảnh đính kèm</span></p>
                      )}
                    </div>
                  )}
                </div>

                <button
                  onClick={() => handleContinue(draft)}
                  disabled={!valid || !!action}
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
