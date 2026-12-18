import { useState } from 'react';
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

  const handleSearch = (e) => {
    e.preventDefault();
    navigate('/candidate/jobs');
  };

  const handleLogout = () => {
    logout();
    navigate('/candidate/login', { replace: true });
  };

  return (
    <div className="cp-root" style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <header style={{ background: '#FFFFFF', borderBottom: '1px solid var(--cp-border)', position: 'sticky', top: 0, zIndex: 40 }}>
        <div style={{ maxWidth: 1280, margin: '0 auto', padding: '0 20px', height: 60, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
          {/* LEFT: LOGO + SEARCH */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flex: 1, maxWidth: 360 }}>
            <div className="cp-brand-mark" style={{ width: 34, height: 34, fontSize: 16, cursor: 'pointer', flexShrink: 0 }} onClick={() => navigate('/candidate/dashboard')}>
              J
            </div>
            <form onSubmit={handleSearch} className="cp-input-wrap" style={{ flex: 1 }}>
              <Search size={15} className="cp-input-icon" />
              <input
                className="cp-input has-icon"
                placeholder="Search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{ borderRadius: 999, height: 36, background: '#F8FAFC', fontSize: 13 }}
              />
            </form>
          </div>

          {/* CENTER: LINKEDIN-STYLE ICON-TOP NAV */}
          <nav aria-label="Candidate Top Navigation" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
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
            <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => navigate('/candidate/communication')} style={{ padding: 7 }}>
              <Bell size={16} />
            </button>
            <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => navigate('/candidate/profile')} style={{ gap: 6, padding: '4px 10px 4px 4px' }}>
              <div style={{ width: 26, height: 26, borderRadius: '50%', background: 'var(--cp-primary)', color: '#FFFFFF', fontSize: 12, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {(candidate?.fullName || 'C').charAt(0).toUpperCase()}
              </div>
              <span style={{ fontSize: 12 }}>Me</span>
            </button>
            <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={handleLogout} title="Logout" style={{ padding: 7, color: 'var(--cp-error)' }}>
              <LogOut size={16} />
            </button>
            <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm cp-mobile-menu-btn" onClick={() => setMobileOpen((o) => !o)}>
              {mobileOpen ? <X size={18} /> : <Menu size={18} />}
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

      <main className="cp-content" style={{ flex: 1 }}>
        <Outlet />
      </main>
      <PopupAdModal />
    </div>
  );
}
