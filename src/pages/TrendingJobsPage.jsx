import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Flame, MapPin, Briefcase, IndianRupee, Search, ArrowRight } from 'lucide-react';
import PublicPageLayout from '../components/PublicPageLayout';

const TRENDING_JOBS = [
  {
    id: 1,
    title: 'Senior Full-Stack Engineer (React & Node.js)',
    company: 'FinStack Technologies',
    location: 'Bengaluru',
    mode: 'Hybrid',
    salary: '₹22 – ₹34 LPA',
    experience: '3–6 yrs',
    skills: ['React', 'TypeScript', 'Node.js', 'PostgreSQL'],
    tag: 'High Demand',
  },
  {
    id: 2,
    title: 'Applied AI / ML Engineer',
    company: 'NeuralGrid Labs',
    location: 'Hyderabad',
    mode: 'Hybrid',
    salary: '₹18 – ₹30 LPA',
    experience: '2–5 yrs',
    skills: ['Python', 'PyTorch', 'LLMs', 'FastAPI'],
    tag: 'Fast Hiring',
  },
  {
    id: 3,
    title: 'Software Development Engineer (SDE-1)',
    company: 'CloudScale India',
    location: 'Pune',
    mode: 'On-site',
    salary: '₹10 – ₹16 LPA',
    experience: '0–2 yrs',
    skills: ['Java', 'Spring Boot', 'SQL', 'AWS'],
    tag: 'Fresher Friendly',
  },
  {
    id: 4,
    title: 'Product Manager – Growth',
    company: 'PayPulse',
    location: 'Mumbai',
    mode: 'Hybrid',
    salary: '₹20 – ₹32 LPA',
    experience: '3–5 yrs',
    skills: ['Product Strategy', 'SQL', 'A/B Testing', 'Analytics'],
    tag: 'Verified Employer',
  },
  {
    id: 5,
    title: 'DevOps & Platform Engineer',
    company: 'InfraCore Systems',
    location: 'Remote (India)',
    mode: 'Remote',
    salary: '₹16 – ₹26 LPA',
    experience: '2–5 yrs',
    skills: ['Kubernetes', 'Terraform', 'AWS', 'CI/CD'],
    tag: 'Remote',
  },
];

export default function TrendingJobsPage() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [modeFilter, setModeFilter] = useState('All');

  const modes = ['All', 'Hybrid', 'Remote', 'On-site'];
  const filtered = TRENDING_JOBS.filter((job) => {
    const matchesMode = modeFilter === 'All' || job.mode === modeFilter;
    const q = query.toLowerCase();
    const matchesQuery =
      !q ||
      job.title.toLowerCase().includes(q) ||
      job.company.toLowerCase().includes(q) ||
      job.location.toLowerCase().includes(q) ||
      job.skills.some((s) => s.toLowerCase().includes(q));
    return matchesMode && matchesQuery;
  });

  return (
    <PublicPageLayout
      badge="Live Market • Trending Jobs"
      title="Trending Jobs"
      subtitle="Explore high-demand roles from verified employers hiring actively across India's top tech hubs."
      icon={Flame}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 22 }}>
        <div style={{ position: 'relative', flex: '1 1 280px', maxWidth: 420 }}>
          <Search size={16} color="#64748B" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }} />
          <input
            type="text"
            placeholder="Search role, skill, or city..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            style={{ width: '100%', boxSizing: 'border-box', padding: '10px 14px 10px 36px', borderRadius: 10, border: '1px solid rgba(148,163,184,0.35)', fontSize: 14, background: '#fff', outline: 'none' }}
          />
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {modes.map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setModeFilter(m)}
              style={{
                padding: '8px 14px',
                borderRadius: 999,
                border: modeFilter === m ? '1px solid #4338CA' : '1px solid rgba(148,163,184,0.3)',
                background: modeFilter === m ? '#4338CA' : '#fff',
                color: modeFilter === m ? '#fff' : '#334155',
                fontWeight: 600,
                fontSize: 13,
                cursor: 'pointer',
              }}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      <div style={{ display: 'grid', gap: 16 }}>
        {filtered.map((job) => (
          <div
            key={job.id}
            style={{ background: '#fff', borderRadius: 16, padding: 22, border: '1px solid rgba(148,163,184,0.22)', boxShadow: '0 6px 20px rgba(15,23,42,0.035)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16 }}
          >
            <div style={{ flex: '1 1 320px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6, flexWrap: 'wrap' }}>
                <span style={{ fontSize: 11.5, fontWeight: 700, color: '#4338CA', background: '#EEF2FF', padding: '3px 10px', borderRadius: 999 }}>
                  {job.tag}
                </span>
                <span style={{ fontSize: 13, fontWeight: 600, color: '#64748B' }}>{job.company}</span>
              </div>
              <h2 style={{ margin: '0 0 8px', fontSize: 18, fontWeight: 800, color: '#0F172A' }}>{job.title}</h2>
              <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', fontSize: 13.5, color: '#475569', marginBottom: 12 }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><MapPin size={14} /> {job.location} ({job.mode})</span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><Briefcase size={14} /> {job.experience}</span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontWeight: 700, color: '#16A34A' }}><IndianRupee size={14} /> {job.salary}</span>
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {job.skills.map((skill) => (
                  <span key={skill} style={{ fontSize: 12, fontWeight: 600, color: '#334155', background: '#F1F5F9', padding: '4px 10px', borderRadius: 8 }}>
                    {skill}
                  </span>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => navigate('/candidate/jobs')}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: '#4338CA', color: '#fff', border: 'none', borderRadius: 10, padding: '11px 18px', fontWeight: 700, fontSize: 13.5, cursor: 'pointer' }}
            >
              Apply Now <ArrowRight size={14} />
            </button>
          </div>
        ))}
      </div>
    </PublicPageLayout>
  );
}
