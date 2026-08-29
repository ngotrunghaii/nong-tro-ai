import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Plus, Search, CalendarDays, Sprout, TrendingUp, DollarSign, Edit, Trash2, Clock, CheckCircle2 } from 'lucide-react';
import apiClient from '../../services/apiClient';
import SeasonFormModal from './SeasonFormModal';

const SEASON_STATUS = {
  planned: 'Đang kế hoạch',
  active: 'Đang thực hiện',
  completed: 'Đã hoàn thành',
  cancelled: 'Đã hủy',
};

const SEASON_STATUS_COLORS = {
  planned: 'bg-blue-100 text-blue-700',
  active: 'bg-emerald-100 text-emerald-700',
  completed: 'bg-slate-100 text-slate-700',
  cancelled: 'bg-red-100 text-red-700',
};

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

export default function SeasonListSection({ cultivationAreaId }) {
  const [seasons, setSeasons] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [apiError, setApiError] = useState(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSeason, setEditingSeason] = useState(null);
  const [toastMsg, setToastMsg] = useState('');

  const fetchSeasons = useCallback(async () => {
    if (!cultivationAreaId) return;
    setIsLoading(true);
    setApiError(null);
    try {
      const response = await apiClient.get(`/cultivation-areas/${cultivationAreaId}/seasons`);
      setSeasons(response.data?.data?.items || []);
    } catch (error) {
      if (error.response?.status === 401) {
        setApiError('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
      } else if (error.response?.status === 404) {
        setApiError('Không tìm thấy khu canh tác.');
      } else {
        setApiError('Không thể tải danh sách mùa vụ. Vui lòng thử lại.');
      }
    } finally {
      setIsLoading(false);
    }
  }, [cultivationAreaId]);

  useEffect(() => {
    fetchSeasons();
  }, [fetchSeasons]);

  const handleOpenCreate = () => {
    setEditingSeason(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (season) => {
    setEditingSeason(season);
    setIsModalOpen(true);
  };

  const handleArchive = async (season) => {
    const seasonId = season.id || season._id;
    if (!window.confirm(`Bạn có chắc muốn lưu trữ/xóa mùa vụ "${season.name}" không?`)) {
      return;
    }

    try {
      await apiClient.patch(`/cultivation-areas/${cultivationAreaId}/seasons/${seasonId}/archive`);
      setToastMsg(`Đã lưu trữ mùa vụ "${season.name}".`);
      setTimeout(() => setToastMsg(''), 3000);
      fetchSeasons();
    } catch (err) {
      console.error('Lỗi khi xóa mùa vụ:', err);
      alert(err.response?.data?.message || 'Xóa mùa vụ thất bại. Vui lòng thử lại.');
    }
  };

  const filteredSeasons = useMemo(() => {
    return seasons.filter((s) => {
      const matchSearch = (s.name || '').toLowerCase().includes(search.toLowerCase()) || 
                          (s.seasonCode || '').toLowerCase().includes(search.toLowerCase());
      const matchStatus = statusFilter === 'all' || s.status === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [seasons, search, statusFilter]);

  return (
    <div className="mt-12 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900">Mùa vụ canh tác</h2>
          <p className="text-slate-500 text-sm mt-1">Quản lý từng vụ trồng, thời gian, mục tiêu và ngân sách.</p>
        </div>
        <button
          onClick={handleOpenCreate}
          className="flex items-center justify-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-bold transition-colors shadow-sm cursor-pointer"
        >
          <Plus size={16} /> Thêm mùa vụ
        </button>
      </div>

      {toastMsg && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-xl text-xs font-bold flex items-center gap-2">
          <CheckCircle2 size={15} /> {toastMsg}
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Tìm theo tên hoặc mã vụ..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-4 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
        >
          <option value="all">Tất cả trạng thái</option>
          <option value="planned">Đang kế hoạch</option>
          <option value="active">Đang thực hiện</option>
          <option value="completed">Đã hoàn thành</option>
          <option value="cancelled">Đã hủy</option>
        </select>
      </div>

      {isLoading ? (
        <div className="flex justify-center items-center py-12 text-slate-400">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600"></div>
          <span className="ml-3">Đang tải danh sách mùa vụ...</span>
        </div>
      ) : apiError ? (
        <div className="bg-red-50 text-red-600 p-4 rounded-xl border border-red-100 flex items-center justify-center text-sm font-medium">
          {apiError}
        </div>
      ) : filteredSeasons.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredSeasons.map((season) => {
            const start = new Date(season.startDate);
            const end = new Date(season.expectedEndDate);
            const diffDays = Math.ceil((end - start) / (1000 * 60 * 60 * 24));

            return (
              <div key={season.id || season._id} className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow flex flex-col overflow-hidden">
                <div className="p-5 flex-1">
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <h3 className="font-bold text-slate-900 truncate">{season.name}</h3>
                      {season.seasonCode && <p className="text-xs text-slate-500 font-mono mt-0.5">{season.seasonCode}</p>}
                    </div>
                    <span className={`shrink-0 inline-flex items-center text-[10px] font-bold px-2.5 py-1 rounded-full ${SEASON_STATUS_COLORS[season.status] || 'bg-slate-100 text-slate-700'}`}>
                      {SEASON_STATUS[season.status] || season.status}
                    </span>
                  </div>
                  
                  <div className="space-y-3 mt-4 text-sm">
                    <div className="flex items-center gap-2 text-slate-600">
                      <Sprout size={14} className="text-emerald-500 shrink-0" />
                      <span>{CROP_LABELS[season.cropType] || season.cropType}</span>
                    </div>
                    <div className="flex items-center gap-2 text-slate-600">
                      <CalendarDays size={14} className="text-blue-500 shrink-0" />
                      <span>
                        {start.toLocaleDateString('vi-VN')} 
                        {' - '} 
                        {end.toLocaleDateString('vi-VN')}
                      </span>
                    </div>
                    {diffDays > 0 && (
                      <div className="flex items-center gap-2 text-slate-600">
                        <Clock size={14} className="text-indigo-400 shrink-0" />
                        <span>Khoảng thời gian: {diffDays} ngày</span>
                      </div>
                    )}
                    {(season.expectedYield !== null && season.expectedYield !== undefined) && (
                      <div className="flex items-center gap-2 text-slate-600">
                        <TrendingUp size={14} className="text-amber-500 shrink-0" />
                        <span>Dự kiến: {season.expectedYield} {season.yieldUnit}</span>
                      </div>
                    )}
                    {(season.estimatedBudget !== null && season.estimatedBudget !== undefined && season.estimatedBudget > 0) && (
                      <div className="flex items-center gap-2 text-slate-600">
                        <DollarSign size={14} className="text-purple-500 shrink-0" />
                        <span>Ngân sách: {season.estimatedBudget.toLocaleString()} đ</span>
                      </div>
                    )}
                  </div>
                </div>
                
                {/* Action buttons */}
                <div className="flex items-center gap-2 p-4 pt-0 mt-auto border-t border-slate-100 bg-slate-50">
                  <button
                    onClick={() => handleOpenEdit(season)}
                    className="mt-4 flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold text-blue-700 bg-blue-100/50 hover:bg-blue-100 border border-blue-200 transition-colors cursor-pointer"
                  >
                    <Edit size={14} /> Sửa
                  </button>
                  <button
                    onClick={() => handleArchive(season)}
                    className="mt-4 flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold text-slate-700 bg-slate-200/50 hover:bg-slate-200 border border-slate-300 transition-colors cursor-pointer"
                  >
                    <Trash2 size={14} /> Lưu trữ
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border-2 border-dashed border-slate-200 py-16 flex flex-col items-center text-center px-6">
          <div className="w-16 h-16 bg-emerald-50 rounded-full flex items-center justify-center mb-4 text-emerald-500">
            <Sprout size={32} />
          </div>
          <h3 className="text-lg font-bold text-slate-800 mb-2">Chưa có mùa vụ nào</h3>
          <p className="text-slate-500 text-sm max-w-sm mb-6">
            {search || statusFilter !== 'all' 
              ? 'Không có mùa vụ nào phù hợp với bộ lọc hiện tại.'
              : 'Hãy tạo mùa vụ đầu tiên để bắt đầu quản lý canh tác cho khu này.'}
          </p>
          <button
            onClick={handleOpenCreate}
            className="px-5 py-2.5 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded-xl text-sm font-bold transition-colors cursor-pointer"
          >
            + Tạo mùa vụ
          </button>
        </div>
      )}

      {/* Season Modal */}
      <SeasonFormModal
        isOpen={isModalOpen}
        onClose={() => { setIsModalOpen(false); setEditingSeason(null); }}
        cultivationAreaId={cultivationAreaId}
        editingSeason={editingSeason}
        onSuccess={() => {
          setToastMsg(editingSeason ? 'Đã cập nhật mùa vụ.' : 'Đã tạo mùa vụ mới.');
          setTimeout(() => setToastMsg(''), 3000);
          fetchSeasons();
        }}
      />
    </div>
  );
}
