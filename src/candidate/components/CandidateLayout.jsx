import { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Bell,
  ChevronDown,
  Globe,
  Headphones,
  LogOut,
  Mail,
  Menu,
  ShieldAlert,
  ArrowRight,
  X,
} from 'lucide-react';
import { useCandidateAuth } from '../context/CandidateAuthContext';
import PopupAdModal from '../../components/PopupAdModal';
import SiteFooter from '../../components/SiteFooter';
import '../candidate.css';

const PRIMARY_NAV = [
  { to: '/candidate/dashboard', label: 'Home' },
  { to: '/candidate/jobs', label: 'Jobs' },
  { to: '/candidate/applications', label: 'Applications' },
  { to: '/candidate/resume', label: 'Resume Tools' },
  { to: '/candidate/interviews', label: 'Interviews' },
];

const MORE_NAV = [
  { to: '/candidate/companies', label: 'Companies' },
  { to: '/candidate/communication', label: 'Messages & Alerts' },
  { to: '/candidate/profile', label: 'My Profile' },
  { to: '/candidate/account', label: 'Account & Support' },
];

const FOOTER_TABS = {
  'Browse Jobs by': [
    { label: 'Jobs By Skill', to: '/candidate/jobs' },
    { label: 'Jobs By Location', to: '/candidate/jobs' },
    { label: 'Jobs By Experience', to: '/candidate/jobs' },
    { label: 'Remote Jobs', to: '/candidate/jobs?q=Remote' },
    { label: 'Fresher Jobs', to: '/candidate/jobs?exp=0' },
  ],
  'Trending Skills': [
    { label: 'React Developer', to: '/candidate/jobs?q=React' },
    { label: 'Node.js Developer', to: '/candidate/jobs?q=Node.js' },
    { label: 'Python Developer', to: '/candidate/jobs?q=Python' },
    { label: 'Data Analyst', to: '/candidate/jobs?q=Data' },
    { label: 'UI/UX Designer', to: '/candidate/jobs?q=Figma' },
  ],
  'Top Companies': [
    { label: 'Infosys', to: '/candidate/jobs?q=Infosys' },
    { label: 'TCS Digital', to: '/candidate/jobs?q=TCS' },
    { label: 'Flipkart', to: '/candidate/jobs?q=Flipkart' },
    { label: 'Swiggy', to: '/candidate/jobs?q=Swiggy' },
    { label: 'PhonePe', to: '/candidate/jobs?q=PhonePe' },
    { label: 'Zoho', to: '/candidate/jobs?q=Zoho' },
  ],
  'Career Resources': [
    { label: 'Resume Builder & ATS', to: '/candidate/resume' },
    { label: 'Interview Prep', to: '/interview-prep' },
    { label: 'Salary Guide', to: '/salary-guide' },
    { label: 'Career Solutions', to: '/career-solutions' },
  ],
};

