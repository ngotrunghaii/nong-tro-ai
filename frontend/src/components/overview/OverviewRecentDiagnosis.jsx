import { Leaf, ArrowRight, Image as ImageIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { displayDiagnosis } from '../../utils/diagnosisResult';

export default function OverviewRecentDiagnosis({ diagnoses }) {
  if (!Array.isArray(diagnoses) || diagnoses.length === 0) {
    return null;
  }

  const translateCropType = (type) => {
    if (typeof type !== 'string' || !type) return 'Cây trồng';
    const t = type.toLowerCase();
    if (t.includes('rice') || t.includes('lúa')) return 'Lúa';
    if (t.includes('cassava') || t.includes('mì') || t.includes('sắn')) return 'Mì / Sắn';
    if (t.includes('corn') || t.includes('maize') || t.includes('bắp')) return 'Bắp';
    if (t.includes('vegetable') || t.includes('rau')) return 'Rau màu';
    if (t.includes('fruit') || t.includes('trái')) return 'Cây ăn trái';
    return type;
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden h-full flex flex-col">
      <div className="px-6 py-5 border-b border-slate-100 flex justify-between items-center shrink-0">
        <p className="text-[11px] font-black uppercase tracking-widest text-slate-700">Chẩn đoán AI gần đây</p>
        <Link to="/diagnosis" className="text-xs font-bold text-emerald-600 hover:text-emerald-700 flex items-center gap-1 transition-colors">
          Xem tất cả <ArrowRight size={13} />
        </Link>
      </div>
      <div className="p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {diagnoses.slice(0, 3).map((record, idx) => {
          const diag = displayDiagnosis(record);
          const date = new Date(diag.createdAt);
          const dateStr = Number.isNaN(date.getTime()) ? '—'
            : date.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
          const secureUrl = record?.images?.[0]?.secureUrl;
          const image = typeof secureUrl === 'string' && secureUrl.startsWith('https://')
            ? secureUrl : diag.images[0]?.url || diag.image?.url;
          const cropName = translateCropType(diag.cropType || record?.areaName);
          const isUnavailable = diag.source === 'ai-unavailable';
          
          return (
            <div key={diag._id || idx} className="border border-slate-100 rounded-xl overflow-hidden hover:shadow-md transition-shadow flex flex-col">
              <div className="h-32 bg-slate-50 relative shrink-0">
                {image ? (
                  <img src={image} alt="Diagnosis" className="w-full h-full object-cover" onError={(e) => { e.target.style.display='none'; e.target.nextSibling.style.display='flex'; }} />
                ) : null}
                <div className="absolute inset-0 flex-col items-center justify-center text-slate-400 bg-slate-50" style={{ display: image ? 'none' : 'flex' }}>
                  <ImageIcon size={28} className="mb-2 opacity-50" />
                  <span className="text-xs font-medium">Chưa có ảnh</span>
                </div>
                <div className="absolute top-2 left-2 bg-black/50 backdrop-blur-md text-white text-[10px] font-bold px-2 py-1 rounded-md flex items-center gap-1">
                  <Leaf size={10} /> {cropName}
                </div>
              </div>
              <div className="p-4 flex-1 flex flex-col justify-between">
                <div>
                  <p className="text-xs text-slate-500 mb-1">{dateStr}</p>
                  <p className={`text-sm font-bold line-clamp-2 wrap-anywhere ${isUnavailable ? 'text-slate-500' : 'text-slate-800'}`}>
                    {isUnavailable ? 'Dữ liệu chẩn đoán không hợp lệ' : diag.result.mainDiagnosis}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
