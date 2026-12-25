import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, FolderOpen, AlertCircle } from 'lucide-react';
import apiClient from '../services/apiClient';
import { useAuth } from '../contexts/AuthContext';
import { authStorage } from '../utils/authStorage';
import { deleteErrorMessage, isRecordConflict } from '../utils/recordConflict';
import { cropCodeToLabel, cropLabelToCode } from '../utils/cropTypes';
import { STAGE_LABELS, AREA_STATUS_LABELS } from '../utils/labels';
import { formatArea } from '../utils/formatUtils';

import CultivationHero from '../components/cultivation/CultivationHero';
import CultivationFilterBar from '../components/cultivation/CultivationFilterBar';
import CultivationAreaCard from '../components/cultivation/CultivationAreaCard';
import CultivationPagination from '../components/cultivation/CultivationPagination';

// Local image imports
import durianImg   from '../assets/images/cultivation/durian-field.webp';
import riceImg     from '../assets/images/cultivation/rice-field.webp';
import cassavaImg  from '../assets/images/cultivation/cassava-field.webp';

const getFallbackImage = (cropType) => {
  if (cropType === 'rice') return riceImg;
  if (cropType === 'cassava') return cassavaImg;
  return durianImg;
};

export default function CultivationAreaListPage() {
  const navigate = useNavigate();
  const { user, token, sessionRevision } = useAuth();
  const currentUserId = user?._id || user?.id;

  const [areas, setAreas] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [apiError, setApiError] = useState(null);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [cropFilter, setCropFilter] = useState('all');
  const [sortBy, setSortBy] = useState('newest');
  const [viewMode, setViewMode] = useState('grid');

  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [debouncedSearch, setDebouncedSearch] = useState('');

  // Hero stats – computed from ALL non-archived areas (independent of current filters/page)
  const [heroStats, setHeroStats] = useState(null);

  const archiveSeqRef = useRef(0);
  const statsReqSeqRef = useRef(0);
  const fetchReqSeqRef = useRef(0);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // When session/user changes, invalidate pending requests
  useEffect(() => {
    archiveSeqRef.current++;
    statsReqSeqRef.current++;
    fetchReqSeqRef.current++;
  }, [sessionRevision, token, currentUserId]);

  const fetchHeroStats = async () => {
    const seq = ++statsReqSeqRef.current;
    const reqToken = authStorage.getToken();
    const reqRev = authStorage.getRevision();
    try {
      const response = await apiClient.get('/cultivation-areas/stats');
      if (!isMountedRef.current) return;
      if (seq !== statsReqSeqRef.current) return;
      if (authStorage.getToken() !== reqToken || authStorage.getRevision() !== reqRev) return;

      const d = response.data?.data;
      if (d) {
        setHeroStats({
          totalAreas: d.totalAreas ?? 0,
          totalArea: d.totalAreaHa ?? 0,
          uniqueCropTypes: d.uniqueCropTypes ?? 0,
        });
      }
    } catch {
      // Keep heroStats null – hero will show '–'
    }
  };

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search);
    }, 500);
    return () => clearTimeout(handler);
  }, [search]);

  // An empty list goes back to loading in the same render as a filter change, so it is never read as "no data".
  const viewKey = JSON.stringify([debouncedSearch, statusFilter, cropFilter, sortBy, page, perPage]);
  const [loadedView, setLoadedView] = useState(viewKey);
  if (loadedView !== viewKey) {
    setLoadedView(viewKey);
    if (areas.length === 0) setIsLoading(true);
  }

  const fetchAreas = useCallback(async () => {
    const seq = ++fetchReqSeqRef.current;
    const reqToken = authStorage.getToken();
    const reqRev = authStorage.getRevision();
    setIsLoading(true);
    setApiError(null);
    try {
      const params = new URLSearchParams();
      if (debouncedSearch) params.append('search', debouncedSearch);
      if (statusFilter !== 'all') params.append('status', statusFilter);
      if (cropFilter !== 'all') params.append('cropType', cropFilter);
      
      let apiSortBy = 'newest';
      if (sortBy === 'name') apiSortBy = 'name_asc';
      else if (sortBy === 'area') apiSortBy = 'area_desc';
      params.append('sort', apiSortBy);
      
      params.append('page', page);
      params.append('limit', perPage);

      const response = await apiClient.get(`/cultivation-areas?${params.toString()}`);
      if (!isMountedRef.current) return;
      if (seq !== fetchReqSeqRef.current) return;
      if (authStorage.getToken() !== reqToken || authStorage.getRevision() !== reqRev) return;

      const { items, pagination } = response.data?.data ?? {};
      if (!Array.isArray(items) || !Number.isInteger(pagination?.totalItems)
          || pagination.totalItems < items.length || !Number.isInteger(pagination.totalPages)
          || pagination.totalPages < 0 || (pagination.page != null && pagination.page !== page)
          || items.some(item => !item || !(item.id || item._id)
            || (cropFilter !== 'all' && cropLabelToCode(item.cropType) !== cropFilter))) {
        throw new Error('Invalid cultivation area results');
      }
      const lastPage = Math.max(1, pagination.totalPages);
      if (page > lastPage) {
        // The records of this page are gone: move to the last page that exists.
        setPage(lastPage);
        return;
      }
      setTotalItems(pagination.totalItems);
      setTotalPages(pagination.totalPages || 1);
      
      const mapped = items.map(item => ({
        ...item,
        id: item.id || item._id,
        name: item.name || 'Chưa nhập',
        location: item.location || 'Chưa nhập',
        area: formatArea(item.areaSize, item.areaUnit || 'ha'),
        cropType: typeof item.cropType === 'string' ? cropCodeToLabel(item.cropType.trim()) : '',
        cropTypeCode: item.cropType,
        currentStage: STAGE_LABELS[item.currentStage] || item.currentStage,
        createdDate: new Date(item.createdAt).toLocaleDateString('vi-VN'),
        startDateRaw: item.startDate,
        startDate: item.startDate ? new Date(item.startDate).toLocaleDateString('vi-VN') : null,
        expectedHarvestDateRaw: item.expectedHarvestDate,
        expectedHarvestDate: item.expectedHarvestDate ? new Date(item.expectedHarvestDate).toLocaleDateString('vi-VN') : null,
        plantCount: item.plantCount,
        image: item.image?.secureUrl || getFallbackImage(item.cropType),
        status: AREA_STATUS_LABELS[item.status] || item.status,
        statusCode: item.status,
      }));
      
      setAreas(mapped);
    } catch (error) {
      if (!isMountedRef.current) return;
      if (seq !== fetchReqSeqRef.current) return;
      if (authStorage.getToken() !== reqToken || authStorage.getRevision() !== reqRev) return;
      if (error.response?.status === 401) {
        setApiError('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
      } else {
        setApiError('Không thể tải danh sách khu canh tác. Vui lòng thử lại.');
      }
    } finally {
      if (isMountedRef.current && seq === fetchReqSeqRef.current) {
        setIsLoading(false);
      }
    }
  }, [debouncedSearch, statusFilter, cropFilter, sortBy, page, perPage]);

  useEffect(() => {
    fetchAreas();
  }, [fetchAreas]);

  // Fetch summary stats independently from /api/cultivation-areas/stats
  useEffect(() => {
    fetchHeroStats();
  }, []);

  // ── Handlers ─────────────────────────────────────────────────────
  const handleAddNew  = () => navigate('/cultivation-areas/create');
  const handleView    = (area) => navigate(`/cultivation-areas/${area.id || area._id}`);
  
  const handleEdit    = (area) => {
    navigate(`/cultivation-areas/${area.id || area._id}/edit`);
  };

  const handleDelete  = async (area) => {
    if (window.confirm('Bạn có chắc muốn xóa khu canh tác này không? Dữ liệu sẽ được lưu trữ và không hiển thị trong danh sách.')) {
      const seq = ++archiveSeqRef.current;
      const reqToken = authStorage.getToken();
      const reqRev = authStorage.getRevision();
      const reqUser = authStorage.getUser();
      const reqUserId = reqUser?._id || reqUser?.id;

      const isCurrentArchive = () => {
        if (!isMountedRef.current) return false;
        if (seq !== archiveSeqRef.current) return false;
        const curToken = authStorage.getToken();
        const curRev = authStorage.getRevision();
        const curUser = authStorage.getUser();
        const curUserId = curUser?._id || curUser?.id;
        return (curToken === reqToken && curRev === reqRev && curUserId === reqUserId);
      };

      try {
        const targetId = String(area.id || area._id || '');
        await apiClient.patch(`/cultivation-areas/${targetId}/archive`, { version: area.version });

        if (!isCurrentArchive()) return;

        alert('Đã xóa khu canh tác.');

        setAreas((prev) => prev.filter((a) => String(a.id || a._id) !== targetId));
        
        if (areas.length <= 1 && page > 1) {
          setPage((prev) => Math.max(1, prev - 1));
        } else {
          fetchAreas();
        }
        await fetchHeroStats();
      } catch (error) {
        if (!isCurrentArchive()) return;
        if (error.response?.status === 401) {
          alert('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
        } else if (error.response?.status === 404) {
          alert('Không tìm thấy khu canh tác.');
        } else if (isRecordConflict(error)) {
          await fetchAreas();
          alert(deleteErrorMessage(error));
        } else {
          alert('Không thể xóa khu canh tác. Vui lòng thử lại.');
        }
      }
    }
  };

  const isFiltered = Boolean(debouncedSearch.trim()) || statusFilter !== 'all' || cropFilter !== 'all';
  const handleClearFilters = () => {
    setSearch('');
    setDebouncedSearch('');
    setStatusFilter('all');
    setCropFilter('all');
    setPage(1);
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
        <div role="alert" className="bg-red-50 text-red-600 p-4 rounded-xl border border-red-100 flex items-center gap-2">
          <AlertCircle size={20} className="shrink-0" />
          <span>{apiError}</span>
          <button type="button" onClick={() => { fetchAreas(); fetchHeroStats(); }} className="ml-auto shrink-0 px-2 min-h-[36px] font-bold underline">Thử lại</button>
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
          {(areas.length > 0 || isFiltered) && (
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
              <h3 className="text-xl font-extrabold text-slate-800 mb-2">
                {isFiltered ? 'Không tìm thấy khu canh tác phù hợp' : 'Bạn chưa có khu canh tác nào'}
              </h3>
              <p className="text-slate-500 text-sm max-w-sm leading-relaxed mb-6">
                {isFiltered
                  ? 'Hãy thử thay đổi từ khóa hoặc bộ lọc.'
                  : 'Hãy tạo khu canh tác đầu tiên để bắt đầu quản lý mùa vụ.'}
              </p>
              {isFiltered ? (
                <button
                  onClick={handleClearFilters}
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
              perPage={perPage}
              totalPages={totalPages}
              onPageChange={setPage}
              onPerPageChange={(size) => { setPerPage(size); setPage(1); }}
            />
          )}
        </>
      )}

    </div>
  );
}
