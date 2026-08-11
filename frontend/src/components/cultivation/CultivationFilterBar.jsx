import React from 'react';
import { Search, ChevronDown, LayoutGrid, List, Map } from 'lucide-react';

export default function CultivationFilterBar({
  search, onSearchChange,
  statusFilter, onStatusChange,
  cropFilter, onCropChange,
  sortBy, onSortChange,
  viewMode, onViewModeChange,
}) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm px-4 sm:px-5 py-4">
      <div className="flex flex-col lg:flex-row items-start lg:items-center gap-3">

        {/* Search */}
        <div className="relative w-full lg:w-64 shrink-0">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Tìm kiếm khu canh tác..."
            className="w-full pl-9 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm placeholder-slate-400 text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-400/30 focus:border-emerald-400 transition-all min-h-[44px]"
          />
        </div>

        {/* Divider */}
        <div className="hidden lg:block h-6 w-px bg-slate-200" />

        {/* Filters: 2-col grid ở mobile, flex-row ở lg */}
        <div className="w-full flex-1">
          <div className="grid grid-cols-2 lg:flex lg:flex-wrap items-center gap-2 lg:gap-3">

            {/* Status */}
            <div className="flex flex-col gap-0.5">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide px-1">Trạng thái</span>
              <div className="relative">
                <select
                  value={statusFilter}
                  onChange={(e) => onStatusChange(e.target.value)}
                  className="w-full appearance-none pl-3 pr-7 py-2 border border-slate-200 rounded-xl text-sm text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-400/30 cursor-pointer min-h-[44px]"
                >
                  <option value="all">Tất cả</option>
                  <option value="active">Hoạt động</option>
                  <option value="paused">Tạm dừng</option>
                </select>
                <ChevronDown size={13} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              </div>
            </div>

            {/* Crop type */}
            <div className="flex flex-col gap-0.5">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide px-1">Loại cây</span>
              <div className="relative">
                <select
                  value={cropFilter}
                  onChange={(e) => onCropChange(e.target.value)}
                  className="w-full appearance-none pl-3 pr-7 py-2 border border-slate-200 rounded-xl text-sm text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-400/30 cursor-pointer min-h-[44px]"
                >
                  <option value="all">Tất cả</option>
                  <option value="Sầu riêng">Sầu riêng</option>
                  <option value="Lúa">Lúa</option>
                  <option value="Mì / sắn">Mì / sắn</option>
                </select>
                <ChevronDown size={13} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              </div>
            </div>

            {/* Sort */}
            <div className="flex flex-col gap-0.5">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide px-1">Sắp xếp</span>
              <div className="relative">
                <select
                  value={sortBy}
                  onChange={(e) => onSortChange(e.target.value)}
                  className="w-full appearance-none pl-3 pr-7 py-2 border border-slate-200 rounded-xl text-sm text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-400/30 cursor-pointer min-h-[44px]"
                >
                  <option value="newest">Mới nhất</option>
                  <option value="area">Diện tích lớn nhất</option>
                  <option value="name">Tên A-Z</option>
                </select>
                <ChevronDown size={13} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              </div>
            </div>

            {/* View toggle + map — hàng riêng ở mobile, inline ở lg */}
            <div className="flex items-end gap-2">
              <div className="flex flex-col gap-0.5 flex-1 min-w-0">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide px-1 opacity-0 select-none">-</span>
                <div className="flex items-center gap-1">
                  <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
                    <button
                      onClick={() => onViewModeChange('grid')}
                      className={`p-2 rounded-lg transition-all ${viewMode === 'grid' ? 'bg-white shadow-sm text-emerald-600' : 'text-slate-400 hover:text-slate-600'}`}
                      title="Dạng lưới"
                    >
                      <LayoutGrid size={16} />
                    </button>
                    <button
                      onClick={() => onViewModeChange('list')}
                      className={`p-2 rounded-lg transition-all ${viewMode === 'list' ? 'bg-white shadow-sm text-emerald-600' : 'text-slate-400 hover:text-slate-600'}`}
                      title="Dạng danh sách"
                    >
                      <List size={16} />
                    </button>
                  </div>
                  <button className="flex items-center justify-center gap-1 px-3 py-2 border border-slate-200 text-slate-600 hover:text-emerald-600 hover:border-emerald-300 rounded-xl text-sm font-semibold transition-all min-h-[44px] shrink-0">
                    <Map size={15} />
                    <span className="hidden sm:inline">Bản đồ</span>
                  </button>
                </div>
              </div>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}
