import { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  ChevronDown,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { useSuperAdminAuth } from '../context/SuperAdminAuthContext';
import '../../candidate/candidate.css';

const PRIMARY_NAV = [
  { to: '/super-admin/dashboard', label: 'Dashboard' },
  { to: '/super-admin/analytics', label: 'Analytics' },
  { to: '/super-admin/users', label: 'Users' },
  { to: '/super-admin/companies', label: 'Companies' },
  { to: '/super-admin/job-moderation', label: 'Moderation' },
];

const MORE_NAV = [
  { to: '/super-admin/admin-management', label: 'Admins & Access' },
  { to: '/super-admin/recruitment-monitoring', label: 'Recruitment Monitoring' },
  { to: '/super-admin/master-data', label: 'Master Data' },
  { to: '/super-admin/content-management', label: 'Website & Content' },
  { to: '/super-admin/advertisements', label: 'Advertisements' },
  { to: '/super-admin/finance', label: 'Subscription & Finance' },
  { to: '/super-admin/ai-management', label: 'AI Management' },
  { to: '/super-admin/integrations', label: 'Integrations & Comms' },
  { to: '/super-admin/support', label: 'Support Management' },
  { to: '/super-admin/security', label: 'Security & Audit' },
  { to: '/super-admin/exam-proctoring', label: 'Exam Proctoring' },
  { to: '/super-admin/system-monitoring', label: 'System Monitoring' },
  { to: '/super-admin/settings', label: 'Platform Settings' },
];

export default function SuperAdminLayout() {
  const { admin, logout } = useSuperAdminAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [moreOpen, setMoreOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const moreRef = useRef(null);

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
    navigate('/super-admin/login', { replace: true });
  };

  const firstName = (admin?.fullName || admin?.email || 'Admin').split(' ')[0];
  const initial = firstName.charAt(0).toUpperCase();
  const isMoreActive = MORE_NAV.some((m) => location.pathname.startsWith(m.to));

  return (
    <div className="cp-root" style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      {/* FIXED 64px SINGLE-ROW TOP NAVBAR (unified across Candidate, Company & Admin) */}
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
            onClick={() => navigate('/super-admin/dashboard')}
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
            aria-label="Go to JobNest Admin Dashboard"
          >
            <span className="cp-brand-mark" style={{ width: 34, height: 34, fontSize: 16 }}>
              J
            </span>
            <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', lineHeight: 1.05 }}>
              <span style={{ fontSize: 17, fontWeight: 800, color: 'var(--cp-text)', letterSpacing: '-0.02em', whiteSpace: 'nowrap' }}>
                JobNest
              </span>
              <span style={{ fontSize: 10, fontWeight: 700, color: 'var(--cp-primary)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                Admin
              </span>
            </span>
          </button>

          {/* CENTER: SINGLE-ROW PILL NAV */}
          <nav aria-label="Super Admin Navigation" className="cp-desktop-nav" style={{ alignItems: 'center', gap: 4, flexShrink: 0 }}>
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
                  fontWeight: isMoreActive ? 700 : 500,
                  color: moreOpen || isMoreActive ? 'var(--cp-primary)' : 'var(--cp-text)',
                  background: moreOpen || isMoreActive ? 'var(--cp-lavender)' : 'transparent',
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
                    width: 440,
                    maxWidth: '90vw',
                    padding: 10,
                    zIndex: 60,
                    boxShadow: 'var(--cp-shadow-lg)',
                    borderRadius: 14,
                    display: 'grid',
                    gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                    gap: 4,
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
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      })}
                    >
                      {m.label}
                    </NavLink>
                  ))}
                </div>
              )}
            </div>
          </nav>

          {/* RIGHT: SECURITY BELL + PROFILE PILL + LOGOUT */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
            <button
              type="button"
              className="cp-btn cp-btn-secondary cp-btn-sm"
              onClick={() => navigate('/super-admin/security')}
              title="Security & Audit Alerts"
              aria-label="Security & Audit Alerts"
              style={{ width: 36, height: 36, padding: 0, borderRadius: '50%' }}
            >
              <Bell size={16} />
            </button>

            <button
              type="button"
              onClick={() => navigate('/super-admin/settings')}
              aria-label="Platform settings"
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
                }}
              >
                {initial}
              </span>
              <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--cp-text)', maxWidth: 110, overflow: 'hidden', textOverflow: 'ellipsis' }}>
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

      <main className="cp-content" style={{ flex: 1, paddingTop: 84, maxWidth: 1280, width: '100%', margin: '0 auto' }}>
        <Outlet />
      </main>

      {/* MATCHING DARK FOOTER */}
      <footer style={{ background: '#1A132F', color: '#E2E8F0', marginTop: 40 }}>
        <div
          style={{
            maxWidth: 1280,
            margin: '0 auto',
            padding: '28px 24px 20px',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: 24,
            borderBottom: '1px solid rgba(255,255,255,0.08)',
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
              <span className="cp-brand-mark" style={{ width: 32, height: 32, fontSize: 15 }}>J</span>
              <span style={{ fontSize: 17, fontWeight: 800, color: '#FFFFFF' }}>JobNest Admin</span>
            </div>
            <p style={{ fontSize: 13, color: '#94A3B8', lineHeight: 1.55, margin: 0 }}>
              Central governance console for users, employers, job moderation, security, and platform analytics.
            </p>
          </div>
          <div>
            <h4 style={{ fontSize: 13, fontWeight: 700, color: '#FFFFFF', marginBottom: 10 }}>Core</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 7, fontSize: 13 }}>
              <NavLink to="/super-admin/dashboard" style={{ color: '#CBD5E1', textDecoration: 'none' }}>Dashboard</NavLink>
              <NavLink to="/super-admin/analytics" style={{ color: '#CBD5E1', textDecoration: 'none' }}>Analytics</NavLink>
              <NavLink to="/super-admin/users" style={{ color: '#CBD5E1', textDecoration: 'none' }}>Users</NavLink>
              <NavLink to="/super-admin/companies" style={{ color: '#CBD5E1', textDecoration: 'none' }}>Companies</NavLink>
            </div>
          </div>
          <div>
            <h4 style={{ fontSize: 13, fontWeight: 700, color: '#FFFFFF', marginBottom: 10 }}>Governance</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 7, fontSize: 13 }}>
              <NavLink to="/super-admin/job-moderation" style={{ color: '#CBD5E1', textDecoration: 'none' }}>Job Moderation</NavLink>
              <NavLink to="/super-admin/admin-management" style={{ color: '#CBD5E1', textDecoration: 'none' }}>Admins &amp; Access</NavLink>
              <NavLink to="/super-admin/exam-proctoring" style={{ color: '#CBD5E1', textDecoration: 'none' }}>Exam Proctoring</NavLink>
              <NavLink to="/super-admin/finance" style={{ color: '#CBD5E1', textDecoration: 'none' }}>Subscription &amp; Finance</NavLink>
            </div>
          </div>
          <div>
            <h4 style={{ fontSize: 13, fontWeight: 700, color: '#FFFFFF', marginBottom: 10 }}>System</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 7, fontSize: 13 }}>
              <NavLink to="/super-admin/security" style={{ color: '#CBD5E1', textDecoration: 'none' }}>Security &amp; Audit</NavLink>
              <NavLink to="/super-admin/system-monitoring" style={{ color: '#CBD5E1', textDecoration: 'none' }}>System Monitoring</NavLink>
              <NavLink to="/super-admin/settings" style={{ color: '#CBD5E1', textDecoration: 'none' }}>Platform Settings</NavLink>
            </div>
          </div>
        </div>
        <div style={{ maxWidth: 1280, margin: '0 auto', padding: '14px 24px', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, fontSize: 12, color: '#9CA3AF' }}>
          <span>{admin?.role || 'Super Admin'} Control Center</span>
          <span>© 2026 JobNest &nbsp;|&nbsp; All rights reserved</span>
        </div>
      </footer>
    </div>
  );
}
