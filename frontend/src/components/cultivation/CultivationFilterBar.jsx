import { useState } from 'react';
import { CROP_OPTIONS } from '../../utils/cropTypes';
import { Search, ChevronDown, LayoutGrid, List, SlidersHorizontal, X } from 'lucide-react';

export default function CultivationFilterBar({
  search, onSearchChange,
  statusFilter, onStatusChange,
  cropFilter, onCropChange,
  sortBy, onSortChange,
  viewMode, onViewModeChange,
}) {
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  // Đếm số lượng bộ lọc đang kích hoạt (khác mặc định)
  const activeFilterCount = (statusFilter !== 'all' ? 1 : 0) + (cropFilter !== 'all' ? 1 : 0) + (sortBy !== 'newest' ? 1 : 0);

  const resetFilters = () => {
    onStatusChange('all');
    onCropChange('all');
    onSortChange('newest');
  };

  return (
    <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200 shadow-xs p-3 sm:p-4">
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-2.5 sm:gap-3">

        {/* Search bar + Mobile filter toggle */}
        <div className="flex items-center gap-2 w-full lg:w-72 shrink-0">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Tìm khu canh tác..."
              className="w-full pl-9 pr-8 py-2.5 bg-slate-50 focus:bg-white border border-slate-200 rounded-xl text-base sm:text-sm placeholder-slate-400 text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-400/20 focus:border-emerald-500 transition-all min-h-[44px]"
            />
            {search && (
              <button
                onClick={() => onSearchChange('')}
                aria-label="Xóa từ khóa"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* Toggle filter button for mobile */}
          <button
            onClick={() => setShowMobileFilters(prev => !prev)}
            className={`lg:hidden flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl border font-bold text-xs transition-all min-h-[44px] shrink-0 ${
              showMobileFilters || activeFilterCount > 0
                ? 'bg-emerald-50 text-emerald-800 border-emerald-300 ring-2 ring-emerald-400/20'
                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
            }`}
            aria-label="Mở bộ lọc"
          >
            <SlidersHorizontal size={15} />
            <span>Lọc</span>
            {activeFilterCount > 0 && (
              <span className="w-5 h-5 rounded-full bg-emerald-600 text-white text-[10px] flex items-center justify-center ml-0.5">
                {activeFilterCount}
              </span>
            )}
          </button>

          {/* View Mode Toggle for Mobile */}
          <div className="flex lg:hidden items-center bg-slate-100 p-1 rounded-xl shrink-0">
            <button
              onClick={() => onViewModeChange('grid')}
              className={`p-2 rounded-lg transition-all min-h-[36px] min-w-[36px] flex items-center justify-center ${
                viewMode === 'grid' ? 'bg-white shadow-xs text-emerald-600' : 'text-slate-400'
              }`}
              title="Dạng lưới"
            >
              <LayoutGrid size={16} />
            </button>
            <button
              onClick={() => onViewModeChange('list')}
              className={`p-2 rounded-lg transition-all min-h-[36px] min-w-[36px] flex items-center justify-center ${
                viewMode === 'list' ? 'bg-white shadow-xs text-emerald-600' : 'text-slate-400'
              }`}
              title="Dạng danh sách"
            >
              <List size={16} />
            </button>
          </div>
        </div>

        {/* Divider for Desktop */}
        <div className="hidden lg:block h-7 w-px bg-slate-200 shrink-0" />

        {/* Filters: Hidden on mobile unless expanded, always visible on lg */}
        <div className={`${showMobileFilters ? 'block' : 'hidden'} lg:block w-full flex-1 pt-2 lg:pt-0 border-t lg:border-t-0 border-slate-100`}>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:flex lg:flex-wrap items-center gap-2 lg:gap-3">

            {/* Status Filter */}
            <div className="flex flex-col gap-1 flex-1 min-w-[120px]">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-1">Trạng thái</span>
              <div className="relative">
                <select
                  value={statusFilter}
                  onChange={(e) => onStatusChange(e.target.value)}
                  className="w-full appearance-none pl-3 pr-7 py-2 bg-slate-50 border border-slate-200 rounded-xl text-base sm:text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-400/20 focus:border-emerald-500 cursor-pointer min-h-[44px]"
                >
                  <option value="all">Tất cả trạng thái</option>
                  <option value="active">Đang canh tác</option>
                  <option value="paused">Tạm dừng</option>
                </select>
                <ChevronDown size={14} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              </div>
            </div>

            {/* Crop Type Filter */}
            <div className="flex flex-col gap-1 flex-1 min-w-[120px]">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-1">Loại cây</span>
              <div className="relative">
                <select
                  aria-label="Loại cây"
                  value={cropFilter}
                  onChange={(e) => onCropChange(e.target.value)}
                  className="w-full appearance-none pl-3 pr-7 py-2 bg-slate-50 border border-slate-200 rounded-xl text-base sm:text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-400/20 focus:border-emerald-500 cursor-pointer min-h-[44px]"
                >
                  <option value="all">Tất cả loại cây</option>
                  {CROP_OPTIONS.map(({ value, label }) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
                <ChevronDown size={14} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              </div>
            </div>

            {/* Sort Order */}
            <div className="flex flex-col gap-1 flex-1 min-w-[120px] col-span-2 sm:col-span-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-1">Sắp xếp</span>
              <div className="relative">
                <select
                  value={sortBy}
                  onChange={(e) => onSortChange(e.target.value)}
                  className="w-full appearance-none pl-3 pr-7 py-2 bg-slate-50 border border-slate-200 rounded-xl text-base sm:text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-400/20 focus:border-emerald-500 cursor-pointer min-h-[44px]"
                >
                  <option value="newest">Mới nhất</option>
                  <option value="area">Diện tích lớn nhất</option>
                  <option value="name">Tên A-Z</option>
                </select>
                <ChevronDown size={14} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              </div>
            </div>

            {/* Reset button for mobile */}
            {activeFilterCount > 0 && (
              <div className="col-span-2 sm:col-span-3 lg:hidden flex justify-end mt-1">
                <button
                  onClick={resetFilters}
                  className="text-xs font-bold text-rose-600 hover:text-rose-700 py-1 px-2"
                >
                  Đặt lại bộ lọc
                </button>
              </div>
            )}

            {/* Desktop View toggle */}
            <div className="hidden lg:flex items-end ml-auto gap-2">
              <div className="flex items-center bg-slate-100 p-1 rounded-xl">
                <button
                  onClick={() => onViewModeChange('grid')}
                  className={`p-2 rounded-lg transition-all ${
                    viewMode === 'grid' ? 'bg-white shadow-xs text-emerald-600' : 'text-slate-400 hover:text-slate-600'
                  }`}
                  title="Dạng lưới"
                >
                  <LayoutGrid size={16} />
                </button>
                <button
                  onClick={() => onViewModeChange('list')}
                  className={`p-2 rounded-lg transition-all ${
                    viewMode === 'list' ? 'bg-white shadow-xs text-emerald-600' : 'text-slate-400 hover:text-slate-600'
                  }`}
                  title="Dạng danh sách"
                >
                  <List size={16} />
                </button>
              </div>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}
