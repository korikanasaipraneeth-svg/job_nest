import { useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Home,
  User,
  FileText,
  Briefcase,
  ClipboardList,
  Building2,
  CalendarCheck,
  GraduationCap,
  MessageSquare,
  Settings,
  Search,
  Bell,
  ChevronDown,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { useCandidateAuth } from '../context/CandidateAuthContext';
import PopupAdModal from '../../components/PopupAdModal';
import '../candidate.css';

const PRIMARY_NAV = [
  { to: '/candidate/dashboard', label: 'Home', icon: Home },
  { to: '/candidate/profile', label: 'Profile', icon: User },
  { to: '/candidate/jobs', label: 'Jobs', icon: Briefcase },
  { to: '/candidate/applications', label: 'Applications', icon: ClipboardList },
  { to: '/candidate/companies', label: 'Companies', icon: Building2 },
  { to: '/candidate/communication', label: 'Messaging', icon: MessageSquare },
];

const MORE_NAV = [
  { to: '/candidate/resume', label: 'Resume & AI Tools', icon: FileText },
  { to: '/candidate/interviews', label: 'Interviews & Assessments', icon: CalendarCheck },
  { to: '/candidate/career', label: 'Career Development', icon: GraduationCap },
  { to: '/candidate/account', label: 'Account & Support', icon: Settings },
];

export default function CandidateLayout() {
  const { candidate, logout } = useCandidateAuth();
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [moreOpen, setMoreOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [examLockdown, setExamLockdown] = useState(false);

  useEffect(() => {
    const onLockdown = (e) => {
      setExamLockdown(Boolean(e?.detail?.active));
    };
    window.addEventListener('jobnest:exam-lockdown', onLockdown);
    return () => window.removeEventListener('jobnest:exam-lockdown', onLockdown);
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    const q = searchTerm.trim();
    navigate(q ? `/candidate/jobs?q=${encodeURIComponent(q)}` : '/candidate/jobs');
  };

  const handleLogout = () => {
    logout();
    navigate('/candidate/login', { replace: true });
  };

  return (
    <div className="cp-root" style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      {!examLockdown && (
      <header style={{ background: '#FFFFFF', borderBottom: '1px solid var(--cp-border)', position: 'sticky', top: 0, zIndex: 40 }}>
        <div style={{ maxWidth: 1280, margin: '0 auto', padding: '0 20px', height: 60, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
          {/* LEFT: LOGO + SEARCH */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flex: 1, maxWidth: 360 }}>
            <button
              type="button"
              className="cp-brand-mark"
              aria-label="Go to Candidate Dashboard"
              style={{ width: 34, height: 34, fontSize: 16, cursor: 'pointer', flexShrink: 0, border: 'none' }}
              onClick={() => navigate('/candidate/dashboard')}
            >
              J
            </button>
            <form onSubmit={handleSearch} className="cp-input-wrap" style={{ flex: 1 }}>
              <Search size={15} className="cp-input-icon" aria-hidden="true" />
              <input
                className="cp-input has-icon"
                placeholder="Search jobs, skills..."
                aria-label="Search jobs and skills"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{ borderRadius: 999, height: 36, background: 'var(--cp-bg)', fontSize: 13 }}
              />
            </form>
          </div>

          {/* CENTER: LINKEDIN-STYLE ICON-TOP NAV (collapses on mobile via CSS) */}
          <nav aria-label="Candidate Top Navigation" className="cp-desktop-nav">
            {PRIMARY_NAV.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  style={({ isActive }) => ({
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '6px 14px',
                    fontSize: 11,
                    fontWeight: isActive ? 700 : 500,
                    color: isActive ? 'var(--cp-primary)' : 'var(--cp-text-muted)',
                    borderBottom: isActive ? '2px solid var(--cp-primary)' : '2px solid transparent',
                    textDecoration: 'none',
                    gap: 2,
                  })}
                >
                  <Icon size={18} />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}

            <div style={{ position: 'relative' }}>
              <button
                type="button"
                onClick={() => setMoreOpen((o) => !o)}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '6px 14px',
                  fontSize: 11,
                  fontWeight: 500,
                  color: 'var(--cp-text-muted)',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  gap: 2,
                }}
              >
                <Menu size={18} />
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 2 }}>More <ChevronDown size={11} /></span>
              </button>
              {moreOpen && (
                <div className="cp-card" style={{ position: 'absolute', right: 0, top: 54, width: 230, padding: 8, zIndex: 60 }}>
                  {MORE_NAV.map((m) => {
                    const Icon = m.icon;
                    return (
                      <NavLink
                        key={m.to}
                        to={m.to}
                        onClick={() => setMoreOpen(false)}
                        className="cp-nav-item"
                        style={{ padding: '8px 12px', fontSize: 13 }}
                      >
                        <Icon size={15} /> <span>{m.label}</span>
                      </NavLink>
                    );
                  })}
                </div>
              )}
            </div>
          </nav>

          {/* RIGHT: NOTIFICATIONS + ME + LOGOUT */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" aria-label="Notifications and messages" onClick={() => navigate('/candidate/communication')} style={{ padding: 7 }}>
              <Bell size={16} aria-hidden="true" />
            </button>
            <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" aria-label="My Profile" onClick={() => navigate('/candidate/profile')} style={{ gap: 6, padding: '4px 10px 4px 4px' }}>
              <div style={{ width: 26, height: 26, borderRadius: '50%', background: 'var(--cp-primary)', color: '#FFFFFF', fontSize: 12, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {(candidate?.fullName || 'C').charAt(0).toUpperCase()}
              </div>
              <span style={{ fontSize: 12 }}>Me</span>
            </button>
            <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={handleLogout} title="Logout" aria-label="Logout" style={{ padding: 7, color: 'var(--cp-error)' }}>
              <LogOut size={16} aria-hidden="true" />
            </button>
            <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm cp-mobile-menu-btn" aria-label="Toggle navigation menu" aria-expanded={mobileOpen} onClick={() => setMobileOpen((o) => !o)}>
              {mobileOpen ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div style={{ padding: '12px 16px', borderTop: '1px solid var(--cp-border)', display: 'flex', flexWrap: 'wrap', gap: 8, background: '#FFFFFF' }}>
            {[...PRIMARY_NAV, ...MORE_NAV].map((item) => (
              <NavLink key={item.to} to={item.to} className="cp-nav-item" style={{ padding: '6px 12px', fontSize: 13 }} onClick={() => setMobileOpen(false)}>
                {item.label}
              </NavLink>
            ))}
          </div>
        )}
      </header>
      )}

      <main className="cp-content" style={{ flex: 1 }}>
        <Outlet />
      </main>
      {!examLockdown && <PopupAdModal />}
    </div>
  );
}
