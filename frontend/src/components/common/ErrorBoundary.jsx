import React from 'react';
import { AlertTriangle, RefreshCw, LogOut, Home, ChevronDown, ChevronUp } from 'lucide-react';
import { authStorage } from '../../utils/authStorage';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
      showDetails: false,
    };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('[ErrorBoundary] Lỗi render trong ứng dụng:', error, errorInfo);
    this.setState({ errorInfo });
  }

  handleReload = () => {
    window.location.reload();
  };

  handleGoHome = () => {
    window.location.href = '/';
  };

  handleClearAndRelogin = () => {
    authStorage.clearAll();
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.getRegistrations().then((registrations) => {
        for (const reg of registrations) {
          reg.unregister();
        }
      });
    }
    window.location.href = '/login';
  };

  toggleDetails = () => {
    this.setState((prev) => ({ showDetails: !prev.showDetails }));
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 sm:p-6 text-slate-800">
          <div className="max-w-lg w-full bg-white rounded-3xl border border-slate-200 shadow-xl p-6 sm:p-8 flex flex-col items-center text-center">
            <div className="w-16 h-16 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600 mb-4 shadow-xs">
              <AlertTriangle size={32} />
            </div>

            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 mb-2">
              Đã xảy ra sự cố hiển thị
            </h1>
            <p className="text-slate-500 text-sm mb-6 leading-relaxed">
              Hệ thống Nông Trợ AI gặp lỗi không mong muốn khi tải trang này. Bạn có thể thử tải lại hoặc xóa bộ nhớ tạm để khắc phục.
            </p>

            <div className="flex flex-col sm:flex-row gap-3 w-full mb-4">
              <button
                onClick={this.handleReload}
                className="flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold shadow-sm transition-colors cursor-pointer"
              >
                <RefreshCw size={16} />
                Tải lại trang
              </button>
              <button
                onClick={this.handleGoHome}
                className="flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-bold transition-colors cursor-pointer"
              >
                <Home size={16} />
                Về trang chủ
              </button>
            </div>

            <button
              onClick={this.handleClearAndRelogin}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-red-200 bg-red-50/50 hover:bg-red-100/60 text-red-600 text-xs font-bold transition-colors mb-4 cursor-pointer"
            >
              <LogOut size={14} />
              Xóa dữ liệu tạm &amp; Đăng nhập lại
            </button>

            {/* Error Details Toggle */}
            <div className="w-full pt-4 border-t border-slate-100">
              <button
                onClick={this.toggleDetails}
                className="flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-slate-600 mx-auto transition-colors cursor-pointer"
              >
                <span>{this.state.showDetails ? 'Ẩn chi tiết kỹ thuật' : 'Xem chi tiết kỹ thuật'}</span>
                {this.state.showDetails ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
              </button>

              {this.state.showDetails && (
                <div className="mt-3 text-left bg-slate-900 text-slate-100 rounded-xl p-4 text-xs font-mono overflow-x-auto max-h-48">
                  <p className="text-red-400 font-bold mb-1">
                    {this.state.error?.toString()}
                  </p>
                  <pre className="text-slate-400 whitespace-pre-wrap text-[11px]">
                    {this.state.errorInfo?.componentStack || this.state.error?.stack}
                  </pre>
                </div>
              )}
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
