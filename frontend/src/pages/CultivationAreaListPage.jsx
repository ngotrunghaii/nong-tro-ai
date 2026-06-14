import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, FolderOpen } from 'lucide-react';

import CultivationHero from '../components/cultivation/CultivationHero';
import CultivationFilterBar from '../components/cultivation/CultivationFilterBar';
import CultivationAreaCard from '../components/cultivation/CultivationAreaCard';
import CultivationPagination from '../components/cultivation/CultivationPagination';

// Local image imports
import durianImg   from '../assets/images/cultivation/durian-field.png';
import riceImg     from '../assets/images/cultivation/rice-field.png';
import cassavaImg  from '../assets/images/cultivation/cassava-field.png';

// ── Mock data ────────────────────────────────────────────────────────
const MOCK_AREAS = [
  {
    id: 1,
    name: 'Vườn sầu riêng chính',
    status: 'Hoạt động',
    location: 'Khu 1 • Ấp Tân Lợi, xã Tân Bình',
    area: '2.5 ha',
    cropType: 'Sầu riêng',
    createdDate: '01/04/2026',
    image: durianImg,
  },
  {
    id: 2,
    name: 'Ruộng lúa số 3',
    status: 'Hoạt động',
    location: 'Khu 2 • Ấp Hòa Phú, xã Hòa Khánh',
    area: '1.2 ha',
    cropType: 'Lúa',
    createdDate: '15/04/2026',
    image: riceImg,
  },
  {
    id: 3,
    name: 'Rẫy mì sau nhà',
    status: 'Hoạt động',
    location: 'Khu 3 • Ấp Tân Thành, xã Tân Bình',
    area: '1.6 ha',
    cropType: 'Mì / sắn',
    createdDate: '10/05/2026',
    image: cassavaImg,
  },
];

export default function CultivationAreaListPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [cropFilter, setCropFilter] = useState('all');
  const [sortBy, setSortBy] = useState('newest');
  const [viewMode, setViewMode] = useState('grid');

  // ── Client-side filtering (mock) ─────────────────────────────────
  const filteredAreas = useMemo(() => {
    let result = MOCK_AREAS;

    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(
        (a) =>
          a.name.toLowerCase().includes(q) ||
          a.location.toLowerCase().includes(q) ||
          a.cropType.toLowerCase().includes(q)
      );
    }

    if (statusFilter !== 'all') {
      const map = { active: 'Hoạt động', paused: 'Tạm dừng' };
      result = result.filter((a) => a.status === map[statusFilter]);
    }

    if (cropFilter !== 'all') {
      result = result.filter((a) => a.cropType === cropFilter);
    }

    if (sortBy === 'name') {
      result = [...result].sort((a, b) => a.name.localeCompare(b.name));
    } else if (sortBy === 'area') {
      result = [...result].sort((a, b) => parseFloat(b.area) - parseFloat(a.area));
    }

    return result;
  }, [search, statusFilter, cropFilter, sortBy]);

  // ── Handlers (UI only, no API yet) ───────────────────────────────
  const handleAddNew  = () => navigate('/cultivation-areas/create');
  const handleView    = (area) => console.log('[UI] Xem chi tiết:', area.name);
  const handleEdit    = (area) => console.log('[UI] Sửa:', area.name);
  const handleDelete  = (area) => console.log('[UI] Xóa:', area.name);

  return (
    <div className="space-y-6">

      {/* ── HERO ─────────────────────────────────────────────────── */}
      <CultivationHero onAddNew={handleAddNew} />

      {/* ── FILTER TOOLBAR ──────────────────────────────────────── */}
      <CultivationFilterBar
        search={search}             onSearchChange={setSearch}
        statusFilter={statusFilter} onStatusChange={setStatusFilter}
        cropFilter={cropFilter}     onCropChange={setCropFilter}
        sortBy={sortBy}             onSortChange={setSortBy}
        viewMode={viewMode}         onViewModeChange={setViewMode}
      />

      {/* ── RESULT COUNT ────────────────────────────────────────── */}
      {filteredAreas.length > 0 && (
        <p className="text-sm text-slate-500 px-1">
          Tìm thấy <span className="font-bold text-slate-700">{filteredAreas.length}</span> khu canh tác
        </p>
      )}

      {/* ── CARD GRID / LIST ────────────────────────────────────── */}
      {filteredAreas.length > 0 ? (
        <div className={
          viewMode === 'grid'
            ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6'
            : 'flex flex-col gap-4'
        }>
          {filteredAreas.map((area) => (
            <CultivationAreaCard
              key={area.id}
              area={area}
              onView={handleView}
              onEdit={handleEdit}
              onDelete={handleDelete}
            />
          ))}
        </div>
      ) : (
        /* ── EMPTY STATE ─────────────────────────────────────────── */
        <div className="bg-white rounded-2xl border-2 border-dashed border-slate-200 py-20 flex flex-col items-center text-center px-6">
          <div className="w-16 h-16 bg-slate-100 rounded-2xl flex items-center justify-center mb-4 text-slate-400">
            <FolderOpen size={32} strokeWidth={1.5} />
          </div>
          <h3 className="text-xl font-extrabold text-slate-800 mb-2">Chưa có khu canh tác nào</h3>
          <p className="text-slate-500 text-sm max-w-sm leading-relaxed mb-6">
            {search || statusFilter !== 'all' || cropFilter !== 'all'
              ? 'Không có kết quả phù hợp với bộ lọc. Hãy thử thay đổi tiêu chí tìm kiếm.'
              : 'Hãy tạo khu canh tác đầu tiên để bắt đầu theo dõi mùa vụ của bạn.'}
          </p>
          {(search || statusFilter !== 'all' || cropFilter !== 'all') ? (
            <button
              onClick={() => { setSearch(''); setStatusFilter('all'); setCropFilter('all'); }}
              className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-sm font-bold transition-colors"
            >
              Xóa bộ lọc
            </button>
          ) : (
            <button
              onClick={handleAddNew}
              className="flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-bold transition-colors shadow-sm"
            >
              <Plus size={16} /> Thêm khu canh tác mới
            </button>
          )}
        </div>
      )}

      {/* ── PAGINATION ──────────────────────────────────────────── */}
      {filteredAreas.length > 0 && (
        <CultivationPagination total={filteredAreas.length} page={1} perPage={10} />
      )}

    </div>
  );
}