export default function CandidateLayout() {
  const { candidate, logout } = useCandidateAuth();
  const navigate = useNavigate();
  const [moreOpen, setMoreOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [examLockdown, setExamLockdown] = useState(false);
  const [footerTab, setFooterTab] = useState('Browse Jobs by');
  const moreRef = useRef(null);

  useEffect(() => {
    const onLockdown = (e) => {
      setExamLockdown(Boolean(e?.detail?.active));
    };
    window.addEventListener('jobnest:exam-lockdown', onLockdown);
    return () => window.removeEventListener('jobnest:exam-lockdown', onLockdown);
  }, []);

  useEffect(() => {
    const handleOutside = (e) => {
      if (moreRef.current && !moreRef.current.contains(e.target)) {
        setMoreOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/candidate/login', { replace: true });
  };

  const firstName = (candidate?.fullName || 'Candidate').split(' ')[0];
  const initial = firstName.charAt(0).toUpperCase();

  return (
    <div className="cp-root" style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      {!examLockdown && (
        <header style={{ background: '#FFFFFF', borderBottom: '1px solid var(--cp-border)', position: 'fixed', top: 0, left: 0, right: 0, zIndex: 50, boxShadow: '0 2px 10px rgba(15, 23, 42, 0.04)' }}>
          <div style={{ maxWidth: 1280, margin: '0 auto', padding: '0 24px', height: 64, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 20 }}>
            {/* LEFT: BRAND */}
            <button
              type="button"
              onClick={() => navigate('/candidate/dashboard')}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 10, background: 'none', border: 'none', cursor: 'pointer', padding: 0, flexShrink: 0 }}
              aria-label="Go to JobNest Candidate Home"
            >
              <span className="cp-brand-mark" style={{ width: 34, height: 34, fontSize: 16 }}>
                J
              </span>
              <span style={{ fontSize: 18, fontWeight: 800, color: 'var(--cp-text)', letterSpacing: '-0.02em', whiteSpace: 'nowrap' }}>
                JobNest
              </span>
            </button>

            {/* CENTER: CLEAN SINGLE-ROW HORIZONTAL NAV */}
            <nav aria-label="Candidate Top Navigation" className="cp-desktop-nav" style={{ alignItems: 'center', gap: 6, flexShrink: 0 }}>
              {PRIMARY_NAV.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  style={({ isActive }) => ({
                    padding: '8px 13px',
                    borderRadius: 999,
                    fontSize: 13.5,
                    fontWeight: isActive ? 700 : 500,
                    color: isActive ? 'var(--cp-primary)' : 'var(--cp-text)',
                    background: isActive ? 'var(--cp-lavender)' : 'transparent',
                    textDecoration: 'none',
                    whiteSpace: 'nowrap',
                    transition: 'background 0.15s ease, color 0.15s ease',
                  })}
                >
                  {item.label}
                </NavLink>
              ))}

              <div ref={moreRef} style={{ position: 'relative' }}>
                <button
                  type="button"
                  onClick={() => setMoreOpen((o) => !o)}
                  aria-expanded={moreOpen}
                  style={{
                    padding: '8px 12px',
                    borderRadius: 999,
                    fontSize: 13.5,
                    fontWeight: 500,
                    color: moreOpen ? 'var(--cp-primary)' : 'var(--cp-text)',
                    background: moreOpen ? 'var(--cp-lavender)' : 'transparent',
                    border: 'none',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                    whiteSpace: 'nowrap',
                  }}
                >
                  <span>More</span>
                  <ChevronDown size={14} />
                </button>
                {moreOpen && (
                  <div
                    className="cp-card"
                    style={{
                      position: 'absolute',
                      right: 0,
                      top: 'calc(100% + 10px)',
                      width: 210,
                      padding: 6,
                      zIndex: 60,
                      boxShadow: 'var(--cp-shadow-lg)',
                      borderRadius: 14,
                    }}
                  >
                    {MORE_NAV.map((m) => (
                      <NavLink
                        key={m.to}
                        to={m.to}
                        onClick={() => setMoreOpen(false)}
                        style={({ isActive }) => ({
                          display: 'block',
                          padding: '9px 12px',
                          borderRadius: 8,
                          fontSize: 13,
                          fontWeight: isActive ? 700 : 500,
                          color: isActive ? 'var(--cp-primary)' : 'var(--cp-text)',
                          background: isActive ? 'var(--cp-lavender)' : 'transparent',
                          textDecoration: 'none',
                          whiteSpace: 'nowrap',
                        })}
                      >
                        {m.label}
                      </NavLink>
                    ))}
                  </div>
                )}
              </div>
            </nav>

            {/* RIGHT: BELL + PROFILE PILL + LOGOUT */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
              <button
                type="button"
                className="cp-btn cp-btn-secondary cp-btn-sm"
                aria-label="Notifications and messages"
                onClick={() => navigate('/candidate/communication')}
                style={{ width: 36, height: 36, padding: 0, borderRadius: '50%' }}
              >
                <Bell size={16} aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="My Profile"
                onClick={() => navigate('/candidate/profile')}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                  height: 36,
                  padding: '3px 12px 3px 4px',
                  borderRadius: 999,
                  background: 'var(--cp-soft-lavender)',
                  border: '1px solid var(--cp-border)',
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                <span
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: '50%',
                    background: 'var(--cp-primary)',
                    color: '#FFFFFF',
                    fontSize: 12,
                    fontWeight: 700,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    overflow: 'hidden',
                  }}
                >
                  {candidate?.photoUrl || candidate?.avatarUrl ? (
                    <img
                      src={candidate.photoUrl || candidate.avatarUrl}
                      alt={firstName}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  ) : (
                    initial
                  )}
                </span>
                <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--cp-text)' }}>
                  Hi, {firstName}
                </span>
              </button>
              <button
                type="button"
                className="cp-btn cp-btn-secondary cp-btn-sm"
                onClick={handleLogout}
                title="Logout"
                aria-label="Logout"
                style={{ width: 36, height: 36, padding: 0, borderRadius: '50%', color: 'var(--cp-error)' }}
              >
                <LogOut size={16} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="cp-btn cp-btn-secondary cp-btn-sm cp-mobile-menu-btn"
                aria-label="Toggle navigation menu"
                aria-expanded={mobileOpen}
                onClick={() => setMobileOpen((o) => !o)}
              >
                {mobileOpen ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
              </button>
            </div>
          </div>

          {mobileOpen && (
            <div style={{ padding: '12px 16px', borderTop: '1px solid var(--cp-border)', display: 'flex', flexWrap: 'wrap', gap: 8, background: '#FFFFFF' }}>
              {[...PRIMARY_NAV, ...MORE_NAV].map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  style={({ isActive }) => ({
                    padding: '7px 13px',
                    borderRadius: 999,
                    fontSize: 13,
                    fontWeight: isActive ? 700 : 500,
                    color: isActive ? 'var(--cp-primary)' : 'var(--cp-text)',
                    background: isActive ? 'var(--cp-lavender)' : 'var(--cp-bg)',
                    textDecoration: 'none',
                  })}
                >
                  {item.label}
                </NavLink>
              ))}
            </div>
          )}
        </header>
      )}

      <main className="cp-content" style={{ flex: 1, paddingTop: examLockdown ? undefined : 84 }}>
        <Outlet />
      </main>

      {!examLockdown && (
        <div style={{ marginTop: 36 }}>
          {/* FULL-WIDTH SEAMLESS FRAUD ALERT BAR */}
          <div
            style={{
              background: '#FFFBEB',
              borderTop: '1px solid #FDE68A',
              padding: '12px 24px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexWrap: 'wrap',
              gap: 10,
              fontSize: 13.5,
              color: '#17152B',
            }}
          >
            <ShieldAlert size={16} color="#D97706" />
            <span>
              <strong>Beware of Scammers</strong>&nbsp; We don&apos;t charge money for job offers or interviews
            </span>
            <button
              type="button"
              onClick={() => navigate('/fraud-alert')}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--cp-primary)',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                fontSize: 13,
              }}
            >
              Know More <ArrowRight size={13} />
            </button>
          </div>

          <SiteFooter />
        </div>
      )}

      {!examLockdown && <PopupAdModal />}
    </div>
  );
}
