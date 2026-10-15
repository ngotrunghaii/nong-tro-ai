import SessionStatus from '../components/auth/SessionStatus';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

export default function ProtectedRoute({ children }) {
  const { token, isLoading, verificationError } = useAuth();
  const location = useLocation();

  if (isLoading || verificationError) return <SessionStatus />;

  if (!token) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
}
