import React, { useState } from 'react';
import {
  Camera,
  Upload,
  X,
  CheckCircle2,
  AlertTriangle,
  Search,
  Eye,
  ChevronRight,
  Leaf,
  ScanLine,
  Info,
  Clock,
  FileImage,
  HardDrive,
  Microscope,
  Lightbulb,
  ShieldCheck,
  History,
} from 'lucide-react';

// ─── MOCK DATA ──────────────────────────────────────────────────────────────────

const MOCK_AREAS = [
  { id: '1', name: 'Vườn mì' },
  { id: '2', name: 'Ruộng lúa' },
  { id: '3', name: 'Bến chò' },
];

const CROP_OPTIONS = [
  'Mì / Sắn',
  'Lúa',
  'Bắp',
  'Sầu riêng',
  'Khác',
];

const MOCK_DIAGNOSIS_RESULT = {
  status: 'Có dấu hiệu cần chú ý',
  severity: 'Trung bình',
  issue: 'Nấm lá / sâu bệnh do độ ẩm cao',
  confidence: 82,
  observations: [
    'Lá có dấu hiệu đốm vàng/nâu.',
    'Độ ẩm cao có thể làm tăng nguy cơ nấm bệnh.',
    'Cần kiểm tra mặt dưới lá và vùng gốc cây.',
  ],
  suggestions: [
    'Tạm ngưng tưới quá nhiều.',
    'Theo dõi thêm 2–3 ngày.',
    'Cắt bỏ lá bệnh nếu lan rộng.',
    'Tham khảo kỹ thuật viên nếu bệnh nặng.',
  ],
};

const MOCK_HISTORY = [
  {
    id: '1',
    date: '24/06/2026 10:21',
    area: 'Vườn mì',
    crop: 'Mì / Sắn',
    result: 'Nghi nấm lá',
    severity: 'Trung bình',
    confidence: 82,
  },
  {
    id: '2',
    date: '22/06/2026 14:05',
    area: 'Ruộng lúa',
    crop: 'Lúa',
    result: 'Có dấu hiệu sâu cuốn lá',
    severity: 'Cao',
    confidence: 76,
  },
  {
    id: '3',
    date: '20/06/2026 09:30',
    area: 'Bến chò',
    crop: 'Bắp',
    result: 'Sâu đục thân non',
    severity: 'Thấp',
    confidence: 68,
  },
];

// ─── HELPER ─────────────────────────────────────────────────────────────────────

function getSeverityBadge(severity) {
  switch (severity) {
    case 'Cao':
      return (
        <span className="px-2.5 py-1 text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200 rounded-md">
          Cao
        </span>
      );
    case 'Trung bình':
      return (
        <span className="px-2.5 py-1 text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200 rounded-md">
          Trung bình
        </span>
      );
    case 'Thấp':
      return (
        <span className="px-2.5 py-1 text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-md">
          Thấp
        </span>
      );
    default:
      return null;
  }
}

// ─── COMPONENT ──────────────────────────────────────────────────────────────────

