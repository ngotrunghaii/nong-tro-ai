import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { 
  ArrowLeft, MapPin, AlertCircle, Edit, Trash2, 
  Sprout, Ruler, Droplets, Leaf, Calendar, Info
} from 'lucide-react';
import apiClient from '../services/apiClient';
import SeasonListSection from '../components/seasons/SeasonListSection';

// Local fallback images
import durianImg   from '../assets/images/cultivation/durian-field.png';
import riceImg     from '../assets/images/cultivation/rice-field.png';
import cassavaImg  from '../assets/images/cultivation/cassava-field.png';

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

const WATER_SOURCE_LABELS = {
  rain: "Nước mưa",
  well: "Giếng khoan",
  canal: "Kênh / mương",
  river: "Sông",
  tap: "Nước máy",
  other: "Khác",
};

const FARMING_METHOD_LABELS = {
  traditional: "Truyền thống",
  organic: "Hữu cơ",
  vietgap: "VietGAP",
  hydroponic: "Thủy canh",
  greenhouse: "Nhà kính",
  other: "Khác",
};

const STATUS_LABELS = {
  active: "Hoạt động",
  paused: "Tạm dừng",
  archived: "Đã lưu trữ",
};

const STATUS_COLORS = {
  active: "bg-emerald-100 text-emerald-700",
  paused: "bg-amber-100 text-amber-700",
  archived: "bg-slate-100 text-slate-700",
};

const getFallbackImage = (cropType) => {
  if (cropType === 'rice') return riceImg;
  if (cropType === 'cassava') return cassavaImg;
  return durianImg;
};

