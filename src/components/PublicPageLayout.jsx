import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Briefcase, ShieldCheck, Building2, UserCheck } from 'lucide-react';

export default function PublicPageLayout({ children, badge, title, subtitle, icon: Icon }) {
  const navigate = useNavigate();

  return (
    <div style={{ minHeight: '100vh', background: '#F7F8FC', fontFamily: 'Inter, system-ui, -apple-system, sans-serif', color: '#172033', display: 'flex', flexDirection: 'column' }}>
      {/* Top Bar */}
      <header style={{ position: 'sticky', top: 0, zIndex: 30, background: 'rgba(255,255,255,0.88)', backdropFilter: 'blur(14px)', borderBottom: '1px solid rgba(148,163,184,0.2)' }}>
        <div style={{ maxWidth: 1120, margin: '0 auto', padding: '14px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button
              type="button"
              onClick={() => navigate('/')}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: '#F8FAFC', border: '1px solid rgba(148,163,184,0.28)', borderRadius: 10, padding: '7px 12px', cursor: 'pointer', fontWeight: 600, fontSize: 13, color: '#172033' }}
            >
              <ArrowLeft size={14} /> Home
            </button>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }} onClick={() => navigate('/')}>
              <div style={{ width: 30, height: 30, borderRadius: 8, background: 'linear-gradient(135deg, #4338CA, #6D28D9)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 800, fontSize: 15 }}>
                J
              </div>
              <span style={{ fontWeight: 800, fontSize: 17, letterSpacing: '-0.02em', color: '#0F172A' }}>JobNest</span>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button
              type="button"
              onClick={() => navigate('/candidate/login')}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: '#fff', border: '1px solid rgba(148,163,184,0.3)', borderRadius: 10, padding: '7px 14px', cursor: 'pointer', fontWeight: 600, fontSize: 13, color: '#334155' }}
            >
              <UserCheck size={14} /> Candidate Login
            </button>
            <button
              type="button"
              onClick={() => navigate('/company/login')}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: '#4338CA', border: 'none', borderRadius: 10, padding: '8px 14px', cursor: 'pointer', fontWeight: 600, fontSize: 13, color: '#fff' }}
            >
              <Building2 size={14} /> Employer Login
            </button>
          </div>
        </div>
      </header>

      {/* Hero Header */}
      <section style={{ background: 'linear-gradient(180deg, #FFFFFF 0%, #F7F8FC 100%)', borderBottom: '1px solid rgba(148,163,184,0.16)', padding: '44px 20px 36px' }}>
        <div style={{ maxWidth: 1120, margin: '0 auto' }}>
          {badge && (
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '5px 12px', borderRadius: 999, background: '#EEF2FF', color: '#4338CA', fontSize: 12, fontWeight: 700, letterSpacing: '0.02em', marginBottom: 14 }}>
              <ShieldCheck size={14} /> {badge}
            </div>
          )}
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 16 }}>
            {Icon && (
              <div style={{ width: 52, height: 52, borderRadius: 14, background: 'linear-gradient(135deg, #EEF2FF, #E0E7FF)', color: '#4338CA', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, border: '1px solid rgba(67,56,202,0.15)' }}>
                <Icon size={26} />
              </div>
            )}
            <div>
              <h1 style={{ margin: 0, fontSize: 'clamp(26px, 3.5vw, 36px)', fontWeight: 800, letterSpacing: '-0.025em', color: '#0F172A', lineHeight: 1.15 }}>
                {title}
              </h1>
              {subtitle && (
                <p style={{ margin: '10px 0 0', fontSize: 16, color: '#475569', lineHeight: 1.6, maxWidth: 740 }}>
                  {subtitle}
                </p>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <main style={{ flex: 1, maxWidth: 1120, width: '100%', margin: '0 auto', padding: '32px 20px 64px', boxSizing: 'border-box' }}>
        {children}
      </main>

      {/* Compact Footer */}
      <footer style={{ background: '#0F172A', color: '#CBD5E1', padding: '28px 20px', marginTop: 'auto' }}>
        <div style={{ maxWidth: 1120, margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16, fontSize: 13 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Briefcase size={16} color="#818CF8" />
            <span style={{ fontWeight: 700, color: '#F8FAFC' }}>JobNest</span>
            <span style={{ color: '#64748B' }}>• Skill-First Hiring & Career Platform</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 18, flexWrap: 'wrap' }}>
            <button type="button" onClick={() => navigate('/about-us')} style={{ background: 'none', border: 'none', color: '#CBD5E1', cursor: 'pointer', fontSize: 13, padding: 0 }}>About Us</button>
            <button type="button" onClick={() => navigate('/contact-us')} style={{ background: 'none', border: 'none', color: '#CBD5E1', cursor: 'pointer', fontSize: 13, padding: 0 }}>Contact Us</button>
            <button type="button" onClick={() => navigate('/fraud-alert')} style={{ background: 'none', border: 'none', color: '#CBD5E1', cursor: 'pointer', fontSize: 13, padding: 0 }}>Fraud Alert</button>
            <button type="button" onClick={() => navigate('/faqs')} style={{ background: 'none', border: 'none', color: '#CBD5E1', cursor: 'pointer', fontSize: 13, padding: 0 }}>FAQs</button>
          </div>
        </div>
      </footer>
    </div>
  );
}
