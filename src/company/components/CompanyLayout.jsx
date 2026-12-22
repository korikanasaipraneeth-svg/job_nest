import { useEffect, useState } from 'react';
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
  Bell,
  ChevronDown,
  CheckCheck,
} from 'lucide-react';
import { useCompanyAuth } from '../context/CompanyAuthContext';
import '../../candidate/candidate.css';
import '../company.css';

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
  const { user, company, logout, apiFetch } = useCompanyAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);

  const currentNav = COMPANY_NAV_ITEMS.find((item) => location.pathname.startsWith(item.to)) || COMPANY_NAV_ITEMS[0];

  useEffect(() => {
    let active = true;
    apiFetch('/api/company/notifications')
      .then((d) => {
        if (active && Array.isArray(d?.notifications)) {
          setNotifications(d.notifications);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [apiFetch, location.pathname]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const markAllRead = async () => {
    try {
      await apiFetch('/api/company/notifications/read-all', { method: 'POST' });
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    } catch {
      // ignore
    }
  };

  const markOneRead = async (id, link) => {
    try {
      await apiFetch(`/api/company/notifications/${id}/read`, { method: 'POST' });
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    } catch {
      // ignore
    }
    setNotifOpen(false);
    if (link) navigate(link);
  };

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
                title={item.label}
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
              <div style={{ fontSize: 12, color: 'var(--cp-text-muted)', display: 'flex', alignItems: 'center', gap: 6 }}>
                <span>{company?.name || 'Company Portal'}</span>
                <span>/</span>
                <span style={{ color: 'var(--cp-primary)', fontWeight: 600 }}>{currentNav.label}</span>
              </div>
              <div style={{ fontSize: 17, fontWeight: 700, color: 'var(--cp-text)', letterSpacing: '-0.01em' }}>{currentNav.label}</div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 12, position: 'relative' }}>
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

            {/* Notification Center */}
            <div style={{ position: 'relative' }}>
              <button
                type="button"
                className="cp-btn cp-btn-secondary cp-btn-sm"
                style={{ padding: '0 10px', position: 'relative' }}
                onClick={() => {
                  setNotifOpen((o) => !o);
                  setProfileOpen(false);
                }}
                aria-label="Notifications"
              >
                <Bell size={16} />
                {unreadCount > 0 && (
                  <span
                    style={{
                      position: 'absolute',
                      top: -4,
                      right: -4,
                      background: 'var(--cp-error)',
                      color: '#fff',
                      fontSize: 10,
                      fontWeight: 700,
                      minWidth: 16,
                      height: 16,
                      borderRadius: 999,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: '0 4px',
                    }}
                  >
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div
                  className="cp-card"
                  style={{
                    position: 'absolute',
                    right: 0,
                    top: 44,
                    width: 340,
                    maxHeight: 400,
                    overflowY: 'auto',
                    padding: 0,
                    zIndex: 60,
                    boxShadow: 'var(--cp-shadow-md)',
                  }}
                >
                  <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--cp-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontWeight: 700, fontSize: 14 }}>Notifications</span>
                    {unreadCount > 0 && (
                      <button type="button" onClick={markAllRead} style={{ background: 'none', border: 'none', color: 'var(--cp-primary)', fontSize: 12, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4 }}>
                        <CheckCheck size={14} /> Mark all read
                      </button>
                    )}
                  </div>
                  {notifications.length === 0 ? (
                    <div style={{ padding: 24, textAlign: 'center', color: 'var(--cp-text-muted)', fontSize: 13 }}>
                      No notifications yet.
                    </div>
                  ) : (
                    <div>
                      {notifications.slice(0, 15).map((n) => (
                        <div
                          key={n.id}
                          onClick={() => markOneRead(n.id, n.link)}
                          style={{
                            padding: '12px 16px',
                            borderBottom: '1px solid var(--cp-border)',
                            background: n.read ? 'transparent' : 'var(--cp-primary-light)',
                            cursor: 'pointer',
                          }}
                        >
                          <div style={{ fontSize: 13, fontWeight: n.read ? 500 : 700, color: 'var(--cp-text)' }}>{n.title}</div>
                          <div style={{ fontSize: 12, color: 'var(--cp-text-muted)', marginTop: 2 }}>{n.message}</div>
                          <div style={{ fontSize: 11, color: 'var(--cp-text-muted)', marginTop: 4 }}>
                            {new Date(n.createdAt).toLocaleString()}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* User Profile Menu */}
            <div style={{ position: 'relative' }}>
              <button
                type="button"
                className="cp-btn cp-btn-secondary cp-btn-sm"
                onClick={() => {
                  setProfileOpen((o) => !o);
                  setNotifOpen(false);
                }}
              >
                <div
                  style={{
                    width: 22,
                    height: 22,
                    borderRadius: '50%',
                    background: 'var(--cp-primary)',
                    color: '#fff',
                    fontSize: 11,
                    fontWeight: 700,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {(user?.name || user?.email || 'U').charAt(0).toUpperCase()}
                </div>
                <span style={{ maxWidth: 120, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {user?.name || user?.email}
                </span>
                <ChevronDown size={14} />
              </button>

              {profileOpen && (
                <div
                  className="cp-card"
                  style={{
                    position: 'absolute',
                    right: 0,
                    top: 44,
                    width: 220,
                    padding: 8,
                    zIndex: 60,
                    boxShadow: 'var(--cp-shadow-md)',
                  }}
                >
                  <div style={{ padding: '8px 10px', borderBottom: '1px solid var(--cp-border)', marginBottom: 6 }}>
                    <div style={{ fontSize: 13, fontWeight: 700 }}>{user?.name || 'User'}</div>
                    <div style={{ fontSize: 12, color: 'var(--cp-text-muted)' }}>{user?.role}</div>
                  </div>
                  <button
                    type="button"
                    className="cp-nav-item"
                    style={{ width: '100%', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--cp-error)' }}
                    onClick={handleLogout}
                  >
                    <LogOut size={16} /> Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="cp-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
