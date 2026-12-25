import { useEffect, useRef } from 'react';
import { AlertCircle, Loader2 } from 'lucide-react';
import { RECORD_CONFLICT_MESSAGE } from '../../utils/recordConflict';

/**
 * Shown when a save was refused because another session changed the record,
 * or when the answer to a save was lost (unconfirmed).
 * conflict: null | { state: 'conflict' | 'reloading' | 'reloaded' | 'not-saved', unconfirmed?: boolean, error?: string }
 */
export default function RecordConflictNotice({
  conflict,
  onReload,
  hint = 'Nội dung đang sửa được giữ lại. Nếu vừa mất kết nối, có thể chính lần lưu trước của bạn đã thành công. Tải dữ liệu mới nhất sẽ thay nội dung này bằng dữ liệu trên máy chủ.',
  reloadedText = 'Đã tải dữ liệu mới nhất. Hãy kiểm tra và chỉnh sửa trước khi lưu.',
}) {
  const boxRef = useRef(null);
  const visible = Boolean(conflict);
  // The save button can be far below this notice, especially on a phone.
  useEffect(() => { if (visible) boxRef.current?.scrollIntoView({ block: 'center' }); }, [visible]);

  if (!conflict) return null;

  if (conflict.state === 'reloaded') {
    return (
      <div ref={boxRef} role="status" className="bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-xl px-4 py-3 text-sm font-semibold">
        {reloadedText}
      </div>
    );
  }

  if (conflict.state === 'not-saved') {
    return (
      <div ref={boxRef} role="status" className="bg-amber-50 text-amber-900 border border-amber-200 rounded-xl px-4 py-3 text-sm font-semibold">
        Máy chủ chưa ghi nhận thay đổi này. Nội dung đang sửa vẫn được giữ, hãy bấm lưu lại.
      </div>
    );
  }

  const isReloading = conflict.state === 'reloading';
  const { unconfirmed } = conflict;
  return (
    <div ref={boxRef} className="bg-amber-50 text-amber-900 border border-amber-200 rounded-xl px-4 py-3 text-sm">
      <div role="alert">
        <p className="flex items-start gap-2 font-semibold">
          <AlertCircle size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
          <span>{unconfirmed ? 'Chưa xác nhận được kết quả lưu do mất kết nối hoặc máy chủ phản hồi chậm.' : RECORD_CONFLICT_MESSAGE}</span>
        </p>
        {conflict.error && <p className="mt-2 text-red-700">{conflict.error}</p>}
      </div>
      <p className="mt-2">{unconfirmed ? 'Thay đổi có thể đã được lưu hoặc chưa. Nội dung đang sửa được giữ lại. Hãy kiểm tra trước khi lưu lại.' : hint}</p>
      <button
        type="button"
        onClick={onReload}
        disabled={isReloading}
        aria-busy={isReloading}
        className="mt-3 min-h-[44px] px-4 py-2 rounded-xl border border-amber-300 bg-white font-bold hover:bg-amber-100 disabled:opacity-60 inline-flex items-center gap-2"
      >
        {isReloading && <Loader2 size={15} aria-hidden="true" className="animate-spin" />}
        {unconfirmed ? (isReloading ? 'Đang kiểm tra...' : 'Kiểm tra kết quả lưu') : (isReloading ? 'Đang tải...' : 'Tải dữ liệu mới nhất')}
      </button>
    </div>
  );
}
