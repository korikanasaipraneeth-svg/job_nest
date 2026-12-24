import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Sun,
  Moon,
  User,
  Building2,
  ShieldCheck,
  Zap,
  Users,
  TrendingUp,
} from 'lucide-react';
import authIllustration from '../assets/jobnest-auth-illustration.png';
import './AuthLayout.css';

const ROLE_CONFIG = {
  candidate: {
    label: 'Candidate',
    loginPath: '/candidate/login',
    registerPath: '/candidate/register',
  },
  employer: {
    label: 'Employer',
    loginPath: '/company/login',
    registerPath: '/company/register',
  },
  admin: {
    label: 'Admin',
    loginPath: '/super-admin/login',
    registerPath: null,
  },
};

export default function AuthLayout({
  role = 'candidate',
  mode = 'login',
  title,
  subtitle,
  children,
}) {
  const [dark, setDark] = useState(() => {
    try {
      return localStorage.getItem('jobnest_auth_theme') === 'dark';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('jobnest_auth_theme', dark ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
  }, [dark]);

  return (
    <div className={`jn-auth-page ${dark ? 'is-dark' : ''} ${mode === 'register' ? 'is-register' : 'is-login'}`}>
      <div className="jn-auth-ambient" aria-hidden="true">
        <div className="jn-auth-blob jn-auth-blob-1" />
        <div className="jn-auth-blob jn-auth-blob-2" />
      </div>

      {/* Light / Dark Theme Toggle */}
      <div className="jn-theme-toggle" role="group" aria-label="Theme toggle">
        <button
          type="button"
          className={`jn-theme-btn ${!dark ? 'active' : ''}`}
          onClick={() => setDark(false)}
          aria-label="Light mode"
          title="Light mode"
        >
          <Sun size={15} />
        </button>
        <button
          type="button"
          className={`jn-theme-btn ${dark ? 'active' : ''}`}
          onClick={() => setDark(true)}
          aria-label="Dark mode"
          title="Dark mode"
        >
          <Moon size={15} />
        </button>
      </div>

      {mode === 'register' ? (
        <div className="jn-register-shell">
          <header className="jn-register-topbar">
            <Link to="/" className="jn-brand-link">
              <img src="/logo-mark.svg" alt="" className="jn-brand-badge" style={{ width: 30, height: 30, objectFit: 'contain', background: 'transparent' }} />
              <span className="jn-brand-text">JobNest</span>
            </Link>
            <div className="jn-register-topbar-actions">
              <Link to={ROLE_CONFIG[role].loginPath} className="jn-register-login-pill">
                <User size={14} />
                <span>Login</span>
              </Link>
            </div>
          </header>

          <main className="jn-auth-card jn-register-card">
            <div className="jn-card-header" style={{ marginBottom: 12 }}>
              <h1 className="jn-card-title">{title}</h1>
              <p className="jn-card-subtitle">{subtitle}</p>
            </div>

            <nav className="jn-role-switcher" aria-label="Account type" style={{ marginBottom: 12, gridTemplateColumns: '1fr 1fr' }}>
              <Link
                to={ROLE_CONFIG.candidate.registerPath}
                className={`jn-role-tab ${role === 'candidate' ? 'active' : ''}`}
              >
                <User size={14} />
                <span>Candidate</span>
              </Link>
              <Link
                to={ROLE_CONFIG.employer.registerPath}
                className={`jn-role-tab ${role === 'employer' ? 'active' : ''}`}
              >
                <Building2 size={14} />
                <span>Employer</span>
              </Link>
            </nav>

            {children}
          </main>
        </div>
      ) : (
        <div className="jn-auth-container">
          {/* Left Hero Showcase */}
          <section className="jn-auth-hero" aria-label="JobNest overview">
            <Link to="/" className="jn-brand-link">
              <img src="/logo-mark.svg" alt="" className="jn-brand-badge" style={{ width: 32, height: 32, objectFit: 'contain', background: 'transparent' }} />
              <span className="jn-brand-text">JobNest</span>
            </Link>

            <div className="jn-hero-copy">
              <h2 className="jn-hero-title">
                Your Future <br />
                Starts <span className="jn-hero-highlight">Here.</span>
              </h2>
              <p className="jn-hero-subtitle">
                Discover verified opportunities, grow your skills, and build the career you deserve with JobNest.
              </p>
              <div style={{ marginTop: 14 }}>
                <img
                  src={authIllustration}
                  alt="JobNest profile, job picks, hiring companies, and application status overview"
                  style={{
                    width: 'auto',
                    maxWidth: '100%',
                    maxHeight: '46vh',
                    height: 'auto',
                    display: 'block',
                    borderRadius: 14,
                  }}
                />
              </div>
            </div>
          </section>

          {/* Right Auth Card (no logo inside form) */}
          <main className="jn-auth-card">
            <div className="jn-card-header" style={{ marginBottom: 12 }}>
              <h1 className="jn-card-title">{title}</h1>
              <p className="jn-card-subtitle">{subtitle}</p>
            </div>

            {/* Mode Switcher (Sign In / Sign Up) */}
            {role !== 'admin' && (
              <nav className="jn-mode-switcher" aria-label="Authentication mode" style={{ marginBottom: 10 }}>
                <Link
                  to={ROLE_CONFIG[role].loginPath}
                  aria-current={mode === 'login' ? 'page' : undefined}
                  className={`jn-mode-tab ${mode === 'login' ? 'active' : ''}`}
                >
                  Sign In
                </Link>
                <Link
                  to={ROLE_CONFIG[role].registerPath}
                  aria-current={mode === 'register' ? 'page' : undefined}
                  className={`jn-mode-tab ${mode === 'register' ? 'active' : ''}`}
                >
                  Sign Up
                </Link>
              </nav>
            )}

            {/* Role Switcher */}
            <nav className="jn-role-switcher" aria-label="Account type" style={{ marginBottom: 10 }}>
              <Link
                to={ROLE_CONFIG.candidate.loginPath}
                className={`jn-role-tab ${role === 'candidate' ? 'active' : ''}`}
              >
                <User size={14} />
                <span>Candidate</span>
              </Link>
              <Link
                to={ROLE_CONFIG.employer.loginPath}
                className={`jn-role-tab ${role === 'employer' ? 'active' : ''}`}
              >
                <Building2 size={14} />
                <span>Employer</span>
              </Link>
              <Link
                to={ROLE_CONFIG.admin.loginPath}
                className={`jn-role-tab ${role === 'admin' ? 'active' : ''}`}
              >
                <ShieldCheck size={14} />
                <span>Admin</span>
              </Link>
            </nav>

            {children}
          </main>
        </div>
      )}
    </div>
  );
}
