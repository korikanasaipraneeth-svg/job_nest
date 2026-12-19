import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ShieldAlert, Mail, Bell, TrendingUp, HelpCircle, Briefcase, Building2, CheckCircle2 } from 'lucide-react';

const PAGE_DATA = {
  'about-us': {
    title: 'About JobNest',
    subtitle: 'Connecting verified talent with high-growth companies across India.',
    icon: Building2,
    sections: [
      { heading: 'Our Mission', body: 'JobNest is built to make hiring transparent, skill-first, and accessible—combining AI resume intelligence, proctored readiness assessments, and ML-powered networking.' },
      { heading: 'For Candidates & Employers', body: 'Candidates can build ATS-ready resumes, verify skills through live proctored tests, and connect directly with verified recruiters. Employers gain access to pre-vetted talent pipelines.' },
    ],
  },
  'contact-us': {
    title: 'Contact Us',
    subtitle: 'Reach our support, enterprise hiring, or trust & safety teams.',
    icon: Mail,
    hasForm: true,
    sections: [
      { heading: 'Support Channels', body: 'Email: support@jobnest.in • Enterprise: enterprise@jobnest.in • Bengaluru HQ: Koramangala 4th Block, Bengaluru 560034.' },
    ],
  },
  'fraud-alert': {
    title: 'Fraud Alert & Candidate Safety',
    subtitle: 'JobNest never charges candidates for job interviews, offer letters, or placement.',
    icon: ShieldAlert,
    sections: [
      { heading: 'Zero-Fee Policy', body: 'Genuine employers on JobNest will never ask for security deposits, training fees, or bank OTPs. Always verify recruiter emails against official company domains.' },
      { heading: 'Report Suspicious Activity', body: 'If you receive a suspicious job offer or payment request, report it immediately to safety@jobnest.in with screenshots.' },
    ],
  },
  'job-alerts': {
    title: 'Create Free Job Alert',
    subtitle: 'Get instant notifications when matching roles are posted.',
    icon: Bell,
    hasAlertForm: true,
    sections: [],
  },
  'career-solutions': {
    title: 'Career Solutions',
    subtitle: 'AI Resume Builder, ATS Keyword Analyzer, and Proctored Readiness Tests.',
    icon: Briefcase,
    cta: { label: 'Open Resume & AI Tools', to: '/candidate/resume-tools' },
    sections: [
      { heading: 'AI Resume Intelligence', body: 'Generate ATS-friendly resumes from your profile or GitHub, and benchmark against target job descriptions.' },
      { heading: 'Verified Readiness Badges', body: 'Complete proctored assessments to stand out to top recruiters.' },
    ],
  },
  'career-insights': {
    title: 'Career Insights',
    subtitle: 'Hiring trends, in-demand skills, and placement strategies for 2026–2027.',
    icon: TrendingUp,
    sections: [
      { heading: 'Top Growing Roles', body: 'Full-Stack Engineering (React/Node.js), Applied AI/ML, Cloud & DevOps, and Product Management lead campus and lateral hiring.' },
      { heading: 'Skill-First Hiring', body: 'Over 68% of recruiters prioritize verified projects and coding assessments over keyword-stuffed resumes.' },
    ],
  },
  'salary-guide': {
    title: 'Salary Guide (India)',
    subtitle: 'Benchmark compensation across experience levels and tech stacks.',
    icon: TrendingUp,
    table: [
      { role: 'Software Development Engineer (0–2 yrs)', range: '₹6 LPA – ₹16 LPA' },
      { role: 'Senior Frontend / Full-Stack Engineer (3–6 yrs)', range: '₹18 LPA – ₹32 LPA' },
      { role: 'Data Scientist / ML Engineer (2–5 yrs)', range: '₹14 LPA – ₹28 LPA' },
      { role: 'Product Manager (2–5 yrs)', range: '₹15 LPA – ₹30 LPA' },
    ],
    sections: [],
  },
  'interview-prep': {
    title: 'Interview Prep',
    subtitle: 'Practice DSA, System Design, SQL, and Aptitude with Daily Quizzes.',
    icon: Briefcase,
    cta: { label: 'Start Daily Quiz Challenge', to: '/candidate/daily-quiz' },
    sections: [
      { heading: 'Structured Practice', body: 'Attempt timed daily quizzes across Data Structures, Algorithms, SQL, System Design, and Quantitative Aptitude.' },
    ],
  },
  faqs: {
    title: 'Frequently Asked Questions',
    subtitle: 'Answers to common questions about JobNest accounts, assessments, and hiring.',
    icon: HelpCircle,
    faqs: [
      { q: 'Is JobNest free for candidates?', a: 'Yes. Registration, job applications, AI resume building, and daily quizzes are 100% free for candidates.' },
      { q: 'How do proctored readiness tests work?', a: 'System readiness checks verify your camera, microphone, speaker, and network before launching the proctored assessment.' },
      { q: 'How can employers post jobs?', a: 'Employers can sign in via Employer Login (/company/login) to post jobs, manage pipelines, and schedule interviews.' },
    ],
    sections: [],
  },
  'recruiter-india': {
    title: 'Recruiter India — Enterprise Hiring',
    subtitle: 'Hire pre-vetted engineers, analysts, and graduates faster with JobNest.',
    icon: Building2,
    cta: { label: 'Go to Employer Portal', to: '/company/login' },
    sections: [
      { heading: 'AI-Assisted Candidate Discovery', body: 'Search verified candidate profiles by normalized skills, assessment scores, and location.' },
    ],
  },
};

