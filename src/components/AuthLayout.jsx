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
  Briefcase,
} from 'lucide-react';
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
    <div className={`jn-auth-page ${dark ? 'is-dark' : ''}`}>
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

      <div className="jn-auth-container">
        {/* Left Hero Showcase */}
        <section className="jn-auth-hero" aria-label="JobNest overview">
          <Link to="/" className="jn-brand-link">
            <span className="jn-brand-badge">J</span>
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
          </div>

          <div className="jn-hero-visual">
            <div className="jn-visual-glow" />
            <div className="jn-float-card">
              <span className="jn-float-icon">
                <Briefcase size={18} />
              </span>
              <div>
                <div className="jn-float-title">Great Career Awaits!</div>
                <div className="jn-float-sub">Verified employers &amp; instant application tracking</div>
              </div>
            </div>

            <div className="jn-visual-stats">
              <div className="jn-stat-box">
                <div className="jn-stat-value">10k+</div>
                <div className="jn-stat-label">Active Roles</div>
              </div>
              <div className="jn-stat-box">
                <div className="jn-stat-value">2.5k+</div>
                <div className="jn-stat-label">Verified Companies</div>
              </div>
              <div className="jn-stat-box">
                <div className="jn-stat-value">98%</div>
                <div className="jn-stat-label">Response Rate</div>
              </div>
            </div>
          </div>

          <div className="jn-feature-pills">
            <div className="jn-feature-pill">
              <span className="jn-feature-pill-icon">
                <Zap size={16} />
              </span>
              <span>Find Jobs Faster</span>
            </div>
            <div className="jn-feature-pill">
              <span className="jn-feature-pill-icon">
                <Users size={16} />
              </span>
              <span>Connect with Top Employers</span>
            </div>
            <div className="jn-feature-pill">
              <span className="jn-feature-pill-icon">
                <TrendingUp size={16} />
              </span>
              <span>Grow Your Career</span>
            </div>
          </div>
        </section>

        {/* Right Auth Card */}
        <main className="jn-auth-card">
          <div className="jn-card-header">
            <Link to="/" className="jn-card-brand">
              <span className="jn-brand-badge">J</span>
              <span className="jn-brand-text">JobNest</span>
            </Link>
            <h1 className="jn-card-title">{title}</h1>
            <p className="jn-card-subtitle">{subtitle}</p>
          </div>

          {/* Mode Switcher (Sign In / Sign Up) */}
          {role !== 'admin' && (
            <div className="jn-mode-switcher" role="tablist" aria-label="Authentication mode">
              <Link
                to={ROLE_CONFIG[role].loginPath}
                className={`jn-mode-tab ${mode === 'login' ? 'active' : ''}`}
              >
                Sign In
              </Link>
              <Link
                to={ROLE_CONFIG[role].registerPath}
                className={`jn-mode-tab ${mode === 'register' ? 'active' : ''}`}
              >
                Sign Up
              </Link>
            </div>
          )}

          {/* Role Switcher */}
          <nav className="jn-role-switcher" aria-label="Account type">
            <Link
              to={mode === 'register' ? ROLE_CONFIG.candidate.registerPath : ROLE_CONFIG.candidate.loginPath}
              className={`jn-role-tab ${role === 'candidate' ? 'active' : ''}`}
            >
              <User size={14} />
              <span>Candidate</span>
            </Link>
            <Link
              to={mode === 'register' ? ROLE_CONFIG.employer.registerPath : ROLE_CONFIG.employer.loginPath}
              className={`jn-role-tab ${role === 'employer' ? 'active' : ''}`}
            >
              <Building2 size={14} />
              <span>Employer</span>
            </Link>
            {mode === 'login' ? (
              <Link
                to={ROLE_CONFIG.admin.loginPath}
                className={`jn-role-tab ${role === 'admin' ? 'active' : ''}`}
              >
                <ShieldCheck size={14} />
                <span>Admin</span>
              </Link>
            ) : (
              <span
                className="jn-role-tab"
                style={{ opacity: 0.45, cursor: 'not-allowed' }}
                title="Admin accounts are provisioned internally"
              >
                <ShieldCheck size={14} />
                <span>Admin</span>
              </span>
            )}
          </nav>

          {children}
        </main>
      </div>
    </div>
  );
}
