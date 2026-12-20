import { useNavigate } from 'react-router-dom';
import { Building2, Users, ShieldCheck, Zap, BarChart3, ArrowRight } from 'lucide-react';
import PublicPageLayout from '../components/PublicPageLayout';

const CAPABILITIES = [
  {
    icon: Users,
    title: 'Pre-Vetted Talent Pipelines',
    desc: 'Access candidates with verified proctored assessment scores, GitHub project signals, and ATS-structured profiles.',
    color: '#4338CA',
    bg: '#EEF2FF',
  },
  {
    icon: Zap,
    title: 'End-to-End Recruitment ATS',
    desc: 'Manage requisitions, job postings, candidate pipelines, interview scheduling, and offer rollouts from one unified dashboard.',
    color: '#6D28D9',
    bg: '#F3E8FF',
  },
  {
    icon: ShieldCheck,
    title: 'Verified Employer Trust',
    desc: 'Domain-verified company badges boost candidate application rates and protect your employer brand.',
    color: '#16A34A',
    bg: '#DCFCE7',
  },
  {
    icon: BarChart3,
    title: 'Hiring Funnel Analytics',
    desc: 'Track time-to-hire, stage conversion rates, and assessment benchmarks across every open role.',
    color: '#0284C7',
    bg: '#E0F2FE',
  },
];

export default function RecruiterIndiaPage() {
  const navigate = useNavigate();

  return (
    <PublicPageLayout
      badge="Employers • Recruiter India"
      title="Hire Verified Talent Across India"
      subtitle="JobNest Recruiter India empowers startups and enterprises to source, assess, and hire skill-verified candidates faster."
      icon={Building2}
    >
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 20 }}>
        {CAPABILITIES.map((cap) => {
          const Icon = cap.icon;
          return (
            <div key={cap.title} style={{ background: '#fff', borderRadius: 18, padding: 24, border: '1px solid rgba(148,163,184,0.22)', boxShadow: '0 6px 22px rgba(15,23,42,0.04)' }}>
              <div style={{ width: 44, height: 44, borderRadius: 12, background: cap.bg, color: cap.color, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 14 }}>
                <Icon size={22} />
              </div>
              <h2 style={{ margin: '0 0 8px', fontSize: 17.5, fontWeight: 800, color: '#0F172A' }}>{cap.title}</h2>
              <p style={{ margin: 0, fontSize: 14, color: '#475569', lineHeight: 1.6 }}>{cap.desc}</p>
            </div>
          );
        })}
      </div>

      <div style={{ marginTop: 28, background: 'linear-gradient(135deg, #0F172A, #1E293B)', borderRadius: 18, padding: '28px 32px', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 18 }}>
        <div style={{ maxWidth: 600 }}>
          <h3 style={{ margin: '0 0 6px', fontSize: 21, fontWeight: 800 }}>Start Hiring on JobNest</h3>
          <p style={{ margin: 0, fontSize: 14, color: '#CBD5E1', lineHeight: 1.6 }}>
            Sign in to your Employer Portal or register your company to post jobs and invite your recruiting team.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => navigate('/company/login')}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: '#4338CA', color: '#fff', border: 'none', borderRadius: 12, padding: '12px 20px', fontWeight: 700, fontSize: 14, cursor: 'pointer' }}
          >
            Employer Login <ArrowRight size={15} />
          </button>
          <button
            type="button"
            onClick={() => navigate('/company/register')}
            style={{ background: 'rgba(255,255,255,0.1)', color: '#fff', border: '1px solid rgba(255,255,255,0.22)', borderRadius: 12, padding: '12px 20px', fontWeight: 700, fontSize: 14, cursor: 'pointer' }}
          >
            Register Company
          </button>
        </div>
      </div>
    </PublicPageLayout>
  );
}
