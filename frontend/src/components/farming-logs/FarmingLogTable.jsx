import React from 'react';
import { Pencil, Trash2, ImageIcon, MapPin, User, Calendar } from 'lucide-react';

// ─── Badge config by activity type ─────────────────────────────────────────
const ACTIVITY_BADGE = {
  'Bón phân':          { bg: 'bg-green-100',  text: 'text-green-700',  border: 'border-green-200'  },
  'Tưới nước':         { bg: 'bg-blue-100',   text: 'text-blue-700',   border: 'border-blue-200'   },
  'Phun thuốc':        { bg: 'bg-orange-100', text: 'text-orange-700', border: 'border-orange-200' },
  'Kiểm tra sâu bệnh': { bg: 'bg-red-100',    text: 'text-red-600',    border: 'border-red-200'    },
  'Làm cỏ':            { bg: 'bg-purple-100', text: 'text-purple-700', border: 'border-purple-200' },
  'Thu hoạch':         { bg: 'bg-emerald-100',text: 'text-emerald-700',border: 'border-emerald-200'},
  'Ghi chú':           { bg: 'bg-slate-100',  text: 'text-slate-600',  border: 'border-slate-200'  },
  'Khác':              { bg: 'bg-slate-100',  text: 'text-slate-600',  border: 'border-slate-200'  },
};

