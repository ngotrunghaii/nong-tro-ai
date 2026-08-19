import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, FolderOpen, AlertCircle } from 'lucide-react';
import apiClient from '../services/apiClient';

import CultivationHero from '../components/cultivation/CultivationHero';
import CultivationFilterBar from '../components/cultivation/CultivationFilterBar';
import CultivationAreaCard from '../components/cultivation/CultivationAreaCard';
import CultivationPagination from '../components/cultivation/CultivationPagination';

// Local image imports
import durianImg   from '../assets/images/cultivation/durian-field.webp';
import riceImg     from '../assets/images/cultivation/rice-field.webp';
import cassavaImg  from '../assets/images/cultivation/cassava-field.webp';

const CROP_LABELS = {
  durian: "Sầu riêng",
  rice: "Lúa",
  cassava: "Mì / sắn",
  corn: "Bắp",
  vegetable: "Rau màu",
  fruit: "Cây ăn trái",
  coffee: "Cà phê",
  pepper: "Hồ tiêu",
  other: "Khác",
};

const STAGE_LABELS = {
  planning: "Chuẩn bị",
  seedling: "Ươm giống",
  growing: "Sinh trưởng",
  flowering: "Ra hoa",
  harvesting: "Thu hoạch",
  completed: "Kết thúc vụ",
};

const STATUS_LABELS = {
  active: "Hoạt động",
  paused: "Tạm dừng",
  archived: "Đã lưu trữ",
};

const getFallbackImage = (cropType) => {
  if (cropType === 'rice') return riceImg;
  if (cropType === 'cassava') return cassavaImg;
  return durianImg;
};

