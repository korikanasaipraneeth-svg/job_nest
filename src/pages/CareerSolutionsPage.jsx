import { useNavigate } from 'react-router-dom';
import { Briefcase, FileText, ShieldCheck, Sparkles, Code2, Award, ArrowRight } from 'lucide-react';
import PublicPageLayout from '../components/PublicPageLayout';

const SOLUTIONS = [
  {
    icon: FileText,
    color: '#4338CA',
    bg: '#EEF2FF',
    title: 'AI Resume Builder & ATS Analyzer',
    description: 'Generate clean, ATS-optimized resumes from your profile or GitHub repositories. Benchmark your resume against target job descriptions in seconds.',
    cta: 'Open Resume Tools',
    to: '/candidate/resume',
  },
  {
    icon: ShieldCheck,
    color: '#16A34A',
    bg: '#DCFCE7',
    title: 'Proctored Skill Assessments',
    description: 'Prove your real-world coding, SQL, and aptitude skills with verified proctored assessments and earn recruiter-trusted readiness badges.',
    cta: 'Explore Assessments',
    to: '/candidate/interviews',
  },
  {
    icon: Code2,
    color: '#6D28D9',
    bg: '#F3E8FF',
    title: 'Role-Based Learning Plans',
    description: 'Follow structured roadmaps tailored to Frontend, Backend, Full-Stack, Data Science, and Product roles with daily practice quizzes.',
    cta: 'View Career Development',
    to: '/candidate/career',
  },
  {
    icon: Award,
    color: '#D97706',
    bg: '#FEF3C7',
    title: 'Daily Quiz & Leaderboard',
    description: 'Sharpen your problem-solving speed with timed daily challenges in DSA, System Design, and Aptitude, and climb the national leaderboard.',
    cta: 'Start Interview Prep',
    to: '/interview-prep',
  },
];

export default function CareerSolutionsPage() {
  const navigate = useNavigate();

  return (
    <PublicPageLayout
      badge="Job Seekers • Career Suite"
      title="Career Solutions"
      subtitle="Everything you need to stand out—AI resume intelligence, verified skill badges, and structured role roadmaps."
      icon={Briefcase}
    >
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 20 }}>
        {SOLUTIONS.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.title}
              style={{ background: '#fff', borderRadius: 18, padding: 26, border: '1px solid rgba(148,163,184,0.22)', boxShadow: '0 8px 24px rgba(15,23,42,0.04)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 18 }}
            >
              <div>
                <div style={{ width: 46, height: 46, borderRadius: 12, background: item.bg, color: item.color, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 16 }}>
                  <Icon size={22} />
                </div>
                <h2 style={{ margin: '0 0 8px', fontSize: 18, fontWeight: 800, color: '#0F172A' }}>{item.title}</h2>
                <p style={{ margin: 0, fontSize: 14, color: '#475569', lineHeight: 1.6 }}>{item.description}</p>
              </div>
              <button
                type="button"
                onClick={() => navigate(item.to)}
                style={{ width: 'fit-content', display: 'inline-flex', alignItems: 'center', gap: 6, background: '#F8FAFC', border: '1px solid rgba(148,163,184,0.3)', borderRadius: 10, padding: '9px 14px', fontWeight: 600, fontSize: 13.5, color: '#1E293B', cursor: 'pointer' }}
              >
                {item.cta} <ArrowRight size={14} />
              </button>
            </div>
          );
        })}
      </div>

      <div style={{ marginTop: 28, background: 'linear-gradient(135deg, #1E1B4B, #312E81)', borderRadius: 18, padding: '28px 32px', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 20 }}>
        <div style={{ maxWidth: 620 }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12.5, fontWeight: 700, color: '#A5B4FC', marginBottom: 6 }}>
            <Sparkles size={14} /> 100% Free for Candidates
          </div>
          <h3 style={{ margin: '0 0 6px', fontSize: 21, fontWeight: 800 }}>Ready to accelerate your job search?</h3>
          <p style={{ margin: 0, fontSize: 14, color: '#CBD5E1', lineHeight: 1.6 }}>
            Create your free JobNest account to unlock AI resume scoring, proctored assessments, and direct recruiter connections.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/candidate/register')}
          style={{ background: '#fff', color: '#1E1B4B', border: 'none', borderRadius: 12, padding: '12px 22px', fontWeight: 700, fontSize: 14.5, cursor: 'pointer' }}
        >
          Get Started Free
        </button>
      </div>
    </PublicPageLayout>
  );
}
