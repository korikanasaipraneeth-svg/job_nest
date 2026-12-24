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
  { to: '/candidate/career', label: 'Career Development' },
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

          <footer style={{ background: '#1A132F', color: '#E2E8F0' }}>
            {/* TABBED BROWSE STRIP */}
            <div style={{ background: '#070511', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
              <div style={{ maxWidth: 1280, margin: '0 auto', padding: '0 24px', display: 'flex', gap: 22, overflowX: 'auto', scrollbarWidth: 'none' }}>
                {Object.keys(FOOTER_TABS).map((tab) => {
                  const active = footerTab === tab;
                  return (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setFooterTab(tab)}
                      style={{
                        background: 'none',
                        border: 'none',
                        borderBottom: active ? '2px solid #FFFFFF' : '2px solid transparent',
                        color: active ? '#FFFFFF' : '#9CA3AF',
                        fontWeight: active ? 700 : 500,
                        fontSize: 13.5,
                        padding: '14px 2px',
                        cursor: 'pointer',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {tab}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* ACTIVE TAB LINKS */}
            <div style={{ maxWidth: 1280, margin: '0 auto', padding: '18px 24px', borderBottom: '1px solid rgba(255,255,255,0.08)', display: 'flex', flexWrap: 'wrap', gap: 20, fontSize: 13 }}>
              {(FOOTER_TABS[footerTab] || []).map((link) => (
                <NavLink key={link.label} to={link.to} style={{ color: '#CBD5E1', textDecoration: 'none' }}>
                  {link.label}
                </NavLink>
              ))}
            </div>

            {/* MAIN COLUMNS */}
            <div
              style={{
                maxWidth: 1280,
                margin: '0 auto',
                padding: '32px 24px 28px',
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                gap: 28,
                borderBottom: '1px solid rgba(255,255,255,0.08)',
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                  <span className="cp-brand-mark" style={{ width: 32, height: 32, fontSize: 15 }}>J</span>
                  <span style={{ fontSize: 17, fontWeight: 800, color: '#FFFFFF' }}>JobNest</span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13 }}>
                  <NavLink to="/about-us" style={{ color: '#CBD5E1', textDecoration: 'none' }}>About Us</NavLink>
                  <NavLink to="/faqs" style={{ color: '#CBD5E1', textDecoration: 'none' }}>FAQs</NavLink>
                  <NavLink to="/candidate/account" style={{ color: '#CBD5E1', textDecoration: 'none' }}>Account &amp; Support</NavLink>
                </div>
              </div>

              <div>
                <h4 style={{ fontSize: 13, fontWeight: 700, color: '#FFFFFF', marginBottom: 12 }}>Selected Country</h4>
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '9px 16px',
                    borderRadius: 10,
                    border: '1px solid rgba(255,255,255,0.18)',
                    fontSize: 13.5,
                    color: '#FFFFFF',
                    marginBottom: 18,
                  }}
                >
                  <Globe size={15} color="#CBD5E1" />
                  <span>India</span>
                </div>

                <h4 style={{ fontSize: 13, fontWeight: 700, color: '#FFFFFF', marginBottom: 10 }}>Stay Connected</h4>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  {[
                    {
                      name: 'Facebook',
                      href: 'https://facebook.com',
                      svg: <path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5z" fill="currentColor" />,
                    },
                    {
                      name: 'X',
                      href: 'https://x.com',
                      svg: <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" fill="currentColor" />,
                    },
                    {
                      name: 'LinkedIn',
                      href: 'https://linkedin.com',
                      svg: <path d="M6.94 5a2 2 0 1 1-4-.002 2 2 0 0 1 4 .002zM7 8.48H3V21h4V8.48zm6.32 0H9.34V21h3.94v-6.57c0-3.66 4.77-4 4.77 0V21H22v-7.93c0-6.17-7.06-5.94-8.72-2.91l.04-1.68z" fill="currentColor" />,
                    },
                    {
                      name: 'Instagram',
                      href: 'https://instagram.com',
                      svg: <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0 3.675a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324zm0 10.162a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm7.846-10.405a1.44 1.44 0 1 1-2.88 0 1.44 1.44 0 0 1 2.88 0z" fill="currentColor" />,
                    },
                    {
                      name: 'YouTube',
                      href: 'https://youtube.com',
                      svg: <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" fill="currentColor" />,
                    },
                  ].map((s) => (
                    <a
                      key={s.name}
                      href={s.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={s.name}
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: '50%',
                        background: 'rgba(255,255,255,0.1)',
                        color: '#FFFFFF',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        textDecoration: 'none',
                      }}
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
                        {s.svg}
                      </svg>
                    </a>
                  ))}
                </div>
              </div>

              <div>
                <h4 style={{ fontSize: 13, fontWeight: 700, color: '#FFFFFF', marginBottom: 12 }}>24/7 Support</h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13, color: '#CBD5E1' }}>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                    <Mail size={15} />
                    <span>support@jobnest.in</span>
                  </div>
                  <NavLink to="/contact-us" style={{ color: '#CBD5E1', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                    <Headphones size={15} />
                    <span>Contact Us</span>
                  </NavLink>
                </div>
              </div>

              <div>
                <h4 style={{ fontSize: 13, fontWeight: 700, color: '#FFFFFF', marginBottom: 12 }}>Quick Access</h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13 }}>
                  <NavLink to="/candidate/jobs" style={{ color: '#CBD5E1', textDecoration: 'none' }}>Find Jobs</NavLink>
                  <NavLink to="/candidate/applications" style={{ color: '#CBD5E1', textDecoration: 'none' }}>My Applications</NavLink>
                  <NavLink to="/candidate/resume" style={{ color: '#CBD5E1', textDecoration: 'none' }}>Resume &amp; ATS Tools</NavLink>
                  <NavLink to="/candidate/interviews" style={{ color: '#CBD5E1', textDecoration: 'none' }}>Interviews &amp; Quizzes</NavLink>
                </div>
              </div>
            </div>

            {/* LEGAL BOTTOM STRIP */}
            <div
              style={{
                maxWidth: 1280,
                margin: '0 auto',
                padding: '16px 24px 20px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 12,
                fontSize: 12.5,
                color: '#9CA3AF',
              }}
            >
              <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
                <NavLink to="/faqs" style={{ color: '#9CA3AF', textDecoration: 'none' }}>Help</NavLink>
                <NavLink to="/fraud-alert" style={{ color: '#9CA3AF', textDecoration: 'none' }}>Security &amp; Fraud</NavLink>
                <NavLink to="/legal/privacy" style={{ color: '#9CA3AF', textDecoration: 'none' }}>Privacy Policy</NavLink>
                <NavLink to="/legal/terms" style={{ color: '#9CA3AF', textDecoration: 'none' }}>Terms of Use</NavLink>
                <NavLink to="/fraud-alert" style={{ color: '#9CA3AF', textDecoration: 'none' }}>Beware of Fraudsters</NavLink>
              </div>
              <div>© 2026 JobNest &nbsp;|&nbsp; All rights reserved</div>
            </div>
          </footer>
        </div>
      )}

      {!examLockdown && <PopupAdModal />}
    </div>
  );
}
