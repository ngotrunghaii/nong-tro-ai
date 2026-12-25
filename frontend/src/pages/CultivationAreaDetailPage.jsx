import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft, MapPin, AlertCircle, Edit,
  Sprout, Ruler, Droplets, Leaf, Calendar, Info, X
} from 'lucide-react';
import apiClient from '../services/apiClient';
import useDialogFocus from '../hooks/useDialogFocus';
import RecordConflictNotice from '../components/ui/RecordConflictNotice';
import { isRecordConflict, reloadErrorMessage, RECORD_GONE_MESSAGE } from '../utils/recordConflict';
import { usePlantedDays } from '../utils/cultivationDateUtils';
import SeasonListSection from '../components/seasons/SeasonListSection';
import { CROP_LABELS } from '../utils/cropTypes';
import { STAGE_LABELS, AREA_STATUS_LABELS, WATER_SOURCE_LABELS, FARMING_METHOD_LABELS } from '../utils/labels';
import { formatArea, longNumberClass } from '../utils/formatUtils';
import FarmingLogListSection from '../components/farming-logs/FarmingLogListSection';

// Local fallback images
import durianImg   from '../assets/images/cultivation/durian-field.webp';
import riceImg     from '../assets/images/cultivation/rice-field.webp';
import cassavaImg  from '../assets/images/cultivation/cassava-field.webp';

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
  
  const [showStageModal, setShowStageModal] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [selectedStage, setSelectedStage] = useState('');
  const [stageNote, setStageNote] = useState('');
  const [isUpdatingStage, setIsUpdatingStage] = useState(false);
  const [stageConflict, setStageConflict] = useState(null);
  const stageDialogRef = useDialogFocus(showStageModal, () => {
    if (isUpdatingStage || (stageNote.trim() && !window.confirm('Đóng và bỏ ghi chú chưa lưu?'))) return;
    setShowStageModal(false);
  });

  const plantedInfo = usePlantedDays(area?.startDate);

  const handleOpenStageModal = () => {
    setSelectedStage(area.currentStage);
    setStageNote('');
    setStageConflict(null);
    setShowStageModal(true);
  };

  const handleUpdateStage = async () => {
    if (selectedStage === area.currentStage) {
      setShowStageModal(false);
      return;
    }
    setIsUpdatingStage(true);
    setStageConflict(null);
    try {
      const formData = new FormData();
      formData.append('currentStage', selectedStage);
      formData.append('stageNote', stageNote);
      formData.append('version', area.version ?? 0);
      const response = await apiClient.put(`/cultivation-areas/${id}`, formData);
      
      // Update local state by appending to stageHistory
      const newHistoryRecord = {
        stage: selectedStage,
        note: stageNote,
        updatedAt: new Date().toISOString(),
      };
      
      setArea({ 
        ...area, 
        currentStage: selectedStage,
        version: response.data?.data?.version,
        stageHistory: [...(area.stageHistory || []), newHistoryRecord]
      });
      setShowStageModal(false);
    } catch (error) {
      if (isRecordConflict(error)) {
        setStageConflict({ state: 'conflict' });
        return;
      }
      console.error(error);
      alert('Không thể cập nhật giai đoạn. Vui lòng thử lại.');
    } finally {
      setIsUpdatingStage(false);
    }
  };

  // Loads the latest area behind the dialog; the chosen stage and the note stay as typed.
  const handleReloadStage = async () => {
    setStageConflict({ state: 'reloading' });
    try {
      const response = await apiClient.get(`/cultivation-areas/${id}`);
      const latest = response.data?.data;
      if (!latest || String(latest.id) !== String(id)) throw new Error('Invalid area response');
      if (latest.status === 'archived' || latest.archivedAt) {
        setStageConflict({ state: 'conflict', error: RECORD_GONE_MESSAGE });
        return;
      }
      setArea(latest);
      setStageConflict({ state: 'reloaded' });
    } catch (error) {
      setStageConflict({ state: 'conflict', error: reloadErrorMessage(error) });
    }
  };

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
  }, [id, loadAttempt]);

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
            type="button"
            onClick={() => setLoadAttempt(value => value + 1)}
            className="mt-4 px-6 py-2 min-h-[44px] bg-red-600 text-white hover:bg-red-700 rounded-xl text-sm font-bold transition-colors"
          >
            Thử lại
          </button>
          <button 
            onClick={() => navigate('/cultivation-areas')}
            className=" px-6 py-2 bg-white text-red-600 border border-red-200 hover:bg-red-50 rounded-xl text-sm font-bold transition-colors"
          >
            Về danh sách khu canh tác
          </button>
        </div>
      </div>
    );
  }

  if (!area) return null;

  const imageUrl = area.image?.secureUrl || getFallbackImage(area.cropType);
  const statusLabel = AREA_STATUS_LABELS[area.status] || area.status;
  const statusColor = STATUS_COLORS[area.status] || STATUS_COLORS.active;

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-12">
      {/* ── Top Navigation & Actions ─────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Link 
            to="/cultivation-areas" 
            className="flex items-center justify-center w-10 h-10 rounded-xl bg-white border border-slate-200 text-slate-600 hover:text-emerald-600 hover:bg-slate-50 transition-colors shrink-0 shadow-xs min-h-[44px] min-w-[44px]"
            title="Quay lại danh sách"
          >
            <ArrowLeft size={18} />
          </Link>
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-400">
              <Link to="/cultivation-areas" className="hover:text-emerald-600">Khu canh tác</Link>
              <span>/</span>
              <span className="text-slate-600 truncate max-w-[140px] sm:max-w-[200px]">{area.name}</span>
            </div>
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 leading-tight">Chi tiết khu canh tác</h2>
          </div>
        </div>
        
        <div className="flex flex-wrap items-center gap-2">
          <button 
            onClick={handleOpenStageModal}
            className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-3.5 py-2.5 bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 rounded-xl text-xs sm:text-sm font-bold transition-colors min-h-[44px]"
          >
            <Leaf size={15} /> Cập nhật giai đoạn
          </button>
          <button 
            onClick={() => navigate(`/cultivation-areas/${area._id || area.id}/edit`)}
            className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-3.5 py-2.5 bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 rounded-xl text-xs sm:text-sm font-bold transition-colors min-h-[44px]"
          >
            <Edit size={15} /> Chỉnh sửa
          </button>
        </div>
      </div>

      {/* ── Header Card ────────────────────────────────────────────── */}
      <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200 overflow-hidden shadow-xs flex flex-col md:flex-row">
        {/* Image */}
        <div className="md:w-1/3 lg:w-2/5 h-48 sm:h-56 md:h-auto shrink-0 relative bg-slate-100">
          <img 
            src={imageUrl} 
            alt={area.name} 
            loading="lazy"
            className="w-full h-full object-cover"
          />
          <div className="absolute top-3 left-3 sm:top-4 sm:left-4">
            <span className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full shadow-xs ${statusColor}`}>
              <span className="w-1.5 h-1.5 rounded-full bg-current inline-block"></span>
              {statusLabel}
            </span>
          </div>
        </div>
        
        {/* Header Info */}
        <div className="p-4 sm:p-6 md:p-8 flex-1 flex flex-col justify-center">
          <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold text-slate-900 mb-1.5">{area.name}</h1>
          <div className="flex items-center gap-1.5 text-slate-500 mb-4 sm:mb-6">
            <MapPin size={16} className="text-emerald-600 shrink-0" />
            <span className="text-xs sm:text-sm truncate">{area.location || 'Chưa cập nhật vị trí'}</span>
          </div>
          
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-6 pt-3 sm:pt-4 border-t border-slate-100">
            <div>
              <p className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-slate-400 mb-0.5 flex items-center gap-1"><Sprout size={13}/> Cây trồng</p>
              <p className="text-sm sm:text-base font-extrabold text-slate-800">{CROP_LABELS[area.cropType] || area.cropType || '---'}</p>
            </div>
            <div>
              <p className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-slate-400 mb-0.5 flex items-center gap-1"><Ruler size={13}/> Diện tích</p>
              <p className={`${longNumberClass(area.areaSize, 'text-sm sm:text-base')} font-extrabold text-slate-800 [overflow-wrap:anywhere]`}>
                {formatArea(area.areaSize, area.areaUnit || 'ha')}
              </p>
            </div>
            <div className="col-span-2 sm:col-span-1">
              <p className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-slate-400 mb-0.5 flex items-center gap-1"><Leaf size={13}/> Giai đoạn</p>
              <p className="text-sm sm:text-base font-extrabold text-emerald-600">{STAGE_LABELS[area.currentStage] || area.currentStage || '---'}</p>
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
              <span className="text-slate-800 font-bold">{area.plantCount ? `${Number(area.plantCount).toLocaleString('vi-VN')} cây` : '---'}</span>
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
              {area.startDate && plantedInfo && plantedInfo.type === 'planted' && (
                <div className="flex justify-between items-center py-3 border-b border-slate-100 last:border-0">
                  <span className="text-slate-500 font-medium">Số ngày đã trồng</span>
                  <span className="text-emerald-700 font-bold">
                    {plantedInfo.days} ngày
                  </span>
                </div>
              )}
              {area.startDate && plantedInfo && plantedInfo.type === 'future' && (
                <div className="flex justify-between items-center py-3 border-b border-slate-100 last:border-0">
                  <span className="text-slate-500 font-medium">Thời gian bắt đầu</span>
                  <span className="text-amber-700 font-bold">
                    Còn {plantedInfo.days} ngày bắt đầu
                  </span>
                </div>
              )}
              {area.startDate && plantedInfo && plantedInfo.type === 'invalid' && (
                <div className="flex justify-between items-center py-3 border-b border-slate-100 last:border-0">
                  <span className="text-slate-500 font-medium">Số ngày đã trồng</span>
                  <span className="text-rose-600 font-medium text-sm">
                    Ngày bắt đầu không hợp lệ
                  </span>
                </div>
              )}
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
          
          {/* Stage History */}
          {area.stageHistory && area.stageHistory.length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
              <h2 className="text-sm font-bold text-slate-900 mb-4 flex items-center gap-2">
                <Calendar size={16} className="text-emerald-500" /> Lịch sử cập nhật giai đoạn
              </h2>
              <div className="relative border-l-2 border-emerald-100 ml-2 space-y-4">
                {area.stageHistory.slice().reverse().map((history, idx) => (
                  <div key={idx} className="relative pl-4">
                    <div className="absolute -left-[9px] top-1 w-4 h-4 rounded-full bg-emerald-50 border-2 border-emerald-400"></div>
                    <p className="text-sm font-bold text-slate-800">
                      {STAGE_LABELS[history.stage] || history.stage}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {new Date(history.updatedAt).toLocaleDateString('vi-VN')} {new Date(history.updatedAt).toLocaleTimeString('vi-VN', {hour: '2-digit', minute:'2-digit'})}
                    </p>
                    {history.note && (
                      <p className="text-sm text-slate-600 mt-1 italic">{history.note}</p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
        
      </div>

      {/* ── Farming Logs Section ──────────────────────────────────── */}
      <FarmingLogListSection area={area} />

      {/* ── Seasons Section ───────────────────────────────────────── */}
      <SeasonListSection cultivationAreaId={area.id || area._id} defaultCropType={area.cropType} />

      {/* ── Stage Update Modal ────────────────────────────────────── */}
      {showStageModal && (
        <div ref={stageDialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Cập nhật giai đoạn canh tác" className="farmer-modal fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="farmer-modal-panel bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden flex flex-col max-h-[90dvh] min-h-0">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between shrink-0">
              <h3 className="text-lg font-bold text-slate-900">Cập nhật giai đoạn canh tác</h3>
              <button 
                aria-label="Đóng giai đoạn"
                onClick={() => setShowStageModal(false)}
                className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
              >
                <X size={20} />
              </button>
            </div>
            
            <div className="p-4 sm:p-6 min-h-0 overflow-y-auto overscroll-contain">
              {stageConflict && (
                <div className="mb-4">
                  <RecordConflictNotice
                    conflict={stageConflict}
                    onReload={handleReloadStage}
                    hint="Giai đoạn và ghi chú bạn vừa chọn được giữ lại sau khi tải."
                    reloadedText={`Đã tải dữ liệu mới nhất. Giai đoạn hiện tại là "${STAGE_LABELS[area.currentStage] || area.currentStage}". Hãy kiểm tra lại lựa chọn trước khi lưu.`}
                  />
                </div>
              )}
              <p className="text-sm text-slate-600 mb-4">
                Chọn giai đoạn phát triển hiện tại của khu canh tác:
              </p>
              <div className="space-y-2 mt-2">
                {Object.entries(STAGE_LABELS).map(([key, label]) => (
                  <label 
                    key={key}
                    className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all ${
                      selectedStage === key 
                        ? 'border-emerald-500 bg-emerald-50 text-emerald-900' 
                        : 'border-slate-200 hover:border-emerald-200 hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <input 
                      type="radio" 
                      name="stage"
                      value={key}
                      checked={selectedStage === key}
                      onChange={(e) => setSelectedStage(e.target.value)}
                      className="w-4 h-4 text-emerald-600 border-slate-300 focus:ring-emerald-500"
                    />
                    <span className="font-semibold">{label}</span>
                  </label>
                ))}
              </div>
              <div className="mt-4">
                <label htmlFor="stage-note" className="block text-sm font-semibold text-slate-600 mb-1.5">
                  Ghi chú (tùy chọn)
                </label>
                <textarea
                  id="stage-note"
                  value={stageNote}
                  onChange={(e) => setStageNote(e.target.value)}
                  placeholder="Ghi chú về sự phát triển của cây..."
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-400 resize-none"
                  rows={2}
                  maxLength={255}
                />
              </div>
            </div>
            
            <div className="p-5 border-t border-slate-100 flex justify-end gap-3 bg-slate-50 shrink-0">
              <button 
                onClick={() => setShowStageModal(false)}
                className="px-5 py-2 text-sm font-semibold text-slate-600 bg-white border border-slate-200 rounded-xl hover:bg-slate-100 transition-colors"
              >
                Hủy
              </button>
              <button 
                onClick={handleUpdateStage}
                disabled={isUpdatingStage || stageConflict?.state === 'reloading'}
                className="px-5 py-2 text-sm font-bold text-white bg-emerald-600 rounded-xl hover:bg-emerald-700 disabled:opacity-50 transition-colors flex items-center gap-2"
              >
                {isUpdatingStage ? 'Đang lưu...' : 'Lưu thay đổi'}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

