import React, { useRef, useState } from 'react';
import { ImageIcon, UploadCloud, X } from 'lucide-react';

/**
 * CultivationImageUpload
 * - Chỉ làm UI/local preview, không upload backend.
 * - Gọi onChange(file) để báo lên parent.
 */
export default function CultivationImageUpload({ value, existingImageUrl, onChange }) {
  const inputRef = useRef(null);
  const [dragOver, setDragOver] = useState(false);

  let previewUrl = null;
  if (value instanceof File) {
    previewUrl = URL.createObjectURL(value);
  } else if (existingImageUrl) {
    previewUrl = existingImageUrl;
  }

  const handleFile = (file) => {
    if (!file) return;
    if (!['image/jpeg', 'image/png'].includes(file.type)) {
      alert('Chỉ hỗ trợ định dạng JPG, PNG.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      alert('Ảnh vượt quá 5MB. Vui lòng chọn ảnh nhỏ hơn.');
      return;
    }
    onChange(file);
  };

  const handleInputChange = (e) => {
    handleFile(e.target.files[0]);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    handleFile(e.dataTransfer.files[0]);
  };

  const handleRemove = () => {
    onChange(null);
    if (inputRef.current) inputRef.current.value = '';
  };

  return (
    <div className="space-y-2">
      {previewUrl ? (
        /* ── Preview ── */
        <div className="relative rounded-xl overflow-hidden border border-slate-200 shadow-sm">
          <img
            src={previewUrl}
            alt="Ảnh khu canh tác"
            className="w-full h-48 object-cover"
          />
          <button
            type="button"
            onClick={handleRemove}
            className="absolute top-2 right-2 bg-white/90 hover:bg-white text-slate-700 rounded-full p-1.5 shadow transition"
            title="Xóa ảnh"
          >
            <X size={16} />
          </button>
        </div>
      ) : (
        /* ── Drop zone ── */
        <div
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          className={`border-2 border-dashed rounded-xl p-6 flex flex-col items-center justify-center text-center transition-colors cursor-pointer
            ${dragOver ? 'border-emerald-400 bg-emerald-50' : 'border-slate-200 bg-slate-50 hover:border-slate-300 hover:bg-white'}`}
          onClick={() => inputRef.current?.click()}
        >
          <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center mb-3 text-slate-400">
            <ImageIcon size={24} strokeWidth={1.5} />
          </div>
          <p className="text-sm font-semibold text-slate-700 mb-1">
            Tải lên ảnh khu canh tác
          </p>
          <p className="text-xs text-slate-500 mb-3">
            Kéo thả ảnh vào đây hoặc
          </p>
          <button
            type="button"
            className="flex items-center gap-1.5 px-4 py-2 border border-emerald-600 text-emerald-700 text-xs font-semibold rounded-lg hover:bg-emerald-50 transition"
            onClick={(e) => { e.stopPropagation(); inputRef.current?.click(); }}
          >
            <UploadCloud size={14} />
            Chọn ảnh từ máy
          </button>
          <p className="text-[11px] text-slate-400 mt-3">
            Hỗ trợ JPG, PNG tối đa 5MB
          </p>
        </div>
      )}

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png"
        className="hidden"
        onChange={handleInputChange}
      />
    </div>
  );
}
