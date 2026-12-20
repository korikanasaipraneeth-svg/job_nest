import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Building2, Users, ShieldCheck, Sparkles } from 'lucide-react';

export default function AboutUsPage() {
  const navigate = useNavigate();

  return (
    <div style={{ minHeight: '100vh', background: '#F7F8FC', padding: '32px 16px', fontFamily: 'Inter, system-ui, sans-serif' }}>
      <div style={{ maxWidth: 920, margin: '0 auto', display: 'grid', gap: 20 }}>
        <button
          type="button"
          onClick={() => navigate('/')}
          style={{ width: 'fit-content', display: 'inline-flex', alignItems: 'center', gap: 6, background: '#fff', border: '1px solid rgba(148,163,184,0.25)', borderRadius: 10, padding: '8px 14px', cursor: 'pointer', fontWeight: 600, fontSize: 13.5, color: '#172033' }}
        >
          <ArrowLeft size={15} /> Back to Home
        </button>

        <div style={{ background: 'rgba(255,255,255,0.9)', border: '1px solid rgba(148,163,184,0.22)', borderRadius: 18, padding: 32, boxShadow: '0 8px 30px rgba(15,23,42,0.045)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
            <div style={{ width: 44, height: 44, borderRadius: 12, background: '#EEF2FF', color: '#4338CA', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Building2 size={22} />
            </div>
            <div>
              <h1 style={{ margin: 0, fontSize: 26, fontWeight: 800, color: '#172033' }}>About JobNest</h1>
              <p style={{ margin: '2px 0 0', fontSize: 14, color: '#64748B' }}>India&apos;s skill-first career, assessment, and recruitment platform.</p>
            </div>
          </div>

          <p style={{ fontSize: 15, color: '#475569', lineHeight: 1.7, marginTop: 16 }}>
            JobNest connects ambitious students, graduates, and experienced professionals with verified hiring teams across India. We combine AI-powered resume intelligence, proctored skill assessments, and ML-driven professional networking so talent is evaluated on real capability.
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 16, marginTop: 24 }}>
            <div style={{ padding: 18, background: '#F8FAFC', borderRadius: 14, border: '1px solid rgba(148,163,184,0.18)' }}>
              <Sparkles size={20} color="#4338CA" style={{ marginBottom: 8 }} />
              <h3 style={{ margin: '0 0 6px', fontSize: 16, fontWeight: 700, color: '#172033' }}>AI Resume Intelligence</h3>
              <p style={{ margin: 0, fontSize: 13.5, color: '#475569', lineHeight: 1.55 }}>Build ATS-ready resumes from your profile or GitHub, extract data via OCR, and benchmark against job descriptions.</p>
            </div>
            <div style={{ padding: 18, background: '#F8FAFC', borderRadius: 14, border: '1px solid rgba(148,163,184,0.18)' }}>
              <ShieldCheck size={20} color="#16A34A" style={{ marginBottom: 8 }} />
              <h3 style={{ margin: '0 0 6px', fontSize: 16, fontWeight: 700, color: '#172033' }}>Verified Assessments</h3>
              <p style={{ margin: 0, fontSize: 13.5, color: '#475569', lineHeight: 1.55 }}>Real-time system readiness checks and AI-proctored evaluations ensure fair, trusted hiring signals.</p>
            </div>
            <div style={{ padding: 18, background: '#F8FAFC', borderRadius: 14, border: '1px solid rgba(148,163,184,0.18)' }}>
              <Users size={20} color="#6D28D9" style={{ marginBottom: 8 }} />
              <h3 style={{ margin: '0 0 6px', fontSize: 16, fontWeight: 700, color: '#172033' }}>Professional Networking</h3>
              <p style={{ margin: 0, fontSize: 13.5, color: '#475569', lineHeight: 1.55 }}>Connect with peers, follow verified companies, and discover recruiters hiring in your domain.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
