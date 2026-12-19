import { Navigate, Outlet } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useCompanyAuth } from '../context/CompanyAuthContext';
import '../../candidate/candidate.css';

export function ProtectedCompanyRoute() {
  const { isAuthenticated, loading } = useCompanyAuth();

  if (loading) {
    return (
      <div className="cp-auth-shell">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--cp-primary)', fontWeight: 600 }}>
          <Loader2 size={22} />
          <span>Loading Company Portal...</span>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/company/login" replace />;
  }

  return <Outlet />;
}

export function PublicOnlyCompanyRoute({ children }) {
  const { isAuthenticated, loading } = useCompanyAuth();
  if (loading) return null;
  if (isAuthenticated) {
    return <Navigate to="/company/dashboard" replace />;
  }
  return children;
}
