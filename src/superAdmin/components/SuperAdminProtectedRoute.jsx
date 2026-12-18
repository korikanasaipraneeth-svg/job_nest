import { Navigate, Outlet } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useSuperAdminAuth } from '../context/SuperAdminAuthContext';

export function ProtectedSuperAdminRoute() {
  const { isAuthenticated, loading } = useSuperAdminAuth();
  if (loading) {
    return (
      <div className="cp-auth-shell">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--cp-primary)', fontWeight: 600 }}>
          <Loader2 size={22} />
          <span>Loading Super Admin Control Center...</span>
        </div>
      </div>
    );
  }
  if (!isAuthenticated) return <Navigate to="/super-admin/login" replace />;
  return <Outlet />;
}

export function PublicOnlySuperAdminRoute({ children }) {
  const { isAuthenticated, loading } = useSuperAdminAuth();
  if (loading) return null;
  if (isAuthenticated) return <Navigate to="/super-admin/dashboard" replace />;
  return children;
}
