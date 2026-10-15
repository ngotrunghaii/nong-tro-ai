import SessionStatus from '../components/auth/SessionStatus';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

export default function AdminRoute({ children }) {
  const { token, user, isLoading, verificationError } = useAuth();
  const location = useLocation();

  if (isLoading || verificationError) return <SessionStatus />;

  if (!token) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (!user || user.role !== 'admin') {
    return <Navigate to="/overview" replace />;
  }

  return children;
}
