import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

/**
 * RootRedirect — xử lý route "/":
 * - Đang tải auth state → hiện spinner
 * - Đã đăng nhập → chuyển sang /overview (dashboard)
 * - Chưa đăng nhập → chuyển sang /login
 */
export default function RootRedirect() {
  const { token, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 text-slate-500">
        <div className="w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mb-4"></div>
        <p className="text-sm font-medium">Đang tải...</p>
      </div>
    );
  }

  if (token) {
    return <Navigate to="/overview" replace />;
  }

  return <Navigate to="/login" replace />;
}
