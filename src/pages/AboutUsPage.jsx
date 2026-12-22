import { Users, ShieldCheck, Target, Briefcase } from 'lucide-react';
import PublicPageLayout from '../components/PublicPageLayout';

export default function AboutUsPage() {
  return (
    <PublicPageLayout
      badge="About JobNest"
      title="Connecting Talent With Verified Opportunity"
      subtitle="JobNest is a skill-first career and hiring platform built to help candidates stand out and employers hire faster with confidence."
      icon={Users}
    >
      <div className="jn-public-card" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        <p style={{ fontSize: 15, lineHeight: 1.75, color: 'var(--jn-muted)' }}>
          JobNest replaces cluttered job boards and cold outreach with direct connections to verified hiring teams, AI-powered resume optimization, and proctored skill assessments that let your actual capabilities shine.
        </p>
        <div className="jn-grid-2-auto">
          <div style={{ padding: 20, borderRadius: 14, background: 'var(--jn-lavender)', border: '1px solid var(--jn-border)' }}>
            <ShieldCheck size={22} color="#6900C7" aria-hidden="true" />
            <h2 style={{ fontSize: 16, fontWeight: 700, marginTop: 10, color: 'var(--jn-navy)' }}>Verified Employers</h2>
            <p style={{ fontSize: 13.5, color: 'var(--jn-muted)', marginTop: 6, lineHeight: 1.6 }}>
              Every company goes through verification checks before publishing roles or messaging candidates.
            </p>
          </div>
          <div style={{ padding: 20, borderRadius: 14, background: 'var(--jn-mint)', border: '1px solid var(--jn-border)' }}>
            <Target size={22} color="#007C69" aria-hidden="true" />
            <h2 style={{ fontSize: 16, fontWeight: 700, marginTop: 10, color: 'var(--jn-navy)' }}>Skill-First Matching</h2>
            <p style={{ fontSize: 13.5, color: 'var(--jn-muted)', marginTop: 6, lineHeight: 1.6 }}>
              Role roadmaps, daily quizzes, and ATS insights help candidates prove readiness beyond a static resume.
            </p>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13.5, color: 'var(--jn-navy)', fontWeight: 600 }}>
          <Briefcase size={16} color="#6900C7" aria-hidden="true" /> Built for Indian students, professionals, and modern hiring teams.
        </div>
      </div>
    </PublicPageLayout>
  );
}
