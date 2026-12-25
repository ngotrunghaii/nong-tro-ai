import { useLedgerRequestScope } from '../../hooks/useLedgerRequestScope';
import { Fragment, useState, useEffect, useCallback } from 'react';
import { 
  Map, Search, Filter, Eye, ChevronLeft, ChevronRight, X, AlertCircle
} from 'lucide-react';
import { adminService } from '../../services/adminService';
import useDialogFocus from '../../hooks/useDialogFocus';
import { CROP_OPTIONS, cropCodeToLabel } from '../../utils/cropTypes';
import { formatArea, formatMoney, longNumberClass } from '../../utils/formatUtils';
import { HARVEST_UNIT_LABELS } from '../../utils/harvestUnits';
import { AREA_STATUS_LABELS, FARMING_METHOD_LABELS, STAGE_LABELS, WATER_SOURCE_LABELS, labelOptions } from '../../utils/labels';

// First, last and the pages next to the current one, so that many pages still fit on a phone.
const visiblePages = (page, totalPages) => [...new Set([1, page - 1, page, page + 1, totalPages])]
  .filter(number => number >= 1 && number <= totalPages)
  .sort((a, b) => a - b);

const vnNumber = value => Number(value).toLocaleString('vi-VN');

export default function AdminCultivationAreas() {
  const session = useLedgerRequestScope('admin-areas');
  const [viewSession, setViewSession] = useState(session.key);
  const [page, setPage] = useState(1);
  const [areas, setAreas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [filters, setFilters] = useState({ search: '', status: '', cropType: '' });
  const [searchInput, setSearchInput] = useState('');
  const [selectedArea, setSelectedArea] = useState(null);
  const [areaDetailsData, setAreaDetailsData] = useState(null);
  const [areaDetailsLoading, setAreaDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState('');
  const [detailsModalOpen, setDetailsModalOpen] = useState(false);
  const scope = useLedgerRequestScope(JSON.stringify(['admin-areas-list', page, filters]));
  if (viewSession !== session.key) {
    setViewSession(session.key); setAreas([]); setPage(1); setLoading(true); setError(''); setFilters({ search: '', status: '', cropType: '' }); setSearchInput('');
    setPagination({ page: 1, limit: 10, total: 0, totalPages: 1 }); setSelectedArea(null); setAreaDetailsData(null); setAreaDetailsLoading(false); setDetailsError('');
    setDetailsModalOpen(false);
  }
  useEffect(() => {
    const ticket = session.capture();
    const timer = setTimeout(() => {
      if (session.current(ticket) && searchInput !== filters.search) { setLoading(true); setFilters(prev => ({ ...prev, search: searchInput })); setPage(1); }
    }, 500);
    return () => clearTimeout(timer);
  }, [searchInput, filters.search, session]);
  const fetchAreas = useCallback(() => {
    const ticket = scope.begin('list');
    return adminService.getCultivationAreas({ page, limit: 10, ...filters }).then(res => {
      if (!scope.current(ticket)) return;
      if (!res.success || !Array.isArray(res.data?.cultivationAreas) || !res.data.pagination) throw new Error('Invalid admin list');
      setAreas(res.data.cultivationAreas); setPagination(res.data.pagination); setError('');
    }).catch(() => { if (scope.current(ticket)) setError('Kh\u00f4ng t\u1ea3i \u0111\u01b0\u1ee3c d\u1eef li\u1ec7u qu\u1ea3n tr\u1ecb.');
    }).finally(() => { if (scope.current(ticket)) setLoading(false); });
  }, [scope, page, filters]);
  useEffect(() => { void fetchAreas(); }, [fetchAreas]);
  const handleSearch = e => { e.preventDefault(); };
  const handleFilterChange = (key, value) => { setLoading(true); setFilters(prev => ({ ...prev, [key]: value })); setPage(1); };
  const handlePageChange = value => { if (value >= 1 && value <= pagination.totalPages) { setLoading(true); setPage(value); } };
  const openDetails = async area => {
    const ticket = session.begin('detail');
    setSelectedArea(area); setAreaDetailsData(null); setAreaDetailsLoading(true); setDetailsError('');
    setDetailsModalOpen(true);
    try {
      const res = await adminService.getCultivationAreaDetails(area._id);
      if (!session.current(ticket)) return;
      if (!res.success || !res.data) throw new Error('Invalid admin detail');
      setAreaDetailsData(res.data);
    } catch { if (session.current(ticket)) setDetailsError('Kh\u00f4ng t\u1ea3i \u0111\u01b0\u1ee3c chi ti\u1ebft.');
    } finally { if (session.current(ticket)) setAreaDetailsLoading(false); }
  };
  const closeDetails = () => { session.begin('detail'); setSelectedArea(null); setAreaDetailsData(null); setDetailsError(''); setDetailsModalOpen(false); };

  const detailsRef = useDialogFocus(detailsModalOpen, closeDetails);

  return (
    <div className="sm:p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-800 flex items-center">
          <Map className="mr-2 text-emerald-600" />
          Quản lý khu canh tác
        </h1>
        <p className="text-slate-500 mt-1">Theo dõi các khu canh tác trên toàn hệ thống</p>
      </div>

      {/* Filters & Search */}
      <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 flex flex-col md:flex-row gap-4 justify-between items-center">
        <form onSubmit={handleSearch} className="relative w-full md:w-96">
          <input
            type="text"
            placeholder="Tìm theo tên khu, vị trí, chủ sở hữu..."
            aria-label="Tìm theo tên khu, vị trí, chủ sở hữu"
            className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
          <Search className="absolute left-3 top-2.5 text-slate-400" size={20} />
          <button type="submit" className="hidden">Tìm</button>
        </form>

        <div className="flex flex-wrap lg:flex-nowrap gap-3 w-full md:w-auto">
          <div className="flex items-center gap-2">
            <Filter size={18} className="text-slate-400" />
            <select
              className="border border-slate-200 rounded-lg py-2 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
              aria-label="Lọc theo cây trồng"
              value={filters.cropType}
              onChange={(e) => handleFilterChange('cropType', e.target.value)}
            >
              <option value="">Tất cả cây trồng</option>
              {CROP_OPTIONS.map(option => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-2">
            <select
              className="border border-slate-200 rounded-lg py-2 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
              aria-label="Lọc theo trạng thái"
              value={filters.status}
              onChange={(e) => handleFilterChange('status', e.target.value)}
            >
              <option value="">Tất cả trạng thái</option>
              {labelOptions(AREA_STATUS_LABELS).map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
          </div>
        </div>
      </div>

      {/* Error state */}
      {error && (
        <div className="bg-red-50 text-red-600 p-4 rounded-lg flex items-center">
          <AlertCircle className="mr-2" size={20} />
          {error}<button type="button" onClick={() => { setLoading(true); void fetchAreas(); }} className="ml-3 shrink-0 px-3 min-h-[44px] rounded-lg border border-current font-semibold hover:bg-white/60">Thử lại</button>
        </div>
      )}

      {/* Main Table */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100 text-sm text-slate-500">
                <th className="py-3 px-4 font-medium">Tên khu</th>
                <th className="py-3 px-4 font-medium">Chủ sở hữu</th>
                <th className="py-3 px-4 font-medium">Cây trồng</th>
                <th className="py-3 px-4 font-medium">Diện tích</th>
                <th className="py-3 px-4 font-medium">Vị trí</th>
                <th className="py-3 px-4 font-medium">Giai đoạn</th>
                <th className="py-3 px-4 font-medium">Trạng thái</th>
                <th className="py-3 px-4 font-medium text-center">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {loading && areas.length === 0 ? (
                <tr>
                  <td colSpan="8" className="py-8 text-center text-slate-500">
                    <div className="flex justify-center items-center">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-500"></div>
                      <span className="ml-2">Đang tải dữ liệu...</span>
                    </div>
                  </td>
                </tr>
              ) : areas.length === 0 ? (
                <tr>
                  <td colSpan="8" className="py-8 text-center text-slate-500">
                    {error ? 'Chưa tải được danh sách khu canh tác.' : 'Không tìm thấy khu canh tác nào.'}
                  </td>
                </tr>
              ) : (
                areas.map((area) => (
                  <tr key={area._id} className="border-b border-slate-50 hover:bg-slate-50 transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-800">{area.name}</div>
                      <div className="text-xs text-slate-400">
                        Tạo ngày: {new Date(area.createdAt).toLocaleDateString('vi-VN')}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-700">{area.owner?.fullName || 'N/A'}</div>
                      <div className="text-xs text-slate-500">{area.owner?.email || 'N/A'}</div>
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      {cropCodeToLabel(area.cropType)}
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      {formatArea(area.areaSize, area.areaUnit)}
                    </td>
                    <td className="py-3 px-4 text-slate-600 truncate max-w-[150px]" title={area.location}>
                      {area.location}
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      {STAGE_LABELS[area.currentStage] || area.currentStage}
                    </td>
                    <td className="py-3 px-4">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-medium border ${
                        area.status === 'active' 
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200' 
                          : area.status === 'paused'
                            ? 'bg-amber-50 text-amber-700 border-amber-200'
                            : 'bg-slate-100 text-slate-700 border-slate-200'
                      }`}>
                        {AREA_STATUS_LABELS[area.status] || area.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <button 
                        onClick={() => openDetails(area)}
                        className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                        title="Xem chi tiết"
                        aria-label={`Xem chi tiết ${area.name}`}
                      >
                        <Eye size={18} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        
        {/* Pagination */}
        {!loading && areas.length > 0 && (
          <div className="px-4 py-3 border-t border-slate-100 flex flex-wrap gap-3 items-center justify-between">
            <div className="text-sm text-slate-500">
              Hiển thị <span className="font-medium">{(pagination.page - 1) * pagination.limit + 1}</span> đến <span className="font-medium">{Math.min(pagination.page * pagination.limit, pagination.total)}</span> trong tổng số <span className="font-medium">{pagination.total}</span> khu
            </div>
            <div className="flex gap-1">
              <button
                onClick={() => handlePageChange(pagination.page - 1)}
                aria-label="Trang trước"
                disabled={pagination.page === 1}
                className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <ChevronLeft size={18} />
              </button>
              
              {visiblePages(pagination.page, pagination.totalPages).map((number, index, shown) => (
                <Fragment key={number}>
                  {index > 0 && number - shown[index - 1] > 1 && <span aria-hidden="true" className="w-4 leading-8 text-center text-slate-400">…</span>}
                  <button
                    onClick={() => handlePageChange(number)}
                    aria-current={pagination.page === number ? 'page' : undefined}
                    className={`min-w-8 h-8 px-1.5 rounded-lg text-sm font-medium transition-colors ${
                      pagination.page === number
                        ? 'bg-emerald-600 text-white'
                        : 'border border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {number}
                  </button>
                </Fragment>
              ))}

              <button
                onClick={() => handlePageChange(pagination.page + 1)}
                aria-label="Trang sau"
                disabled={pagination.page >= pagination.totalPages}
                className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Details Modal */}
      {detailsModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
          <div ref={detailsRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Chi tiết khu canh tác" className="bg-white rounded-2xl w-full max-w-3xl max-h-[90vh] flex flex-col shadow-xl">
            <div className="flex items-center justify-between p-5 border-b border-slate-100 shrink-0">
              <h2 className="text-lg font-bold text-slate-800">Chi tiết khu canh tác</h2>
              <button 
                onClick={closeDetails}
                aria-label="Đóng chi tiết"
                className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-6 overflow-y-auto flex-1">
              {areaDetailsLoading ? (
                <div className="flex justify-center items-center h-40">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-500"></div>
                </div>
              ) : detailsError ? (<div role="alert">{detailsError}<button type="button" onClick={() => openDetails(selectedArea)} className="ml-3 shrink-0 px-3 min-h-[44px] rounded-lg border border-current font-semibold hover:bg-white/60">Thử lại</button></div>) : areaDetailsData ? (
                <div className="space-y-6">
                  {/* Basic Info */}
                  <div className="bg-slate-50 rounded-xl p-5 border border-slate-100">
                    <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider mb-4 border-b border-slate-200 pb-2">Thông tin cơ bản</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <p className="text-xs text-slate-500 mb-1">Tên khu canh tác</p>
                        <p className="font-medium text-slate-800">{areaDetailsData.name}</p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500 mb-1">Chủ sở hữu</p>
                        <p className="font-medium text-slate-800">{areaDetailsData.owner?.fullName}</p>
                        <p className="text-sm text-slate-500">{areaDetailsData.owner?.email}</p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500 mb-1">Loại cây trồng</p>
                        <p className="font-medium text-slate-800">{cropCodeToLabel(areaDetailsData.cropType)}</p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500 mb-1">Diện tích</p>
                        <p className="font-medium text-slate-800">{formatArea(areaDetailsData.areaSize, areaDetailsData.areaUnit)}{areaDetailsData.areaUnit === 'ha' && ` (${formatArea(areaDetailsData.areaSizeM2)})`}</p>
                      </div>
                      <div className="md:col-span-2">
                        <p className="text-xs text-slate-500 mb-1">Vị trí</p>
                        <p className="font-medium text-slate-800">{areaDetailsData.location}</p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500 mb-1">Giai đoạn hiện tại</p>
                        <p className="font-medium text-slate-800">{STAGE_LABELS[areaDetailsData.currentStage] || areaDetailsData.currentStage}</p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500 mb-1">Trạng thái</p>
                        <span className={`px-2.5 py-1 rounded-full text-xs font-medium border inline-block ${
                          areaDetailsData.status === 'active' 
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200' 
                            : areaDetailsData.status === 'paused'
                              ? 'bg-amber-50 text-amber-700 border-amber-200'
                              : 'bg-slate-100 text-slate-700 border-slate-200'
                        }`}>
                          {AREA_STATUS_LABELS[areaDetailsData.status] || areaDetailsData.status}
                        </span>
                      </div>
                      {areaDetailsData.description && (
                        <div className="md:col-span-2">
                          <p className="text-xs text-slate-500 mb-1">Mô tả / Ghi chú</p>
                          <p className="text-sm text-slate-700 bg-white p-3 rounded-lg border border-slate-200">{areaDetailsData.description}</p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Advanced Info */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-slate-50 rounded-xl p-5 border border-slate-100">
                      <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider mb-4 border-b border-slate-200 pb-2">Thông tin canh tác</h3>
                      <div className="space-y-3">
                        <div>
                          <p className="text-xs text-slate-500">Nguồn nước</p>
                          <p className="font-medium text-slate-800">{WATER_SOURCE_LABELS[areaDetailsData.waterSource] || areaDetailsData.waterSource || 'Chưa cung cấp'}</p>
                        </div>
                        <div>
                          <p className="text-xs text-slate-500">Phương pháp canh tác</p>
                          <p className="font-medium text-slate-800">{FARMING_METHOD_LABELS[areaDetailsData.farmingMethod] || areaDetailsData.farmingMethod || 'Chưa cung cấp'}</p>
                        </div>
                        <div>
                          <p className="text-xs text-slate-500">Số lượng cây</p>
                          <p className="font-medium text-slate-800">{areaDetailsData.plantCount ? `${vnNumber(areaDetailsData.plantCount)} cây` : 'Chưa cung cấp'}</p>
                        </div>
                      </div>
                    </div>

                    <div className="bg-slate-50 rounded-xl p-5 border border-slate-100">
                      <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider mb-4 border-b border-slate-200 pb-2">Thời gian</h3>
                      <div className="space-y-3">
                        <div>
                          <p className="text-xs text-slate-500">Ngày tạo</p>
                          <p className="font-medium text-slate-800">{new Date(areaDetailsData.createdAt).toLocaleString('vi-VN')}</p>
                        </div>
                        <div>
                          <p className="text-xs text-slate-500">Ngày cập nhật</p>
                          <p className="font-medium text-slate-800">{new Date(areaDetailsData.updatedAt).toLocaleString('vi-VN')}</p>
                        </div>
                        <div>
                          <p className="text-xs text-slate-500">Ngày bắt đầu mùa vụ</p>
                          <p className="font-medium text-slate-800">{areaDetailsData.startDate ? new Date(areaDetailsData.startDate).toLocaleDateString('vi-VN') : 'Chưa thiết lập'}</p>
                        </div>
                        <div>
                          <p className="text-xs text-slate-500">Ngày dự kiến thu hoạch</p>
                          <p className="font-medium text-slate-800">{areaDetailsData.expectedHarvestDate ? new Date(areaDetailsData.expectedHarvestDate).toLocaleDateString('vi-VN') : 'Chưa thiết lập'}</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Statistics */}
                  {areaDetailsData.stats && (
                    <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm">
                      <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider mb-4 border-b border-slate-100 pb-2">Thống kê hoạt động</h3>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div className="bg-emerald-50 rounded-lg p-3 text-center border border-emerald-100">
                          <p className="text-xs text-emerald-600 font-medium mb-1">Tổng nhật ký</p>
                          <p className="text-xl font-bold text-emerald-700">{areaDetailsData.stats.totalFarmingLogs}</p>
                        </div>
                        <div className="bg-blue-50 rounded-lg p-3 text-center border border-blue-100">
                          <p className="text-xs text-blue-600 font-medium mb-1">Số lần thu hoạch</p>
                          <p className="text-xl font-bold text-blue-700">{areaDetailsData.stats.totalHarvestCount}</p>
                        </div>
                        <div className="bg-purple-50 rounded-lg p-3 text-center border border-purple-100">
                          <p className="text-xs text-purple-600 font-medium mb-1">Tổng doanh thu</p>
                          <p className={`${longNumberClass(formatMoney(areaDetailsData.stats.totalRevenue), 'text-lg')} font-bold text-purple-700 [overflow-wrap:anywhere]`}>{formatMoney(areaDetailsData.stats.totalRevenue)}</p>
                        </div>
                        <div className="bg-red-50 rounded-lg p-3 text-center border border-red-100">
                          <p className="text-xs text-red-600 font-medium mb-1">Tổng chi phí ({areaDetailsData.stats.totalExpenseCount})</p>
                          <p className={`${longNumberClass(formatMoney(areaDetailsData.stats.totalExpenseAmount), 'text-lg')} font-bold text-red-700 [overflow-wrap:anywhere]`}>{formatMoney(areaDetailsData.stats.totalExpenseAmount)}</p>
                        </div>
                      </div>

                      {areaDetailsData.stats.yieldsByUnit && areaDetailsData.stats.yieldsByUnit.length > 0 && (
                        <div className="mt-4 pt-4 border-t border-slate-100">
                          <p className="text-xs text-slate-500 mb-2 font-medium">Sản lượng theo đơn vị:</p>
                          <div className="flex flex-wrap gap-2">
                            {areaDetailsData.stats.yieldsByUnit.map((y, idx) => (
                              <span key={idx} className="px-3 py-1 bg-slate-100 text-slate-700 rounded-full text-sm font-semibold">
                                {vnNumber(y.total)} {HARVEST_UNIT_LABELS[y.unit] || y.unit}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ) : null}
            </div>
            
            <div className="p-5 border-t border-slate-100 bg-slate-50 rounded-b-2xl flex justify-end shrink-0">
              <button
                onClick={closeDetails}
                className="px-5 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 font-medium transition-colors"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
