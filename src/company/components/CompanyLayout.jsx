import { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  CheckCheck,
  ChevronDown,
  Coins,
  LogOut,
  Menu,
  ShieldAlert,
  X,
} from 'lucide-react';
import { useCompanyAuth } from '../context/CompanyAuthContext';
import '../../candidate/candidate.css';
import '../company.css';

const PRIMARY_NAV = [
  { to: '/company/dashboard', label: 'Dashboard' },
  { to: '/company/jobs', label: 'Jobs' },
  { to: '/company/candidates', label: 'Talent Search' },
  { to: '/company/applications', label: 'Applications' },
  { to: '/company/interviews', label: 'Interviews' },
];

const MORE_NAV = [
  { to: '/company/recruitment-pipeline', label: 'Recruitment Pipeline' },
  { to: '/company/offers', label: 'Offers & Hiring' },
  { to: '/company/requisitions', label: 'Job Requisitions' },
  { to: '/company/job-analytics', label: 'Job Analytics' },
  { to: '/company/profile', label: 'Company Profile' },
  { to: '/company/team', label: 'Team & Access' },
  { to: '/company/communication', label: 'Communication & Reports' },
  { to: '/company/settings', label: 'Billing & Settings' },
];

export default function CompanyLayout() {
  const { user, company, logout, apiFetch } = useCompanyAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [moreOpen, setMoreOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [liveCredits, setLiveCredits] = useState(null);

  const moreRef = useRef(null);
  const notifRef = useRef(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      apiFetch('/api/company/notifications').catch(() => null),
      apiFetch('/api/company/credits').catch(() => null),
    ]).then(([notifData, creditData]) => {
      if (!active) return;
      if (Array.isArray(notifData?.notifications)) {
        setNotifications(notifData.notifications);
      }
      if (typeof creditData?.credits === 'number') {
        setLiveCredits(creditData.credits);
      }
    });
    return () => {
      active = false;
    };
  }, [apiFetch, location.pathname]);

  useEffect(() => {
    const handleOutside = (e) => {
      if (moreRef.current && !moreRef.current.contains(e.target)) setMoreOpen(false);
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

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

  const firstName = (user?.name || user?.fullName || user?.email || 'Employer').split(' ')[0];
  const initial = firstName.charAt(0).toUpperCase();
  const credits = liveCredits !== null ? liveCredits : Number(company?.subscription?.credits ?? 0);
  const isMoreActive = MORE_NAV.some((m) => location.pathname.startsWith(m.to));

  return (
    <div className="cp-root" style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      {/* FIXED 64px SINGLE-ROW TOP NAVBAR (foundit Recruiter + JobNest topology) */}
      <header
        style={{
          background: '#FFFFFF',
          borderBottom: '1px solid var(--cp-border)',
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          zIndex: 50,
          boxShadow: '0 2px 10px rgba(15, 23, 42, 0.04)',
        }}
      >
        <div
          style={{
            maxWidth: 1280,
            margin: '0 auto',
            padding: '0 24px',
            height: 64,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 18,
          }}
        >
          {/* LEFT: BRAND */}
          <button
            type="button"
            onClick={() => navigate('/company/dashboard')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 10,
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              padding: 0,
              flexShrink: 0,
            }}
            aria-label="Go to JobNest Employer Dashboard"
          >
            <span className="cp-brand-mark" style={{ width: 34, height: 34, fontSize: 16 }}>
              J
            </span>
            <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', lineHeight: 1.05 }}>
              <span style={{ fontSize: 17, fontWeight: 800, color: 'var(--cp-text)', letterSpacing: '-0.02em', whiteSpace: 'nowrap' }}>
                JobNest
              </span>
              <span style={{ fontSize: 10, fontWeight: 700, color: 'var(--cp-primary)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                Recruiter
              </span>
            </span>
          </button>

          {/* CENTER: CLEAN SINGLE-ROW LINKS */}
          <nav aria-label="Company Portal Navigation" className="cp-desktop-nav" style={{ alignItems: 'center', gap: 4, flexShrink: 0 }}>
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
                  background: isActive ? 'var(--cp-primary-light)' : 'transparent',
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
                  fontWeight: isMoreActive ? 700 : 500,
                  color: moreOpen || isMoreActive ? 'var(--cp-primary)' : 'var(--cp-text)',
                  background: moreOpen || isMoreActive ? 'var(--cp-primary-light)' : 'transparent',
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
                    width: 230,
                    padding: 6,
                    zIndex: 60,
                    boxShadow: 'var(--cp-shadow-md)',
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
                        background: isActive ? 'var(--cp-primary-light)' : 'transparent',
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

          {/* RIGHT: VERIFY BADGE + CREDITS + BELL + PROFILE + LOGOUT */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
            {company?.verificationStatus !== 'Approved' && (
              <button
                type="button"
                className="cp-btn cp-btn-secondary cp-btn-sm"
                style={{ color: '#B45309', borderColor: '#FDE68A', background: '#FFFBEB', whiteSpace: 'nowrap' }}
                onClick={() => navigate('/company/verification')}
              >
                <ShieldAlert size={14} /> Verify
              </button>
            )}

            <button
              type="button"
              onClick={() => navigate('/company/candidates')}
              title="Sourcing credits balance"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                height: 34,
                padding: '0 12px',
                borderRadius: 999,
                border: '1px solid rgba(106,0,199,0.2)',
                background: 'var(--cp-primary-light)',
                color: 'var(--cp-primary)',
                fontSize: 12.5,
                fontWeight: 700,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              <Coins size={14} />
              <span>{credits}</span>
            </button>

            <div ref={notifRef} style={{ position: 'relative' }}>
              <button
                type="button"
                className="cp-btn cp-btn-secondary cp-btn-sm"
                style={{ width: 36, height: 36, padding: 0, borderRadius: '50%', position: 'relative' }}
                onClick={() => {
                  setNotifOpen((o) => !o);
                  setMoreOpen(false);
                }}
                aria-label="Notifications"
              >
                <Bell size={16} />
                {unreadCount > 0 && (
                  <span
                    style={{
                      position: 'absolute',
                      top: -3,
                      right: -3,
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
                    top: 'calc(100% + 10px)',
                    width: 330,
                    maxHeight: 380,
                    overflowY: 'auto',
                    padding: 0,
                    zIndex: 60,
                    boxShadow: 'var(--cp-shadow-md)',
                    borderRadius: 14,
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
                    notifications.slice(0, 15).map((n) => (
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
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => navigate('/company/profile')}
              aria-label="Company profile"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                height: 36,
                padding: '3px 12px 3px 4px',
                borderRadius: 999,
                background: 'var(--cp-bg)',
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
                }}
              >
                {initial}
              </span>
              <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--cp-text)', maxWidth: 100, overflow: 'hidden', textOverflow: 'ellipsis' }}>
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
                  background: isActive ? 'var(--cp-primary-light)' : 'var(--cp-bg)',
                  textDecoration: 'none',
                })}
              >
                {item.label}
              </NavLink>
            ))}
          </div>
        )}
      </header>

      <main className="cp-content" style={{ flex: 1, paddingTop: 84, maxWidth: 1280, width: '100%', margin: '0 auto' }}>
        <Outlet />
      </main>

      {/* MATCHING EMPLOYER FOOTER */}
      <footer style={{ background: '#1A132F', color: '#E2E8F0', marginTop: 40 }}>
        <div
          style={{
            maxWidth: 1280,
            margin: '0 auto',
            padding: '32px 24px 24px',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: 24,
            borderBottom: '1px solid rgba(255,255,255,0.08)',
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
              <span className="cp-brand-mark" style={{ width: 32, height: 32, fontSize: 15 }}>J</span>
              <span style={{ fontSize: 17, fontWeight: 800, color: '#FFFFFF' }}>JobNest Recruiter</span>
            </div>
            <p style={{ fontSize: 13, color: '#94A3B8', lineHeight: 1.55, margin: 0 }}>
              Source verified talent with AI JD matching, manage hiring pipelines, and close roles faster.
            </p>
          </div>
          <div>
            <h4 style={{ fontSize: 13, fontWeight: 700, color: '#FFFFFF', marginBottom: 10 }}>Hiring Suite</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 7, fontSize: 13 }}>
              <NavLink to="/company/jobs" style={{ color: '#CBD5E1', textDecoration: 'none' }}>Job Management</NavLink>
              <NavLink to="/company/candidates" style={{ color: '#CBD5E1', textDecoration: 'none' }}>Talent Search</NavLink>
              <NavLink to="/company/applications" style={{ color: '#CBD5E1', textDecoration: 'none' }}>Applications</NavLink>
              <NavLink to="/company/recruitment-pipeline" style={{ color: '#CBD5E1', textDecoration: 'none' }}>Recruitment Pipeline</NavLink>
            </div>
          </div>
          <div>
            <h4 style={{ fontSize: 13, fontWeight: 700, color: '#FFFFFF', marginBottom: 10 }}>Organization</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 7, fontSize: 13 }}>
              <NavLink to="/company/profile" style={{ color: '#CBD5E1', textDecoration: 'none' }}>Company Profile</NavLink>
              <NavLink to="/company/team" style={{ color: '#CBD5E1', textDecoration: 'none' }}>Team &amp; Access</NavLink>
              <NavLink to="/company/job-analytics" style={{ color: '#CBD5E1', textDecoration: 'none' }}>Job Analytics</NavLink>
              <NavLink to="/company/settings" style={{ color: '#CBD5E1', textDecoration: 'none' }}>Billing &amp; Settings</NavLink>
            </div>
          </div>
          <div>
            <h4 style={{ fontSize: 13, fontWeight: 700, color: '#FFFFFF', marginBottom: 10 }}>Support</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 7, fontSize: 13 }}>
              <NavLink to="/contact-us" style={{ color: '#CBD5E1', textDecoration: 'none' }}>Contact Support</NavLink>
              <NavLink to="/fraud-alert" style={{ color: '#FDE68A', textDecoration: 'none' }}>Security &amp; Fraud</NavLink>
              <NavLink to="/faqs" style={{ color: '#CBD5E1', textDecoration: 'none' }}>Employer FAQs</NavLink>
            </div>
          </div>
        </div>
        <div style={{ maxWidth: 1280, margin: '0 auto', padding: '14px 24px', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, fontSize: 12, color: '#9CA3AF' }}>
          <div style={{ display: 'flex', gap: 14 }}>
            <NavLink to="/legal/privacy" style={{ color: '#9CA3AF', textDecoration: 'none' }}>Privacy Policy</NavLink>
            <NavLink to="/legal/terms" style={{ color: '#9CA3AF', textDecoration: 'none' }}>Terms of Use</NavLink>
          </div>
          <div>© 2026 JobNest Employer &nbsp;|&nbsp; All rights reserved</div>
        </div>
      </footer>
    </div>
  );
}