export default function CultivationAreaListPage() {
  const navigate = useNavigate();
  const [areas, setAreas] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [apiError, setApiError] = useState(null);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [cropFilter, setCropFilter] = useState('all');
  const [sortBy, setSortBy] = useState('newest');
  const [viewMode, setViewMode] = useState('grid');

  const [page, setPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [debouncedSearch, setDebouncedSearch] = useState('');

  // Hero stats – computed from ALL non-archived areas (independent of current filters/page)
  const [heroStats, setHeroStats] = useState(null);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search);
    }, 500);
    return () => clearTimeout(handler);
  }, [search]);

  const getCropCode = (vietnameseName) => {
    const entry = Object.entries(CROP_LABELS).find(([, val]) => val === vietnameseName);
    return entry ? entry[0] : vietnameseName;
  };

  useEffect(() => {
    async function fetchAreas() {
      setIsLoading(true);
      setApiError(null);
      try {
        const params = new URLSearchParams();
        if (debouncedSearch) params.append('search', debouncedSearch);
        if (statusFilter !== 'all') params.append('status', statusFilter);
        if (cropFilter !== 'all') params.append('cropType', getCropCode(cropFilter));
        
        let apiSortBy = 'newest';
        if (sortBy === 'name') apiSortBy = 'name_asc';
        else if (sortBy === 'area') apiSortBy = 'area_desc';
        params.append('sort', apiSortBy);
        
        params.append('page', page);
        params.append('limit', 10);

        const response = await apiClient.get(`/cultivation-areas?${params.toString()}`);
        const items = response.data.data.items || [];
        setTotalItems(response.data.data.pagination?.totalItems || 0);
        setTotalPages(response.data.data.pagination?.totalPages || 1);
        
        const mapped = items.map(item => ({
          ...item,
          id: item.id,
          name: item.name || 'Chưa nhập',
          location: item.location || 'Chưa nhập',
          area: item.areaSize ? `${item.areaSize} ${item.areaUnit || 'ha'}` : '0 ha',
          cropType: CROP_LABELS[item.cropType] || item.cropType,
          cropTypeCode: item.cropType,
          currentStage: STAGE_LABELS[item.currentStage] || item.currentStage,
          createdDate: new Date(item.createdAt).toLocaleDateString('vi-VN'),
          startDateRaw: item.startDate,
          startDate: item.startDate ? new Date(item.startDate).toLocaleDateString('vi-VN') : null,
          expectedHarvestDateRaw: item.expectedHarvestDate,
          expectedHarvestDate: item.expectedHarvestDate ? new Date(item.expectedHarvestDate).toLocaleDateString('vi-VN') : null,
          plantCount: item.plantCount,
          image: item.image?.secureUrl || getFallbackImage(item.cropType),
          status: STATUS_LABELS[item.status] || item.status,
          statusCode: item.status,
        }));
        
        setAreas(mapped);
      } catch (error) {
        if (error.response?.status === 401) {
          setApiError('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
        } else {
          setApiError('Không thể tải danh sách khu canh tác. Vui lòng thử lại.');
        }
      } finally {
        setIsLoading(false);
      }
    };
    fetchAreas();
  }, [debouncedSearch, statusFilter, cropFilter, sortBy, page]);

  // Fetch summary stats independently (all non-archived areas, no filter)
  useEffect(() => {
    async function fetchHeroStats() {
      try {
        const response = await apiClient.get('/cultivation-areas?limit=200');
        const items = response.data.data.items || [];
        const totalAreas = response.data.data.pagination?.totalItems ?? items.length;
        const totalArea = parseFloat(
          items.reduce((sum, item) => sum + (Number(item.areaSize) || 0), 0).toFixed(2)
        );
        const uniqueCropTypes = new Set(items.map((item) => item.cropType).filter(Boolean)).size;
        setHeroStats({ totalAreas, totalArea, uniqueCropTypes, alerts: 0 });
      } catch {
        // Keep heroStats null – hero will show '–'
      }
    }
    fetchHeroStats();
  }, []);

  // ── Handlers (UI only, no API yet) ───────────────────────────────
  const handleAddNew  = () => navigate('/cultivation-areas/create');
  const handleView    = (area) => navigate(`/cultivation-areas/${area.id}`);
  
  const handleEdit    = (area) => {
    navigate(`/cultivation-areas/${area.id || area._id}/edit`);
  };

  const handleDelete  = async (area) => {
    if (window.confirm('Bạn có chắc muốn xóa khu canh tác này không? Dữ liệu sẽ được lưu trữ và không hiển thị trong danh sách.')) {
      try {
        await apiClient.patch(`/cultivation-areas/${area.id || area._id}/archive`);
        alert('Đã xóa khu canh tác.');
        setAreas((prev) => prev.filter((a) => a.id !== area.id && a._id !== area._id));
      } catch (error) {
        if (error.response?.status === 401) {
          alert('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
        } else if (error.response?.status === 404) {
          alert('Không tìm thấy khu canh tác.');
        } else {
          alert('Không thể xóa khu canh tác. Vui lòng thử lại.');
        }
      }
    }
  };

  return (
    <div className="space-y-6">

      {/* ── HERO ─────────────────────────────────────────────────── */}
      <CultivationHero onAddNew={handleAddNew} stats={heroStats} />

      {/* ── FILTER TOOLBAR ──────────────────────────────────────── */}
      <CultivationFilterBar
        search={search}             onSearchChange={(val) => { setSearch(val); setPage(1); }}
        statusFilter={statusFilter} onStatusChange={(val) => { setStatusFilter(val); setPage(1); }}
        cropFilter={cropFilter}     onCropChange={(val) => { setCropFilter(val); setPage(1); }}
        sortBy={sortBy}             onSortChange={(val) => { setSortBy(val); setPage(1); }}
        viewMode={viewMode}         onViewModeChange={setViewMode}
      />

      {/* ── ERROR & LOADING STATES ───────────────────────────────── */}
      {apiError && (
        <div className="bg-red-50 text-red-600 p-4 rounded-xl border border-red-100 flex items-center gap-2">
          <AlertCircle size={20} />
          <span>{apiError}</span>
        </div>
      )}

      {isLoading ? (
        <div className="flex justify-center items-center py-20 text-slate-400">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600"></div>
          <span className="ml-3">Đang tải danh sách...</span>
        </div>
      ) : !apiError && (
        <>
          {/* ── RESULT COUNT ────────────────────────────────────────── */}
          {areas.length > 0 && (
            <p className="text-sm text-slate-500 px-1">
              Tìm thấy <span className="font-bold text-slate-700">{totalItems}</span> khu canh tác
            </p>
          )}

          {/* ── CARD GRID / LIST ────────────────────────────────────── */}
          {areas.length > 0 ? (
            <div className={
              viewMode === 'grid'
                ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6'
                : 'flex flex-col gap-4'
            }>
              {areas.map((area) => (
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
              <h3 className="text-xl font-extrabold text-slate-800 mb-2">Bạn chưa có khu canh tác nào</h3>
              <p className="text-slate-500 text-sm max-w-sm leading-relaxed mb-6">
                {search || statusFilter !== 'all' || cropFilter !== 'all'
                  ? 'Không có kết quả phù hợp với bộ lọc. Hãy thử thay đổi tiêu chí tìm kiếm.'
                  : 'Hãy tạo khu canh tác đầu tiên để bắt đầu quản lý mùa vụ.'}
              </p>
              {(search || statusFilter !== 'all' || cropFilter !== 'all') ? (
                <button
                  onClick={() => { setSearch(''); setStatusFilter('all'); setCropFilter('all'); setPage(1); }}
                  className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-sm font-bold transition-colors w-full sm:w-auto min-h-[44px]"
                >
                  Xóa bộ lọc
                </button>
              ) : (
                <button
                  onClick={handleAddNew}
                  className="flex items-center justify-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-bold transition-colors shadow-sm w-full sm:w-auto min-h-[44px]"
                >
                  <Plus size={16} /> Thêm khu canh tác mới
                </button>
              )}
            </div>
          )}

          {/* ── PAGINATION ──────────────────────────────────────────── */}
          {areas.length > 0 && (
            <CultivationPagination 
              total={totalItems} 
              page={page} 
              perPage={10} 
              totalPages={totalPages}
              onPageChange={setPage}
            />
          )}
        </>
      )}

    </div>
  );
}