export default function AIDiagnosisPage() {
  const [selectedArea, setSelectedArea] = useState('');
  const [selectedCrop, setSelectedCrop] = useState('');
  const [symptoms, setSymptoms] = useState('');
  const [hasImage, setHasImage] = useState(true); // mock: already has image

  return (
    <div className="space-y-6 pb-10 max-w-7xl mx-auto">

      {/* ── HEADER BANNER ──────────────────────────────────────────────────── */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white/50 p-1">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-2xl flex items-center justify-center shrink-0 shadow-sm border border-emerald-200/50">
            <Microscope size={24} />
          </div>
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-100 text-emerald-700 tracking-wider">
                CHẨN ĐOÁN
              </span>
              <h1 className="text-xl font-bold text-slate-800 tracking-tight">
                Chẩn đoán tình trạng cây trồng
              </h1>
            </div>
            <p className="text-sm text-slate-600 max-w-xl">
              Tải ảnh lá, thân hoặc quả để hệ thống hỗ trợ nhận diện dấu hiệu sâu bệnh và gợi ý xử lý ban đầu.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Minh họa AI nhẹ */}
          <div className="hidden lg:flex items-center gap-2 mr-2">
            <div className="w-9 h-9 rounded-full bg-emerald-50 border border-emerald-200/60 flex items-center justify-center">
              <Leaf size={16} className="text-emerald-500" />
            </div>
            <div className="w-9 h-9 rounded-full bg-teal-50 border border-teal-200/60 flex items-center justify-center">
              <Search size={16} className="text-teal-500" />
            </div>
            <div className="w-9 h-9 rounded-full bg-cyan-50 border border-cyan-200/60 flex items-center justify-center">
              <ScanLine size={16} className="text-cyan-500" />
            </div>
          </div>
          <button className="flex items-center px-4 py-2 bg-white border border-emerald-300 text-emerald-700 rounded-xl hover:bg-emerald-50 transition-colors text-sm font-medium shadow-sm">
            <History size={16} className="mr-2" />
            Lịch sử chẩn đoán
          </button>
        </div>
      </div>

      {/* ── MAIN 2-COLUMN LAYOUT ───────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

        {/* ── LEFT COLUMN ────────────────────────────────────────────────── */}
        <div className="lg:col-span-5 space-y-6">

          {/* Card 1: Upload ảnh */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200/80 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/30">
              <h2 className="text-sm font-bold text-slate-800 flex items-center">
                <Camera size={16} className="mr-2 text-emerald-600" />
                <span className="text-emerald-700 mr-2">1.</span>
                Tải ảnh cây trồng
              </h2>
            </div>
            <div className="p-6 space-y-4">

              {/* Drop Zone */}
              <div className="border-2 border-dashed border-emerald-300 rounded-xl bg-emerald-50/30 hover:bg-emerald-50/60 transition-colors cursor-pointer p-8 text-center group">
                <div className="w-12 h-12 mx-auto mb-3 bg-emerald-100 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform">
                  <Upload size={22} className="text-emerald-600" />
                </div>
                <p className="text-sm font-semibold text-slate-700 mb-1">
                  Kéo thả ảnh cây trồng vào đây
                </p>
                <p className="text-xs text-slate-500">
                  Hỗ trợ JPG, PNG, tối đa 5MB
                </p>
                <button className="mt-4 px-5 py-2 bg-emerald-600 text-white rounded-lg text-sm font-medium hover:bg-emerald-700 transition-colors shadow-sm">
                  Chọn ảnh
                </button>
              </div>

              {/* Mock Preview */}
              {hasImage && (
                <div className="flex items-start gap-4">
                  {/* Thumbnail mock — gradient lá cây */}
                  <div className="relative w-20 h-20 rounded-xl overflow-hidden shrink-0 border border-slate-200 shadow-sm">
                    <div className="w-full h-full bg-gradient-to-br from-emerald-300 via-green-400 to-lime-300 flex items-center justify-center">
                      <Leaf size={28} className="text-white/80" />
                    </div>
                    <button
                      onClick={() => setHasImage(false)}
                      className="absolute -top-1 -right-1 w-5 h-5 bg-slate-700 text-white rounded-full flex items-center justify-center hover:bg-red-600 transition-colors shadow"
                    >
                      <X size={11} />
                    </button>
                  </div>

                  {/* Analysis status box */}
                  <div className="flex-1 bg-emerald-50 border border-emerald-200/60 rounded-xl px-4 py-3">
                    <div className="flex items-center gap-2 mb-2">
                      <CheckCircle2 size={16} className="text-emerald-600" />
                      <span className="text-sm font-semibold text-emerald-800">Đã phân tích xong</span>
                    </div>
                    <div className="space-y-1 text-xs text-slate-600">
                      <p className="flex items-center gap-1.5">
                        <FileImage size={12} className="text-slate-400" />
                        Ảnh: la_mi_benh_mau.jpg
                      </p>
                      <p className="flex items-center gap-1.5">
                        <HardDrive size={12} className="text-slate-400" />
                        1.24 MB
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Card 2: Thông tin bổ sung */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200/80 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/30">
              <h2 className="text-sm font-bold text-slate-800 flex items-center">
                <Info size={16} className="mr-2 text-emerald-600" />
                <span className="text-emerald-700 mr-2">2.</span>
                Thông tin bổ sung
              </h2>
            </div>
            <div className="p-6 space-y-4">

              {/* Dropdown Khu canh tác */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Khu canh tác
                </label>
                <select
                  value={selectedArea}
                  onChange={(e) => setSelectedArea(e.target.value)}
                  className="w-full px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-700 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100 outline-none transition-all"
                >
                  <option value="">— Chọn khu canh tác —</option>
                  {MOCK_AREAS.map((a) => (
                    <option key={a.id} value={a.id}>{a.name}</option>
                  ))}
                </select>
              </div>

              {/* Dropdown Loại cây */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Loại cây
                </label>
                <select
                  value={selectedCrop}
                  onChange={(e) => setSelectedCrop(e.target.value)}
                  className="w-full px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-700 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100 outline-none transition-all"
                >
                  <option value="">— Chọn loại cây —</option>
                  {CROP_OPTIONS.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              {/* Textarea Triệu chứng */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Mô tả triệu chứng
                </label>
                <textarea
                  value={symptoms}
                  onChange={(e) => {
                    if (e.target.value.length <= 300) setSymptoms(e.target.value);
                  }}
                  rows={4}
                  placeholder="Ví dụ: Lá bị vàng, có đốm nâu, cây phát triển chậm..."
                  className="w-full px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-700 placeholder-slate-400 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100 outline-none transition-all resize-none"
                />
                <div className="text-right text-xs text-slate-400 mt-1">
                  {symptoms.length}/300
                </div>
              </div>

              {/* Nút phân tích */}
              <button className="w-full flex items-center justify-center gap-2 px-5 py-3 bg-emerald-600 text-white rounded-xl text-sm font-semibold hover:bg-emerald-700 transition-colors shadow-sm">
                <ScanLine size={18} />
                Phân tích bằng AI
              </button>
            </div>
          </div>
        </div>

        {/* ── RIGHT COLUMN: Kết quả ──────────────────────────────────────── */}
        <div className="lg:col-span-7">
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200/80 overflow-hidden h-full flex flex-col">
            <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/30">
              <h2 className="text-sm font-bold text-slate-800 flex items-center">
                <Microscope size={16} className="mr-2 text-emerald-600" />
                Kết quả chẩn đoán
                <span className="ml-2 px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 text-slate-500 tracking-wider">
                  MẪU
                </span>
              </h2>
            </div>

            <div className="p-6 space-y-5 flex-1">

              {/* Summary Box */}
              <div className="bg-amber-50/70 border border-amber-200/60 rounded-xl p-5">
                <div className="flex items-start gap-3 mb-4">
                  <div className="w-9 h-9 rounded-full bg-amber-100 flex items-center justify-center shrink-0">
                    <AlertTriangle size={18} className="text-amber-600" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-bold text-amber-900 mb-0.5">
                      {MOCK_DIAGNOSIS_RESULT.status}
                    </p>
                    <p className="text-xs text-amber-700/80">
                      {MOCK_DIAGNOSIS_RESULT.issue}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div className="bg-white/60 rounded-lg p-3 text-center border border-amber-100/80">
                    <p className="text-[10px] font-medium text-slate-500 uppercase tracking-wider mb-1">Trạng thái</p>
                    <p className="text-xs font-bold text-amber-800">Cần chú ý</p>
                  </div>
                  <div className="bg-white/60 rounded-lg p-3 text-center border border-amber-100/80">
                    <p className="text-[10px] font-medium text-slate-500 uppercase tracking-wider mb-1">Mức độ</p>
                    {getSeverityBadge(MOCK_DIAGNOSIS_RESULT.severity)}
                  </div>
                  <div className="bg-white/60 rounded-lg p-3 text-center border border-amber-100/80">
                    <p className="text-[10px] font-medium text-slate-500 uppercase tracking-wider mb-1">Độ tin cậy</p>
                    <p className="text-lg font-black text-emerald-700">{MOCK_DIAGNOSIS_RESULT.confidence}%</p>
                  </div>
                </div>
              </div>

              {/* Nhận định */}
              <div className="bg-slate-50/50 border border-slate-100 rounded-xl p-5">
                <h3 className="text-sm font-bold text-slate-800 mb-3 flex items-center">
                  <Lightbulb size={15} className="mr-2 text-amber-500" />
                  Nhận định
                </h3>
                <ul className="space-y-2.5">
                  {MOCK_DIAGNOSIS_RESULT.observations.map((obs, idx) => (
                    <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-700">
                      <div className="w-1.5 h-1.5 rounded-full bg-amber-400 mt-2 shrink-0" />
                      {obs}
                    </li>
                  ))}
                </ul>
              </div>

              {/* Gợi ý xử lý */}
              <div className="bg-emerald-50/40 border border-emerald-100 rounded-xl p-5">
                <h3 className="text-sm font-bold text-slate-800 mb-3 flex items-center">
                  <ShieldCheck size={15} className="mr-2 text-emerald-600" />
                  Gợi ý xử lý
                </h3>
                <ul className="space-y-2.5">
                  {MOCK_DIAGNOSIS_RESULT.suggestions.map((sug, idx) => (
                    <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-700">
                      <CheckCircle2 size={14} className="text-emerald-500 mt-0.5 shrink-0" />
                      {sug}
                    </li>
                  ))}
                </ul>
              </div>

              {/* Cảnh báo tham khảo */}
              <div className="bg-sky-50/60 border border-sky-200/60 rounded-xl px-5 py-3.5 flex items-start gap-3">
                <Info size={16} className="text-sky-600 shrink-0 mt-0.5" />
                <p className="text-xs text-sky-800 font-medium leading-relaxed">
                  Kết quả chỉ mang tính tham khảo, không thay thế tư vấn chuyên gia nông nghiệp.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── LỊCH SỬ CHẨN ĐOÁN GẦN ĐÂY ────────────────────────────────────── */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200/80 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/30 flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-800 flex items-center">
            <Clock size={16} className="mr-2 text-slate-500" />
            Lịch sử chẩn đoán gần đây
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Ảnh</th>
                <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Ngày chẩn đoán</th>
                <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Khu canh tác</th>
                <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Loại cây</th>
                <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Kết quả</th>
                <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Mức độ</th>
                <th className="text-center px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Độ tin cậy</th>
                <th className="text-center px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {MOCK_HISTORY.map((item) => (
                <tr key={item.id} className="hover:bg-emerald-50/30 transition-colors">
                  {/* Thumbnail */}
                  <td className="px-6 py-4">
                    <div className="w-10 h-10 rounded-lg overflow-hidden border border-slate-200 shrink-0">
                      <div className="w-full h-full bg-gradient-to-br from-emerald-200 via-green-300 to-lime-200 flex items-center justify-center">
                        <Leaf size={14} className="text-white/80" />
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-slate-700 font-medium whitespace-nowrap">
                    {item.date}
                  </td>
                  <td className="px-6 py-4 text-slate-600 whitespace-nowrap">
                    {item.area}
                  </td>
                  <td className="px-6 py-4 text-slate-600 whitespace-nowrap">
                    {item.crop}
                  </td>
                  <td className="px-6 py-4 text-slate-700 font-medium max-w-[200px]">
                    {item.result}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {getSeverityBadge(item.severity)}
                  </td>
                  <td className="px-6 py-4 text-center">
                    <span className="text-sm font-bold text-slate-700">{item.confidence}%</span>
                  </td>
                  <td className="px-6 py-4 text-center">
                    <button className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200/60 rounded-lg hover:bg-emerald-100 transition-colors">
                      <Eye size={13} />
                      Xem chi tiết
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-slate-100 bg-slate-50/30 flex justify-center">
          <button className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700 hover:text-emerald-800 transition-colors">
            Xem tất cả lịch sử
            <ChevronRight size={15} />
          </button>
        </div>
      </div>

    </div>
  );
}
