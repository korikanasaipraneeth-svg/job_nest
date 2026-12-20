import { useState } from 'react';
import { HelpCircle, ChevronDown, Search } from 'lucide-react';
import PublicPageLayout from '../components/PublicPageLayout';

const FAQ_ITEMS = [
  {
    category: 'Candidates',
    q: 'Is JobNest completely free for job seekers?',
    a: 'Yes. Creating a profile, building AI-assisted resumes, applying to verified jobs, and taking daily skill quizzes are 100% free for candidates.',
  },
  {
    category: 'Assessments',
    q: 'How do proctored readiness assessments work?',
    a: 'Before starting a proctored test, JobNest runs a quick system readiness check for your camera, microphone, speaker, and network stability to ensure a fair evaluation.',
  },
  {
    category: 'Safety',
    q: 'How do I verify if a recruiter or job offer is genuine?',
    a: 'Genuine employers on JobNest never ask for registration fees, security deposits, or bank OTPs. Always verify recruiter emails against official company domains and report suspicious activity on our Fraud Alert page.',
  },
  {
    category: 'Employers',
    q: 'How can companies post jobs and hire on JobNest?',
    a: 'Employers can sign in or register via Employer Login (/company/login), complete company verification, and immediately publish job requisitions and manage interview pipelines.',
  },
  {
    category: 'Candidates',
    q: 'Can I import my GitHub projects into my JobNest resume?',
    a: 'Yes. Inside Resume Tools, you can connect your GitHub profile or upload an existing PDF resume to extract and structure your experience automatically.',
  },
];

export default function FaqsPage() {
  const [openIndex, setOpenIndex] = useState(0);
  const [search, setSearch] = useState('');

  const filtered = FAQ_ITEMS.filter(
    (item) =>
      item.q.toLowerCase().includes(search.toLowerCase()) ||
      item.a.toLowerCase().includes(search.toLowerCase()) ||
      item.category.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <PublicPageLayout
      badge="Resources • Help Center"
      title="Frequently Asked Questions"
      subtitle="Clear answers about JobNest candidate accounts, proctored assessments, employer hiring, and platform safety."
      icon={HelpCircle}
    >
      <div style={{ maxWidth: 820, margin: '0 auto' }}>
        <div style={{ position: 'relative', marginBottom: 20 }}>
          <Search size={16} color="#64748B" style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)' }} />
          <input
            type="text"
            placeholder="Search questions..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ width: '100%', boxSizing: 'border-box', padding: '12px 16px 12px 40px', borderRadius: 12, border: '1px solid rgba(148,163,184,0.35)', fontSize: 14.5, background: '#fff', outline: 'none' }}
          />
        </div>

        <div style={{ display: 'grid', gap: 12 }}>
          {filtered.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div
                key={item.q}
                style={{ background: '#fff', borderRadius: 14, border: '1px solid rgba(148,163,184,0.22)', overflow: 'hidden' }}
              >
                <button
                  type="button"
                  onClick={() => setOpenIndex(isOpen ? -1 : idx)}
                  style={{ width: '100%', padding: '18px 20px', background: 'none', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, cursor: 'pointer', textAlign: 'left' }}
                >
                  <div>
                    <span style={{ fontSize: 11.5, fontWeight: 700, color: '#4338CA', textTransform: 'uppercase', letterSpacing: '0.04em' }}>{item.category}</span>
                    <div style={{ fontSize: 15.5, fontWeight: 700, color: '#0F172A', marginTop: 2 }}>{item.q}</div>
                  </div>
                  <ChevronDown size={18} color="#64748B" style={{ transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.2s ease', flexShrink: 0 }} />
                </button>
                {isOpen && (
                  <div style={{ padding: '0 20px 18px', fontSize: 14.5, color: '#475569', lineHeight: 1.65 }}>
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </PublicPageLayout>
  );
}
