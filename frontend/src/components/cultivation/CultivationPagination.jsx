import { ChevronLeft, ChevronRight, ChevronDown } from 'lucide-react';

const PAGE_SIZES = [10, 20, 50];

/** The page-size select is shown only when `onPerPageChange` is given. */
export default function CultivationPagination({ total, page, perPage, totalPages, onPageChange, onPerPageChange, itemLabel = 'khu canh tác', disabled = false }) {
  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-4 py-3">
      <p className="text-sm text-slate-500">
        Hiển thị <span className="font-bold text-slate-700">{total === 0 ? 0 : (page - 1) * perPage + 1} – {Math.min(page * perPage, total)}</span> trong tổng số{' '}
        <span className="font-bold text-slate-700">{total}</span> {itemLabel}
      </p>

      <div className="flex items-center gap-3">
        {/* Per page select */}
        {onPerPageChange && (
          <div className="relative hidden sm:block">
            <select aria-label="Số khu mỗi trang" value={perPage} disabled={disabled} onChange={e => onPerPageChange(Number(e.target.value))} className="appearance-none pl-3 pr-7 py-2 border border-slate-200 rounded-xl text-xs text-slate-600 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-400/30 cursor-pointer">
              {PAGE_SIZES.map(size => <option key={size} value={size}>{size} / trang</option>)}
            </select>
            <ChevronDown size={12} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          </div>
        )}

        {/* Pagination buttons */}
        <div className="flex items-center gap-1">
          <button 
            type="button"
            aria-label="Trang trước"
            onClick={() => onPageChange(page - 1)}
            disabled={disabled || page <= 1}
            className="w-9 h-9 flex items-center justify-center rounded-xl border border-slate-200 text-slate-400 hover:text-emerald-600 hover:border-emerald-300 transition-colors disabled:opacity-40"
          >
            <ChevronLeft size={16} />
          </button>
          <button type="button" aria-label={`Trang ${page}`} aria-current="page" className="min-w-9 h-9 px-2 flex items-center justify-center rounded-xl bg-emerald-600 text-white text-sm font-bold shadow-sm">
            {page}
          </button>
          <button 
            type="button"
            aria-label="Trang sau"
            onClick={() => onPageChange(page + 1)}
            disabled={disabled || page >= totalPages}
            className="w-9 h-9 flex items-center justify-center rounded-xl border border-slate-200 text-slate-400 hover:text-emerald-600 hover:border-emerald-300 transition-colors disabled:opacity-40"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