export default function PortalInfoPage({ pageKey }) {
  const navigate = useNavigate();
  const page = PAGE_DATA[pageKey] || PAGE_DATA['about-us'];
  const Icon = page.icon;
  const [submitted, setSubmitted] = useState(false);

  return (
    <div style={{ minHeight: '100vh', background: '#F7F8FC', padding: '32px 16px', fontFamily: 'Inter, system-ui, sans-serif' }}>
      <div style={{ maxWidth: 880, margin: '0 auto', display: 'grid', gap: 20 }}>
        <button
          type="button"
          onClick={() => navigate('/')}
          style={{ width: 'fit-content', display: 'inline-flex', alignItems: 'center', gap: 6, background: '#fff', border: '1px solid rgba(148,163,184,0.25)', borderRadius: 10, padding: '8px 14px', cursor: 'pointer', fontWeight: 600, fontSize: 13.5, color: '#172033' }}
        >
          <ArrowLeft size={15} /> Back to Home
        </button>

        <div style={{ background: 'rgba(255,255,255,0.9)', border: '1px solid rgba(148,163,184,0.22)', borderRadius: 18, padding: 28, boxShadow: '0 8px 30px rgba(15,23,42,0.045)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
            <div style={{ width: 42, height: 42, borderRadius: 12, background: '#EEF2FF', color: '#4338CA', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Icon size={22} />
            </div>
            <div>
              <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800, color: '#172033' }}>{page.title}</h1>
              <p style={{ margin: '2px 0 0', fontSize: 14, color: '#64748B' }}>{page.subtitle}</p>
            </div>
          </div>

          <div style={{ display: 'grid', gap: 16, marginTop: 20 }}>
            {page.sections?.map((sec, i) => (
              <div key={i} style={{ padding: 16, background: '#F8FAFC', borderRadius: 12, border: '1px solid rgba(148,163,184,0.18)' }}>
                <h3 style={{ margin: '0 0 6px', fontSize: 16, fontWeight: 700, color: '#172033' }}>{sec.heading}</h3>
                <p style={{ margin: 0, fontSize: 14, color: '#475569', lineHeight: 1.6 }}>{sec.body}</p>
              </div>
            ))}

            {page.table && (
              <div style={{ display: 'grid', gap: 8 }}>
                {page.table.map((row, i) => (
                  <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 16px', background: '#F8FAFC', borderRadius: 10, border: '1px solid rgba(148,163,184,0.18)', fontSize: 14 }}>
                    <strong style={{ color: '#172033' }}>{row.role}</strong>
                    <span style={{ color: '#4338CA', fontWeight: 700 }}>{row.range}</span>
                  </div>
                ))}
              </div>
            )}

            {page.faqs && (
              <div style={{ display: 'grid', gap: 10 }}>
                {page.faqs.map((f, i) => (
                  <div key={i} style={{ padding: 14, background: '#F8FAFC', borderRadius: 12, border: '1px solid rgba(148,163,184,0.18)' }}>
                    <div style={{ fontWeight: 700, fontSize: 14.5, color: '#172033', marginBottom: 4 }}>{f.q}</div>
                    <div style={{ fontSize: 13.5, color: '#475569' }}>{f.a}</div>
                  </div>
                ))}
              </div>
            )}

            {(page.hasForm || page.hasAlertForm) && (
              submitted ? (
                <div style={{ padding: 16, borderRadius: 12, background: '#ECFDF5', color: '#065F46', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <CheckCircle2 size={18} /> {page.hasAlertForm ? 'Job alert created! You will be notified of matching roles.' : 'Message received! Our team will respond shortly.'}
                </div>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    setSubmitted(true);
                  }}
                  style={{ display: 'grid', gap: 10, maxWidth: 480 }}
                >
                  <input required placeholder={page.hasAlertForm ? 'Target Role / Skills (e.g. React, Python)' : 'Your Name'} style={{ padding: 10, borderRadius: 10, border: '1px solid #CBD5E1', fontSize: 14 }} />
                  <input required type="email" placeholder="Your Email Address" style={{ padding: 10, borderRadius: 10, border: '1px solid #CBD5E1', fontSize: 14 }} />
                  <button type="submit" style={{ width: 'fit-content', padding: '10px 20px', borderRadius: 10, border: 'none', background: 'linear-gradient(135deg, #4338CA, #6D28D9)', color: '#fff', fontWeight: 700, cursor: 'pointer' }}>
                    {page.hasAlertForm ? 'Create Free Job Alert' : 'Send Message'}
                  </button>
                </form>
              )
            )}

            {page.cta && (
              <button
                type="button"
                onClick={() => navigate(page.cta.to)}
                style={{ width: 'fit-content', padding: '10px 20px', borderRadius: 10, border: 'none', background: 'linear-gradient(135deg, #4338CA, #6D28D9)', color: '#fff', fontWeight: 700, cursor: 'pointer', fontSize: 14 }}
              >
                {page.cta.label}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
