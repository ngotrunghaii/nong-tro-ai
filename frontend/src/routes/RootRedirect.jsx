import SessionStatus from '../components/auth/SessionStatus';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

/**
 * RootRedirect — xử lý route "/":
 * - Đang tải auth state → hiện spinner
 * - Phiên đã xác minh → admin tới /admin, farmer tới /overview
 * - Chưa đăng nhập → chuyển sang /login
 */
export default function RootRedirect() {
  const { token, user, isLoading, verificationError } = useAuth();

  if (isLoading || verificationError) return <SessionStatus />;

  if (token) {
    if (user?.role === 'admin') {
      return <Navigate to="/admin" replace />;
    }
    return <Navigate to="/overview" replace />;
  }

  return <Navigate to="/login" replace />;
}
