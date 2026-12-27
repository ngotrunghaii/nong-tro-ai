import { useCallback, useEffect, useState } from 'react';
import { Loader2, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { adminService } from '../../services/adminService';
import { notificationService } from '../../services/notificationService';
import useDialogFocus from '../../hooks/useDialogFocus';
import { useLedgerRequestScope } from '../../hooks/useLedgerRequestScope';

export default function FeedbackDetail({ feedbackId, onClose, onSaved, getCategoryLabel }) {
  const scope = useLedgerRequestScope(feedbackId);
  const [feedback, setFeedback] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [adminNote, setAdminNote] = useState('');
  const [status, setStatus] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);
  const dialogRef = useDialogFocus(true, () => {
    const edited = feedback && (adminNote !== (feedback.adminNote || '') || status !== feedback.status);
    if (isUpdating || (edited && !window.confirm('Đóng và bỏ các thay đổi chưa lưu?'))) return;
    onClose();
  });
  const fetchDetail = useCallback(() => {
    const request = scope.begin('detail');
    return adminService.getFeedbackById(feedbackId).then(res => {
      if (!scope.current(request)) return;
      if (!res.success || !res.data || String(res.data._id) !== feedbackId) throw new Error('Invalid feedback detail');
      setFeedback(res.data); setAdminNote(res.data.adminNote || ''); setStatus(res.data.status); setError('');
      // Not essential here: if it fails, the notification stays unread.
      notificationService.markRead({ type: 'FEEDBACK_NEW', feedbackId }).catch(() => {});
    }).catch(err => {
      if (scope.current(request)) setError(err.response?.data?.message || 'Không tải được chi tiết phản hồi.');
    }).finally(() => {
      if (scope.current(request)) setLoading(false);
    });
  }, [scope, feedbackId]);
  useEffect(() => { void fetchDetail(); }, [fetchDetail]);

  const handleUpdate = async () => {
    const request = scope.claim('update');
    if (!request) return;
    if (!status || adminNote.length > 1000) { scope.release(request); return; }
    setIsUpdating(true); setError('');
    try {
      const res = await adminService.updateFeedbackStatus(feedbackId, { status, adminNote: adminNote.trim() });
      if (!scope.current(request)) return;
      if (!res.success) throw new Error('Invalid feedback response');
      toast.success('Cập nhật trạng thái thành công');
      onSaved();
    } catch (err) {
      if (scope.current(request)) setError(err.response?.data?.message || 'Chưa xác nhận được kết quả cập nhật. Kiểm tra lại chi tiết trước khi thử lại.');
    } finally {
      if (scope.current(request)) { scope.release(request); setIsUpdating(false); }
    }
  };
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
      <div ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Chi tiết phản hồi" className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-xl border border-slate-200">
        <div className="flex justify-between items-center p-5 border-b border-slate-100">
          <h3 className="text-lg font-bold text-slate-900">Chi tiết phản hồi</h3>
          <button type="button" onClick={onClose} aria-label="Đóng chi tiết" className="min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-400 hover:text-slate-600"><X size={20} /></button>
        </div>
        <div className="p-6 space-y-4">
          {error && <p role="alert" className="text-red-700">{error}</p>}
          {loading ? <Loader2 className="animate-spin" /> : feedback ? <>
            <h4 className="text-xl font-bold">{feedback.subject}</h4>
            <p>Người gửi: {feedback.user?.fullName}</p>
            <p>Email liên hệ: {feedback.contactEmail}</p>
            <p>Danh mục: {getCategoryLabel(feedback.category)}</p>
            <p>Ngày gửi: {new Date(feedback.createdAt).toLocaleString('vi-VN')}</p>
            <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{feedback.message}</p>
            <label className="block">Cập nhật trạng thái
              <select value={status} onChange={e => setStatus(e.target.value)} disabled={isUpdating} className="block w-full border p-2 rounded-lg">
                <option value="NEW">Mới</option><option value="IN_PROGRESS">Đang xử lý</option>
                <option value="RESOLVED">Đã giải quyết</option><option value="CLOSED">Đóng</option>
              </select>
            </label>
            <label className="block">Ghi chú / Phản hồi của quản trị viên (người gửi sẽ thấy)
              <textarea value={adminNote} onChange={e => setAdminNote(e.target.value)} maxLength={1000} rows={4} disabled={isUpdating} className="block w-full border p-2 rounded-lg" />
            </label>
          </> : <button type="button" onClick={() => { setLoading(true); void fetchDetail(); }} className="ml-3 shrink-0 px-3 min-h-[44px] rounded-lg border border-current font-semibold hover:bg-white/60">Thử lại</button>}
        </div>
        <div className="p-5 border-t flex justify-end gap-3">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 font-medium">Đóng</button>
          {feedback && <button type="button" onClick={handleUpdate} disabled={loading || isUpdating} className="bg-emerald-600 text-white rounded-lg px-5 py-2.5 disabled:opacity-70">
            {isUpdating && <Loader2 className="animate-spin inline" size={16} />} Lưu thay đổi
          </button>}
        </div>
      </div>
    </div>
  );
}
