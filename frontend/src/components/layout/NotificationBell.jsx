import { useCallback, useEffect, useRef, useState } from 'react';
import { Bell, Check } from 'lucide-react';
import { Link } from 'react-router-dom';
import { notificationService } from '../../services/notificationService';
import { useLedgerRequestScope } from '../../hooks/useLedgerRequestScope';

const POLL_MS = 20_000;

const describe = ({ type, senderName }) => (type === 'FEEDBACK_NEW'
  ? `${senderName || 'Người dùng'} đã gửi phản hồi mới`
  : 'Quản trị viên đã trả lời phản hồi của bạn');

const linkTo = ({ type, feedbackId }) => (type === 'FEEDBACK_NEW'
  ? `/admin/feedback?id=${feedbackId}`
  : `/help#feedback-${feedbackId}`);

/** Notification bell for farmers and admins. Shows only what the server returns. */
export default function NotificationBell() {
  const scope = useLedgerRequestScope('notifications');
  const [data, setData] = useState(null); // null until the first answer
  const [failed, setFailed] = useState(false);
  const [actionError, setActionError] = useState(false);
  const [open, setOpen] = useState(false);
  const [session, setSession] = useState(scope.key);
  const rootRef = useRef(null);
  if (session !== scope.key) {
    setSession(scope.key); setData(null); setFailed(false); setActionError(false); setOpen(false);
  }

  const refresh = useCallback(() => {
    const request = scope.begin('list');
    return notificationService.list().then((result) => {
      if (scope.current(request)) { setData(result); setFailed(false); }
    }).catch(() => {
      if (scope.current(request)) setFailed(true);
    });
  }, [scope]);

  useEffect(() => {
    const poll = () => { if (document.visibilityState === 'visible' && navigator.onLine) void refresh(); };
    poll();
    const timer = setInterval(poll, POLL_MS);
    document.addEventListener('visibilitychange', poll);
    window.addEventListener('online', poll);
    const unsubscribe = notificationService.onChanged(refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', poll);
      window.removeEventListener('online', poll);
      unsubscribe();
    };
  }, [refresh]);

  useEffect(() => {
    if (!open) return undefined;
    const closeOutside = (event) => { if (!rootRef.current?.contains(event.target)) setOpen(false); };
    const closeOnEscape = (event) => { if (event.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', closeOutside);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOutside);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [open]);

  const run = (action) => {
    const request = scope.capture();
    setActionError(false);
    return action.catch(() => { if (scope.current(request)) setActionError(true); });
  };
  const toggle = () => {
    if (!open) { setActionError(false); void refresh(); }
    setOpen(!open);
  };
  const openItem = (item) => {
    setOpen(false);
    // The admin detail page marks new feedback as read once it has loaded.
    if (!item.read && item.type === 'FEEDBACK_REPLY') void run(notificationService.markRead(item));
  };

  const items = data?.items ?? [];
  const unread = data?.unread ?? 0;

  return (
    <div ref={rootRef} className="relative shrink-0">
      <button
        type="button"
        onClick={toggle}
        className={`relative flex items-center justify-center rounded-xl transition-all min-w-[44px] min-h-[44px] ${
          open
            ? 'bg-emerald-50 text-emerald-600 ring-2 ring-emerald-400/20'
            : 'text-slate-500 hover:text-emerald-600 hover:bg-slate-100'
        }`}
        title="Thông báo"
        aria-label={unread ? `Xem thông báo, ${unread} chưa đọc` : 'Xem thông báo'}
        aria-expanded={open}
        aria-controls="notification-panel"
      >
        <Bell size={19} />
        {unread > 0 && (
          <span aria-hidden="true" className="absolute top-0.5 right-0 min-w-[18px] h-[18px] px-1 flex items-center justify-center rounded-full bg-rose-600 text-white text-[11px] font-bold leading-none ring-2 ring-white">
            {unread > 99 ? '99+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div id="notification-panel" className="fixed top-16 left-3 right-3 md:absolute md:top-full md:left-auto md:right-0 md:mt-2 md:w-96 bg-white border border-slate-200 rounded-2xl shadow-xl z-50 overflow-hidden">
          <div className="pl-4 pr-2 min-h-[48px] border-b border-slate-100 flex items-center justify-between gap-2">
            <span className="text-xs font-black uppercase tracking-wider text-slate-800">Thông báo</span>
            {unread > 0 && items.length > 0 && (
              <button
                type="button"
                onClick={() => run(notificationService.markAllRead(items[0].at))}
                className="min-h-[44px] px-2 text-sm font-semibold text-emerald-700 hover:underline"
              >
                Đọc tất cả
              </button>
            )}
          </div>
          {actionError && <p role="alert" className="px-4 py-2 text-sm text-red-700 bg-red-50">Chưa đánh dấu được. Vui lòng kiểm tra mạng và thử lại.</p>}
          {failed && (
            <p role="alert" className="px-4 py-2 text-sm text-amber-800 bg-amber-50">
              Không tải được thông báo mới.{' '}
              <button type="button" onClick={() => void refresh()} className="min-h-[44px] px-1 font-semibold underline">Thử lại</button>
            </p>
          )}
          {items.length > 0 ? (
            <ul className="max-h-[60vh] overflow-y-auto overscroll-contain divide-y divide-slate-100">
              {items.map((item) => (
                <li key={`${item.type}:${item.feedbackId}`} className={`flex items-stretch ${item.read ? '' : 'bg-emerald-50/60'}`}>
                  <Link to={linkTo(item)} onClick={() => openItem(item)} className="flex-1 min-w-0 px-4 py-3 hover:bg-slate-50 transition-colors">
                    <span className={`block text-sm text-slate-800 [overflow-wrap:anywhere] ${item.read ? '' : 'font-bold'}`}>
                      {!item.read && <span className="sr-only">Chưa đọc: </span>}
                      {describe(item)}
                    </span>
                    <span className="block text-sm text-slate-600 truncate">{item.subject}</span>
                    <time dateTime={item.at} className="block mt-0.5 text-xs text-slate-500">{new Date(item.at).toLocaleString('vi-VN')}</time>
                  </Link>
                  {!item.read && (
                    <button
                      type="button"
                      onClick={() => run(notificationService.markRead(item))}
                      title="Đánh dấu đã đọc"
                      aria-label={`Đánh dấu đã đọc: ${item.subject}`}
                      className="shrink-0 w-11 flex items-center justify-center text-emerald-700 hover:bg-emerald-100 transition-colors"
                    >
                      <Check size={18} />
                    </button>
                  )}
                </li>
              ))}
            </ul>
          ) : !failed && (
            <p className="p-6 text-center text-slate-500 text-sm">{data ? 'Chưa có thông báo.' : 'Đang tải thông báo...'}</p>
          )}
        </div>
      )}
    </div>
  );
}
