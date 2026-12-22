import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Briefcase, ShieldCheck, Building2, UserCheck } from 'lucide-react';
import './PublicPageLayout.css';

export default function PublicPageLayout({ children, badge, title, subtitle, icon: Icon }) {
  const navigate = useNavigate();

  return (
    <div className="jn-public-shell">
      <header className="jn-public-header">
        <div className="jn-public-header-inner">
          <div className="jn-public-left">
            <button type="button" className="jn-public-home-btn" onClick={() => navigate('/')}>
              <ArrowLeft size={14} aria-hidden="true" /> Home
            </button>
            <Link to="/" className="jn-public-brand" aria-label="JobNest Home">
              <img src="/logo-mark.svg" alt="" className="jn-public-brand-mark" style={{ width: 28, height: 28, objectFit: 'contain', background: 'transparent' }} aria-hidden="true" />
              <span className="jn-public-brand-name">JobNest</span>
            </Link>
          </div>

          <div className="jn-public-actions">
            <button type="button" className="jn-public-btn-cand" onClick={() => navigate('/candidate/login')}>
              <UserCheck size={14} aria-hidden="true" /> Candidate Login
            </button>
            <button type="button" className="jn-public-btn-emp" onClick={() => navigate('/company/login')}>
              <Building2 size={14} aria-hidden="true" /> Employer Login
            </button>
          </div>
        </div>
      </header>

      <section className="jn-public-hero">
        <div className="jn-public-hero-inner">
          {badge && (
            <div className="jn-public-badge">
              <ShieldCheck size={14} aria-hidden="true" /> {badge}
            </div>
          )}
          <div className="jn-public-hero-row">
            {Icon && (
              <div className="jn-public-icon-box" aria-hidden="true">
                <Icon size={26} />
              </div>
            )}
            <div>
              <h1 className="jn-public-title">{title}</h1>
              {subtitle && <p className="jn-public-subtitle">{subtitle}</p>}
            </div>
          </div>
        </div>
      </section>

      <main className="jn-public-main">{children}</main>

      <footer className="jn-public-footer">
        <div className="jn-public-footer-inner">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Briefcase size={16} color="#C084FC" aria-hidden="true" />
            <span style={{ fontWeight: 700, color: '#FFFFFF' }}>JobNest</span>
            <span style={{ color: '#D1CBE0' }}>• Skill-First Hiring &amp; Career Platform</span>
          </div>
          <nav className="jn-public-footer-links" aria-label="Footer navigation">
            <Link to="/about-us" className="jn-public-footer-link">About Us</Link>
            <Link to="/contact-us" className="jn-public-footer-link">Contact Us</Link>
            <Link to="/fraud-alert" className="jn-public-footer-link">Fraud Alert</Link>
            <Link to="/faqs" className="jn-public-footer-link">FAQs</Link>
            <Link to="/legal/terms" className="jn-public-footer-link">T&amp;C</Link>
            <Link to="/legal/privacy" className="jn-public-footer-link">Privacy</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
