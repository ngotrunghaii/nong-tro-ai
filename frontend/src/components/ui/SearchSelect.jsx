import { useState } from 'react';
import { ChevronDown, Loader2, Search } from 'lucide-react';
import { foldText } from '../../utils/searchText';

const SEARCH_FROM = 10; // longer lists get a search box

/**
 * Native select for lists that may be long. The selected option is never filtered out.
 *
 * Props: options [{ value, label }], emptyLabel (the "nothing chosen" option), noun ("mùa vụ"),
 * status 'loading' | 'ready' | 'error', onRetry, chevron (for selects styled with appearance-none).
 */
export default function SearchSelect({ id, value, onChange, options, emptyLabel, noun, status = 'ready', onRetry, disabled, className, chevron = false }) {
  const [query, setQuery] = useState('');
  const words = foldText(query).split(/\s+/).filter(Boolean);
  const matches = options.filter(option => words.every(word => foldText(option.label).includes(word)));
  const shown = options.filter(option => option.value === value || matches.includes(option));

  return (
    <div>
      {options.length > SEARCH_FROM && (
        <div className="relative mb-2">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          <input
            type="search"
            aria-label={`Tìm ${noun}`}
            placeholder={`Tìm trong ${options.length} ${noun}...`}
            value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') e.preventDefault(); }}
            disabled={disabled}
            className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-sm text-slate-700 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100 outline-none disabled:opacity-60"
          />
        </div>
      )}
      <div className="relative">
        <select id={id} value={value} onChange={onChange} disabled={disabled} className={className}>
          <option value="">{emptyLabel}</option>
          {shown.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select>
        {chevron && <ChevronDown size={14} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />}
      </div>
      {status === 'loading' && (
        <p role="status" className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-500">
          <Loader2 size={12} className="animate-spin" /> Đang tải {noun}...
        </p>
      )}
      {status === 'error' && (
        <p role="alert" className="mt-1.5 text-xs font-medium text-rose-600">
          Không tải được {noun}.{' '}
          <button type="button" onClick={onRetry} className="font-bold underline">Thử lại</button>
        </p>
      )}
      {status === 'ready' && words.length > 0 && matches.length === 0 && (
        <p className="mt-1.5 text-xs text-slate-500">Không có {noun} phù hợp.</p>
      )}
    </div>
  );
}
