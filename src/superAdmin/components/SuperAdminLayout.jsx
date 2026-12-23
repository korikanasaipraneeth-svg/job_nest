import { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  BarChart3,
  Users,
  ShieldCheck,
  Building2,
  FileCheck2,
  Activity,
  Database,
  FileText,
  Megaphone,
  CreditCard,
  Bot,
  Plug,
  LifeBuoy,
  Lock,
  Server,
  Settings,
  Menu,
  X,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Bell,
  UserCheck,
} from 'lucide-react';
import { useSuperAdminAuth } from '../context/SuperAdminAuthContext';
import '../../candidate/candidate.css';

const SUPER_ADMIN_NAV = [
  { to: '/super-admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/super-admin/analytics', label: 'Analytics & Reports', icon: BarChart3 },
  { to: '/super-admin/users', label: 'User Management', icon: Users },
  { to: '/super-admin/admin-management', label: 'Admin & Access Management', icon: ShieldCheck },
  { to: '/super-admin/companies', label: 'Company Management', icon: Building2 },
  { to: '/super-admin/job-moderation', label: 'Job Moderation', icon: FileCheck2 },
  { to: '/super-admin/recruitment-monitoring', label: 'Recruitment Monitoring', icon: Activity },
  { to: '/super-admin/master-data', label: 'Master Data', icon: Database },
  { to: '/super-admin/content-management', label: 'Website & Content', icon: FileText },
  { to: '/super-admin/advertisements', label: 'Advertisement Management', icon: Megaphone },
  { to: '/super-admin/finance', label: 'Subscription & Finance', icon: CreditCard },
  { to: '/super-admin/ai-management', label: 'AI Management', icon: Bot },
  { to: '/super-admin/integrations', label: 'Communication & Integrations', icon: Plug },
  { to: '/super-admin/support', label: 'Support Management', icon: LifeBuoy },
  { to: '/super-admin/security', label: 'Security & Audit', icon: Lock },
  { to: '/super-admin/exam-proctoring', label: 'Exam Proctoring', icon: ShieldCheck },
  { to: '/super-admin/system-monitoring', label: 'System Monitoring', icon: Server },
  { to: '/super-admin/settings', label: 'Platform Settings', icon: Settings },
];

export default function SuperAdminLayout() {
  const { admin, logout } = useSuperAdminAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);

  const currentNav = SUPER_ADMIN_NAV.find((item) => location.pathname.startsWith(item.to)) || SUPER_ADMIN_NAV[0];

  return (
    <div className="cp-root cp-dashboard-shell">
      <div className={`cp-mobile-overlay ${mobileOpen ? 'open' : ''}`} onClick={() => setMobileOpen(false)} />

      <aside className={`cp-sidebar ${collapsed ? 'collapsed' : ''} ${mobileOpen ? 'mobile-open' : ''}`}>
        <div className="cp-sidebar-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div className="cp-brand-mark" style={{ width: 32, height: 32, fontSize: 15 }}>S</div>
            {!collapsed && <span className="cp-brand-name" style={{ fontSize: 16 }}>JobNest Admin</span>}
          </div>
          <button
            type="button"
            className="cp-btn cp-btn-secondary cp-btn-sm"
            style={{ padding: 6 }}
            onClick={() => setCollapsed((c) => !c)}
            aria-label="Toggle sidebar"
          >
            {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
          </button>
        </div>

        <nav className="cp-nav-list" aria-label="Super Admin Navigation">
          {SUPER_ADMIN_NAV.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) => `cp-nav-item ${isActive ? 'active' : ''}`}
                onClick={() => setMobileOpen(false)}
                title={collapsed ? item.label : undefined}
              >
                <Icon size={18} style={{ flexShrink: 0 }} />
                {!collapsed && <span>{item.label}</span>}
              </NavLink>
            );
          })}
        </nav>

        <div style={{ padding: 12, borderTop: '1px solid var(--cp-border)' }}>
          <button
            type="button"
            className="cp-nav-item"
            title={collapsed ? 'Logout' : undefined}
            aria-label="Logout"
            style={{ width: '100%', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--cp-error)' }}
            onClick={() => {
              logout();
              navigate('/super-admin/login', { replace: true });
            }}
          >
            <LogOut size={18} style={{ flexShrink: 0 }} />
            {!collapsed && <span>Logout</span>}
          </button>
        </div>
      </aside>

      <div className="cp-main-area">
        <header className="cp-topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button
              type="button"
              className="cp-btn cp-btn-secondary cp-btn-sm cp-mobile-menu-btn"
              onClick={() => setMobileOpen((o) => !o)}
              aria-label="Toggle navigation menu"
            >
              {mobileOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
            <div>
              <div style={{ fontSize: 12, color: 'var(--cp-text-muted)' }}>Super Admin Control Center • {admin?.role}</div>
              <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--cp-text)' }}>{currentNav.label}</div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', position: 'relative' }}>
            <button
              type="button"
              className="cp-btn cp-btn-secondary cp-btn-sm"
              onClick={() => navigate('/super-admin/security')}
              title="Security & Audit Alerts"
              aria-label="Security & Audit Alerts"
              style={{ padding: '6px 8px' }}
            >
              <Bell size={16} />
            </button>
            <span className="cp-badge cp-badge-primary">{admin?.role || 'Admin'}</span>
            <button
              type="button"
              className="cp-btn cp-btn-secondary cp-btn-sm"
              onClick={() => setAccountMenuOpen((o) => !o)}
              style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 600 }}
            >
              <UserCheck size={15} color="var(--cp-primary)" />
              <span>{admin?.fullName || 'Super Admin'}</span>
            </button>
            {accountMenuOpen && (
              <div
                style={{
                  position: 'absolute',
                  top: '100%',
                  right: 0,
                  marginTop: 6,
                  minWidth: 190,
                  background: 'var(--cp-surface, #fff)',
                  border: '1px solid var(--cp-border)',
                  borderRadius: 10,
                  boxShadow: '0 10px 25px rgba(15, 23, 42, 0.1)',
                  padding: 6,
                  zIndex: 50,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 2,
                }}
              >
                <button
                  type="button"
                  className="cp-nav-item"
                  style={{ width: '100%', border: 'none', background: 'none', textAlign: 'left', fontSize: 13, cursor: 'pointer' }}
                  onClick={() => {
                    setAccountMenuOpen(false);
                    navigate('/super-admin/settings');
                  }}
                >
                  <Settings size={15} />
                  <span>Platform Settings</span>
                </button>
                <button
                  type="button"
                  className="cp-nav-item"
                  style={{ width: '100%', border: 'none', background: 'none', textAlign: 'left', fontSize: 13, cursor: 'pointer' }}
                  onClick={() => {
                    setAccountMenuOpen(false);
                    navigate('/super-admin/security');
                  }}
                >
                  <Lock size={15} />
                  <span>Security & Audit</span>
                </button>
                <button
                  type="button"
                  className="cp-nav-item"
                  style={{ width: '100%', border: 'none', background: 'none', textAlign: 'left', fontSize: 13, cursor: 'pointer', color: 'var(--cp-error)' }}
                  onClick={() => {
                    setAccountMenuOpen(false);
                    logout();
                    navigate('/super-admin/login', { replace: true });
                  }}
                >
                  <LogOut size={15} />
                  <span>Logout</span>
                </button>
              </div>
            )}
          </div>
        </header>

        <main className="cp-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