export default function CultivationAreaDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  
  const [area, setArea] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [apiError, setApiError] = useState(null);

  useEffect(() => {
    if (!id) return;
    
    const fetchAreaDetail = async () => {
      setIsLoading(true);
      setApiError(null);
      try {
        const response = await apiClient.get(`/cultivation-areas/${id}`);
        setArea(response.data.data);
      } catch (error) {
        if (error.response?.status === 401) {
          setApiError('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
        } else if (error.response?.status === 404) {
          setApiError('Không tìm thấy khu canh tác.');
        } else {
          setApiError('Không thể tải chi tiết khu canh tác. Vui lòng thử lại.');
        }
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchAreaDetail();
  }, [id]);

  if (isLoading) {
    return (
      <div className="flex flex-col justify-center items-center py-32 text-slate-400">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-emerald-600 mb-4"></div>
        <span>Đang tải thông tin chi tiết...</span>
      </div>
    );
  }

  if (apiError) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-2">
          <Link to="/cultivation-areas" className="text-slate-500 hover:text-slate-700 flex items-center gap-1 text-sm font-medium transition-colors">
            <ArrowLeft size={16} /> Quay lại danh sách
          </Link>
        </div>
        <div className="bg-red-50 text-red-600 p-6 rounded-2xl border border-red-100 flex flex-col items-center justify-center text-center gap-3">
          <AlertCircle size={32} />
          <span className="font-medium text-lg">{apiError}</span>
          <button 
            onClick={() => navigate('/cultivation-areas')}
            className="mt-4 px-6 py-2 bg-white text-red-600 border border-red-200 hover:bg-red-50 rounded-xl text-sm font-bold transition-colors"
          >
            Về danh sách khu canh tác
          </button>
        </div>
      </div>
    );
  }

  if (!area) return null;

  const imageUrl = area.image?.secureUrl || getFallbackImage(area.cropType);
  const statusLabel = STATUS_LABELS[area.status] || area.status;
  const statusColor = STATUS_COLORS[area.status] || STATUS_COLORS.active;

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-12">
      {/* ── Breadcrumb & Actions ───────────────────────────────────── */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-sm text-slate-500 font-medium">
          <Link to="/cultivation-areas" className="hover:text-emerald-600 transition-colors flex items-center gap-1">
            <ArrowLeft size={16} /> Khu canh tác
          </Link>
          <span>/</span>
          <span className="text-slate-800">Chi tiết</span>
        </div>
        
        <div className="flex items-center gap-3">
          <button 
            onClick={() => navigate(`/cultivation-areas/${area._id || area.id}/edit`)}
            className="flex items-center gap-2 px-4 py-2 bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 rounded-xl text-sm font-bold transition-colors"
          >
            <Edit size={16} /> Chỉnh sửa
          </button>
          <button 
            disabled
            className="flex items-center gap-2 px-4 py-2 bg-white text-slate-400 border border-slate-200 rounded-xl text-sm font-bold cursor-not-allowed"
            title="Tính năng đang được phát triển"
          >
            <Trash2 size={16} /> Xóa
          </button>
        </div>
      </div>

      {/* ── Header Card ────────────────────────────────────────────── */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm flex flex-col md:flex-row">
        {/* Image */}
        <div className="md:w-1/3 lg:w-2/5 h-64 md:h-auto shrink-0 relative">
          <img 
            src={imageUrl} 
            alt={area.name} 
            className="w-full h-full object-cover"
          />
          <div className="absolute top-4 left-4">
            <span className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-full shadow-sm ${statusColor}`}>
              <span className="w-1.5 h-1.5 rounded-full bg-current inline-block"></span>
              {statusLabel}
            </span>
          </div>
        </div>
        
        {/* Header Info */}
        <div className="p-6 md:p-8 flex-1 flex flex-col justify-center">
          <h1 className="text-3xl font-extrabold text-slate-900 mb-2">{area.name}</h1>
          <div className="flex items-center gap-2 text-slate-500 mb-6">
            <MapPin size={18} className="text-emerald-600" />
            <span className="text-base">{area.location || 'Chưa cập nhật vị trí'}</span>
          </div>
          
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-6">
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-slate-400 mb-1 flex items-center gap-1.5"><Sprout size={14}/> Cây trồng</p>
              <p className="text-lg font-extrabold text-slate-800">{CROP_LABELS[area.cropType] || area.cropType || '---'}</p>
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-slate-400 mb-1 flex items-center gap-1.5"><Ruler size={14}/> Diện tích</p>
              <p className="text-lg font-extrabold text-slate-800">
                {area.areaSize ? `${Number(area.areaSize).toLocaleString('vi-VN')} ${area.areaUnit || 'ha'}` : '---'}
              </p>
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-slate-400 mb-1 flex items-center gap-1.5"><Leaf size={14}/> Giai đoạn</p>
              <p className="text-lg font-extrabold text-emerald-600">{STAGE_LABELS[area.currentStage] || area.currentStage || '---'}</p>
            </div>
          </div>
        </div>
      </div>

      {/* ── Details Grid ──────────────────────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Left Column: Additional Info */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 md:p-8 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900 mb-5 flex items-center gap-2">
            <Info size={20} className="text-blue-500" /> Thông tin bổ sung
          </h2>
          
          <div className="space-y-4">
            <div className="flex justify-between items-center py-3 border-b border-slate-100 last:border-0">
              <span className="text-slate-500 font-medium">Số lượng cây</span>
              <span className="text-slate-800 font-bold">{area.plantCount ? `${area.plantCount} cây` : '---'}</span>
            </div>
            <div className="flex justify-between items-center py-3 border-b border-slate-100 last:border-0">
              <span className="text-slate-500 font-medium flex items-center gap-1.5"><Droplets size={16} className="text-blue-400"/> Nguồn nước</span>
              <span className="text-slate-800 font-bold">{area.waterSource ? WATER_SOURCE_LABELS[area.waterSource] : '---'}</span>
            </div>
            <div className="flex justify-between items-center py-3 border-b border-slate-100 last:border-0">
              <span className="text-slate-500 font-medium flex items-center gap-1.5"><Sprout size={16} className="text-emerald-500"/> Phương pháp</span>
              <span className="text-slate-800 font-bold">{area.farmingMethod ? FARMING_METHOD_LABELS[area.farmingMethod] : '---'}</span>
            </div>
            {((area.latitude != null && area.longitude != null) || (area.coordinates && (area.coordinates.lat != null || area.coordinates.lng != null))) ? (
              <div className="flex justify-between items-center py-3 border-b border-slate-100 last:border-0">
                <span className="text-slate-500 font-medium">Tọa độ GPS</span>
                <span className="text-slate-800 font-bold font-mono text-sm">
                  {area.latitude != null ? area.latitude : area.coordinates?.lat}, {area.longitude != null ? area.longitude : area.coordinates?.lng}
                </span>
              </div>
            ) : (
              <div className="flex justify-between items-center py-3 border-b border-slate-100 last:border-0">
                <span className="text-slate-500 font-medium">Tọa độ GPS</span>
                <span className="text-slate-400 italic text-sm">
                  Chưa có tọa độ
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Timeline & Notes */}
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 md:p-8 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900 mb-5 flex items-center gap-2">
              <Calendar size={20} className="text-amber-500" /> Tiến độ thời gian
            </h2>
            
            <div className="space-y-4">
              <div className="flex justify-between items-center py-3 border-b border-slate-100 last:border-0">
                <span className="text-slate-500 font-medium">Ngày bắt đầu</span>
                <span className="text-slate-800 font-bold">
                  {area.startDate ? new Date(area.startDate).toLocaleDateString('vi-VN') : '---'}
                </span>
              </div>
              <div className="flex justify-between items-center py-3 border-b border-slate-100 last:border-0">
                <span className="text-slate-500 font-medium">Dự kiến thu hoạch</span>
                <span className="text-slate-800 font-bold">
                  {area.expectedHarvestDate ? new Date(area.expectedHarvestDate).toLocaleDateString('vi-VN') : '---'}
                </span>
              </div>
              <div className="flex justify-between items-center py-3 border-b border-slate-100 last:border-0">
                <span className="text-slate-400 text-sm">Ngày tạo bản ghi</span>
                <span className="text-slate-500 text-sm">
                  {new Date(area.createdAt).toLocaleDateString('vi-VN')}
                </span>
              </div>
              <div className="flex justify-between items-center py-3 border-b border-slate-100 last:border-0">
                <span className="text-slate-400 text-sm">Cập nhật lần cuối</span>
                <span className="text-slate-500 text-sm">
                  {new Date(area.updatedAt).toLocaleDateString('vi-VN')}
                </span>
              </div>
            </div>
          </div>
          
          {area.note && (
            <div className="bg-amber-50 rounded-2xl border border-amber-100 p-6 shadow-sm">
              <h3 className="text-sm font-bold text-amber-800 uppercase tracking-wider mb-2">Ghi chú</h3>
              <p className="text-amber-900 text-sm leading-relaxed whitespace-pre-wrap">{area.note}</p>
            </div>
          )}
        </div>
        
      </div>

      {/* ── Seasons Section ───────────────────────────────────────── */}
      <SeasonListSection cultivationAreaId={area.id || area._id} />

    </div>
  );
}