function ActivityBadge({ type }) {
  const style = ACTIVITY_BADGE[type] || ACTIVITY_BADGE['Khác'];
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${style.bg} ${style.text} ${style.border}`}
    >
      {type}
    </span>
  );
}

export default function FarmingLogTable({ logs, onEdit, onDelete }) {
  if (!logs || logs.length === 0) {
    return (
      <div className="py-14 text-center text-slate-400 text-sm">
        Chưa có nhật ký nào. Nhấn &quot;+ Ghi nhật ký&quot; để bắt đầu.
      </div>
    );
  }

  return (
    <div>
      {/* ── Desktop Table View ───────────────────────────────────────── */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-slate-100 text-slate-600 text-xs font-bold uppercase tracking-wider border-b-2 border-slate-200">
              <th className="text-left px-5 py-3.5 whitespace-nowrap">Ngày</th>
              <th className="text-left px-4 py-3.5 whitespace-nowrap">Khu canh tác</th>
              <th className="text-left px-4 py-3.5 whitespace-nowrap">Loại hoạt động</th>
              <th className="text-left px-4 py-3.5 min-w-[200px]">Nội dung</th>
              <th className="text-left px-4 py-3.5 whitespace-nowrap">Người thực hiện</th>
              <th className="text-center px-4 py-3.5 whitespace-nowrap">Hình ảnh</th>
              <th className="text-center px-4 py-3.5 whitespace-nowrap">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {logs.map((log, idx) => (
              <tr key={log.id || log._raw?._id || log._id || `log-row-${idx}`} className="hover:bg-emerald-50/40 transition-colors duration-150 group">
                {/* Date */}
                <td className="px-5 py-4 whitespace-nowrap">
                  <div className="font-bold text-slate-800">{log.date}</div>
                  <div className="text-xs text-slate-400 mt-0.5">{log.time}</div>
                </td>
                {/* Area */}
                <td className="px-4 py-4 text-slate-700 font-semibold whitespace-nowrap">
                  {log.area}
                </td>
                {/* Activity type */}
                <td className="px-4 py-4 whitespace-nowrap">
                  <ActivityBadge type={log.activityType} />
                </td>
                {/* Content */}
                <td className="px-4 py-4 text-slate-600">
                  <p className="line-clamp-2 leading-relaxed">{log.content}</p>
                </td>
                {/* Performer */}
                <td className="px-4 py-4 text-slate-600 whitespace-nowrap">
                  {log.performer || '—'}
                </td>
                {/* Images */}
                <td className="px-4 py-4 text-center">
                  {(() => {
                    const rawImages = log._raw?.images;
                    const hasRaw = Array.isArray(rawImages) && rawImages.length > 0;
                    const count = hasRaw ? rawImages.length : (log.imageCount || 0);
                    const thumbUrl = hasRaw ? rawImages[0]?.secureUrl : null;

                    if (count === 0) {
                      return <span className="text-xs text-slate-300">—</span>;
                    }

                    return (
                      <div className="flex items-center justify-center gap-1.5">
                        {thumbUrl && (
                          <img
                            src={thumbUrl}
                            alt="Ảnh minh chứng"
                            className="w-8 h-8 rounded-lg object-cover border border-slate-200 shrink-0"
                          />
                        )}
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full whitespace-nowrap">
                          <ImageIcon size={11} />
                          {count} ảnh
                        </span>
                      </div>
                    );
                  })()}
                </td>
                {/* Actions */}
                <td className="px-4 py-4 text-center">
                  <div className="flex items-center justify-center gap-2 opacity-100 lg:opacity-30 group-hover:opacity-100 transition-opacity duration-150">
                    <button
                      onClick={() => onEdit && onEdit(log)}
                      title="Sửa nhật ký"
                      className="w-8 h-8 flex items-center justify-center rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-600 hover:bg-emerald-100 hover:border-emerald-400 transition-all"
                    >
                      <Pencil size={14} />
                    </button>
                    <button
                      onClick={() => onDelete && onDelete(log)}
                      title="Xóa nhật ký"
                      className="w-8 h-8 flex items-center justify-center rounded-lg border border-red-200 bg-red-50 text-red-500 hover:bg-red-100 hover:border-red-400 transition-all"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* ── Mobile Card View (md:hidden) ─────────────────────────────── */}
      <div className="md:hidden divide-y divide-slate-100 p-2 space-y-2.5">
        {logs.map((log, idx) => {
          const rawImages = log._raw?.images;
          const hasRaw = Array.isArray(rawImages) && rawImages.length > 0;
          const count = hasRaw ? rawImages.length : (log.imageCount || 0);
          const thumbUrl = hasRaw ? rawImages[0]?.secureUrl : null;

          return (
            <div key={log.id || log._raw?._id || log._id || `log-card-${idx}`} className="p-3.5 bg-slate-50/70 border border-slate-200/80 rounded-2xl flex flex-col gap-2.5 shadow-2xs">
              {/* Header: Activity Badge + Date */}
              <div className="flex items-center justify-between gap-2">
                <ActivityBadge type={log.activityType} />
                <span className="text-[11px] font-semibold text-slate-500 flex items-center gap-1">
                  <Calendar size={11} className="text-slate-400" />
                  {log.date} {log.time && `(${log.time})`}
                </span>
              </div>

              {/* Area & Performer */}
              <div className="flex items-center justify-between text-xs text-slate-600 font-medium">
                <span className="flex items-center gap-1 text-slate-800 font-bold truncate">
                  <MapPin size={13} className="text-emerald-600 shrink-0" />
                  {log.area}
                </span>
                {log.performer && (
                  <span className="flex items-center gap-1 text-slate-500 shrink-0">
                    <User size={12} />
                    {log.performer}
                  </span>
                )}
              </div>

              {/* Content */}
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed line-clamp-3 bg-white p-2.5 rounded-xl border border-slate-100">
                {log.content}
              </p>

              {/* Images & Actions row */}
              <div className="flex items-center justify-between pt-1 border-t border-slate-100">
                <div>
                  {count > 0 ? (
                    <div className="flex items-center gap-1.5">
                      {thumbUrl && (
                        <img
                          src={thumbUrl}
                          alt="Ảnh đính kèm"
                          className="w-7 h-7 rounded-lg object-cover border border-slate-200"
                        />
                      )}
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200/60">
                        <ImageIcon size={10} /> {count} ảnh
                      </span>
                    </div>
                  ) : (
                    <span className="text-[11px] text-slate-400 italic">Không có ảnh</span>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => onEdit && onEdit(log)}
                    className="flex items-center justify-center p-2 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 min-w-[40px] min-h-[40px]"
                    title="Sửa nhật ký"
                    aria-label="Sửa nhật ký"
                  >
                    <Pencil size={15} />
                  </button>
                  <button
                    onClick={() => onDelete && onDelete(log)}
                    className="flex items-center justify-center p-2 rounded-xl bg-rose-50 text-rose-600 border border-rose-200 min-w-[40px] min-h-[40px]"
                    title="Xóa nhật ký"
                    aria-label="Xóa nhật ký"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
