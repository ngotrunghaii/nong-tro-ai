import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Home } from 'lucide-react';

export default function NotFoundPage() {
  const navigate = useNavigate();
  const canGoBack = window.history.state?.idx > 0;

  return (
    <div className="min-h-[70dvh] flex items-center justify-center p-4 text-slate-800">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-sm border border-slate-200 p-6 sm:p-8 text-center">
        <img src="/logo-nth-icon.png" alt="Nông Trợ AI" className="w-16 h-16 object-contain mx-auto mb-4" />
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900">Không tìm thấy trang</h1>
        <p className="text-slate-500 text-sm mt-2">Địa chỉ bạn mở không tồn tại hoặc đã được thay đổi.</p>
        <div className="mt-6 flex flex-col sm:flex-row justify-center gap-3">
          {canGoBack && (
            <button type="button" onClick={() => navigate(-1)} className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors">
              <ArrowLeft size={18} />Quay lại
            </button>
          )}
          <Link to="/" className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-sm font-bold text-white transition-colors">
            <Home size={18} />Về trang chính
          </Link>
        </div>
      </div>
    </div>
  );
}
