import { Navigate, Outlet } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useCandidateAuth } from '../context/CandidateAuthContext';

export function ProtectedCandidateRoute() {
  const { isAuthenticated, loading } = useCandidateAuth();

  if (loading) {
    return (
      <div className="cp-auth-shell">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--cp-primary)', fontWeight: 600 }}>
          <Loader2 size={22} />
          <span>Loading Candidate Portal...</span>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/candidate/login" replace />;
  }

  return <Outlet />;
}

export function PublicOnlyCandidateRoute({ children }) {
  const { isAuthenticated, loading } = useCandidateAuth();
  if (loading) return null;
  if (isAuthenticated) {
    return <Navigate to="/candidate/dashboard" replace />;
  }
  return children;
}
