import { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Building2,
  Users,
  FilePlus2,
  Briefcase,
  BarChart3,
  UserSearch,
  ClipboardCheck,
  Kanban,
  CalendarClock,
  Award,
  MessageSquare,
  Settings,
  Menu,
  X,
  LogOut,
  ChevronLeft,
  ChevronRight,
  ShieldAlert,
} from 'lucide-react';
import { useCompanyAuth } from '../context/CompanyAuthContext';
import '../../candidate/candidate.css';

const COMPANY_NAV_ITEMS = [
  { to: '/company/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/company/profile', label: 'Company Profile', icon: Building2 },
  { to: '/company/team', label: 'Team & Access Management', icon: Users },
  { to: '/company/requisitions', label: 'Job Requisitions', icon: FilePlus2 },
  { to: '/company/jobs', label: 'Job Management', icon: Briefcase },
  { to: '/company/job-analytics', label: 'Job Analytics', icon: BarChart3 },
  { to: '/company/candidates', label: 'Candidate Management', icon: UserSearch },
  { to: '/company/applications', label: 'Applications & Screening', icon: ClipboardCheck },
  { to: '/company/recruitment-pipeline', label: 'Recruitment Pipeline', icon: Kanban },
  { to: '/company/interviews', label: 'Interviews & Assessments', icon: CalendarClock },
  { to: '/company/offers', label: 'Offers & Hiring', icon: Award },
  { to: '/company/communication', label: 'Communication & Reports', icon: MessageSquare },
  { to: '/company/settings', label: 'Billing & Settings', icon: Settings },
];

export default function CompanyLayout() {
  const { user, company, logout } = useCompanyAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const currentNav = COMPANY_NAV_ITEMS.find((item) => location.pathname.startsWith(item.to)) || COMPANY_NAV_ITEMS[0];

  const handleLogout = () => {
    logout();
    navigate('/company/login', { replace: true });
  };

  return (
    <div className="cp-root cp-dashboard-shell">
      <div className={`cp-mobile-overlay ${mobileOpen ? 'open' : ''}`} onClick={() => setMobileOpen(false)} />

      <aside className={`cp-sidebar ${collapsed ? 'collapsed' : ''} ${mobileOpen ? 'mobile-open' : ''}`}>
        <div className="cp-sidebar-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div className="cp-brand-mark" style={{ width: 32, height: 32, fontSize: 15 }}>J</div>
            {!collapsed && <span className="cp-brand-name" style={{ fontSize: 17 }}>JobNest Employer</span>}
          </div>
          <button
            type="button"
            className="cp-btn cp-btn-secondary cp-btn-sm"
            style={{ padding: 6 }}
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
          </button>
        </div>

        <nav className="cp-nav-list" aria-label="Company Portal Navigation">
          {COMPANY_NAV_ITEMS.map((item) => {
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
            onClick={handleLogout}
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
              <div style={{ fontSize: 12, color: 'var(--cp-text-muted)' }}>
                {company?.name || 'Company Portal'} • {user?.role}
              </div>
              <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--cp-text)' }}>{currentNav.label}</div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {company?.verificationStatus !== 'Approved' && (
              <button
                type="button"
                className="cp-btn cp-btn-secondary cp-btn-sm"
                style={{ color: '#B45309', borderColor: '#FDE68A', background: '#FFFBEB' }}
                onClick={() => navigate('/company/verification')}
              >
                <ShieldAlert size={14} /> {company?.verificationStatus || 'Verification Pending'}
              </button>
            )}
            <button
              type="button"
              className="cp-btn cp-btn-primary cp-btn-sm"
              onClick={() => navigate('/company/jobs')}
            >
              + Post Job
            </button>
          </div>
        </header>

        <main className="cp-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
