import React, { useState } from 'react';
import { Plus, Search, Filter, FolderOpen, Trees, Map, Leaf } from 'lucide-react';
import CultivationAreaCard from '../components/cultivation/CultivationAreaCard';
import StatCard from '../components/dashboard/StatCard';
import EmptyFarmIllustration from '../assets/illustrations/empty-farm.svg';

// Mock Data
const MOCK_AREAS = [
  {
    id: 1,
    name: 'Vườn sầu riêng chính',
    cropType: 'Sầu riêng',
    area: '1.5 ha',
    trees: '120 cây',
    location: 'Tân Biên, Tây Ninh',
    stage: 'Chuẩn bị ra hoa',
    status: 'Đang theo dõi',
    latestLog: 'Đã tưới nước và bón phân lân chuẩn bị kích hoa.',
  },
  {
    id: 2,
    name: 'Rẫy mì sau nhà',
    cropType: 'Mì / sắn',
    area: '2.0 ha',
    trees: '',
    location: 'Châu Thành, Tây Ninh',
    stage: 'Đang phát triển',
    status: 'Đang theo dõi',
    latestLog: 'Làm cỏ lần 1, cây sinh trưởng tốt, không có sâu bệnh.',
  },
  {
    id: 3,
    name: 'Ruộng lúa vụ hè thu',
    cropType: 'Lúa',
    area: '0.8 ha',
    trees: '',
    location: 'Trảng Bàng, Tây Ninh',
    stage: 'Làm đòng',
    status: 'Đang theo dõi',
    latestLog: 'Phun thuốc ngừa sâu đục thân đợt 2.',
  }
];

const CROP_TYPES = ['Tất cả', 'Mì / sắn', 'Lúa', 'Bắp', 'Sầu riêng'];

export default function CultivationAreaListPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('Tất cả');

  // Filter logic (Mock)
  const filteredAreas = MOCK_AREAS.filter(area => {
    const matchesSearch = area.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          area.location.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = filterType === 'Tất cả' || area.cropType === filterType;
    return matchesSearch && matchesType;
  });

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      
      {/* Header Banner */}
      <div className="bg-emerald-800 rounded-2xl p-6 md:p-8 flex flex-col md:flex-row items-center justify-between shadow-sm relative overflow-hidden text-white">
        <div className="absolute inset-0 opacity-20 pointer-events-none" style={{ backgroundImage: 'radial-gradient(circle at right, #34d399 0%, transparent 50%)'}}></div>
        
        <div className="relative z-10 w-full md:w-auto text-center md:text-left mb-6 md:mb-0">
          <h1 className="text-3xl font-bold mb-2 flex items-center justify-center md:justify-start">
            <Map className="mr-3" size={28} /> Khu canh tác
          </h1>
          <p className="text-emerald-100 text-sm max-w-md">
            Quản lý tập trung toàn bộ vườn, rẫy, ruộng lúa. Dễ dàng theo dõi giai đoạn phát triển và tình trạng cây trồng.
          </p>
        </div>
        
        <div className="relative z-10 w-full md:w-auto flex justify-center md:justify-end">
          <button className="bg-white text-emerald-800 hover:bg-emerald-50 px-5 py-2.5 rounded-xl text-sm font-bold flex items-center transition-all shadow-sm transform hover:scale-105 active:scale-95">
            <Plus size={18} className="mr-2" />
            Thêm khu canh tác
          </button>
        </div>
      </div>

      {/* Quick Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0"><Map size={20}/></div>
          <div><p className="text-xs text-slate-500 font-medium">Tổng khu vực</p><p className="text-lg font-bold text-slate-800">3</p></div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center shrink-0"><Activity size={20}/></div>
          <div><p className="text-xs text-slate-500 font-medium">Đang theo dõi</p><p className="text-lg font-bold text-slate-800">3</p></div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center shrink-0"><MapPin size={20}/></div>
          <div><p className="text-xs text-slate-500 font-medium">Tổng diện tích</p><p className="text-lg font-bold text-slate-800">4.3 ha</p></div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-purple-100 text-purple-600 flex items-center justify-center shrink-0"><Trees size={20}/></div>
          <div><p className="text-xs text-slate-500 font-medium">Cây lâu năm</p><p className="text-lg font-bold text-slate-800">120</p></div>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 flex flex-col lg:flex-row gap-4 items-center">
        <div className="relative w-full lg:w-96 shrink-0">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search size={18} className="text-slate-400" />
          </div>
          <input
            type="text"
            className="block w-full pl-10 pr-3 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 sm:text-sm transition-all"
            placeholder="Tìm tên hoặc địa điểm..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        
        <div className="w-full h-px bg-slate-100 lg:w-px lg:h-8"></div>
        
        <div className="flex items-center gap-2 overflow-x-auto pb-2 lg:pb-0 w-full hide-scrollbar">
          <div className="flex items-center text-sm font-semibold text-slate-500 mr-2 shrink-0">
            <Filter size={16} className="mr-1.5" /> Lọc:
          </div>
          {CROP_TYPES.map(type => (
            <button
              key={type}
              onClick={() => setFilterType(type)}
              className={`px-4 py-2 text-sm font-bold rounded-lg whitespace-nowrap transition-all ${
                filterType === type 
                  ? 'bg-emerald-600 text-white shadow-sm' 
                  : 'bg-slate-50 text-slate-600 border border-slate-200 hover:bg-slate-100 hover:text-slate-800'
              }`}
            >
              {type}
            </button>
          ))}
        </div>
      </div>

      {/* Area Grid */}
      {filteredAreas.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredAreas.map(area => (
            <CultivationAreaCard key={area.id} area={area} />
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border-2 border-dashed border-slate-200 py-20 flex flex-col items-center justify-center text-center px-4">
          <img src={EmptyFarmIllustration} alt="Empty Farm" className="w-48 mb-6 opacity-70 mix-blend-multiply" />
          <h3 className="text-xl font-bold text-slate-800 mb-2">Không tìm thấy khu canh tác</h3>
          <p className="text-slate-500 text-sm max-w-md">
            Không có dữ liệu nào khớp với từ khóa hoặc bộ lọc hiện tại. Hãy thử lại với tiêu chí khác.
          </p>
          <button 
            onClick={() => { setSearchTerm(''); setFilterType('Tất cả'); }}
            className="mt-6 bg-slate-100 text-slate-700 px-5 py-2.5 rounded-lg font-semibold hover:bg-slate-200 transition-colors"
          >
            Xóa bỏ bộ lọc
          </button>
        </div>
      )}
    </div>
  );
}
