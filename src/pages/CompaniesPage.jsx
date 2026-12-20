import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, MapPin, Users, Search, ArrowRight, ShieldCheck } from 'lucide-react';
import PublicPageLayout from '../components/PublicPageLayout';

const COMPANIES = [
  {
    name: 'FinStack Technologies',
    industry: 'FinTech',
    location: 'Bengaluru',
    size: '500–1,000 employees',
    openRoles: 18,
    summary: 'Building next-generation payment infrastructure and real-time ledger APIs for India.',
  },
  {
    name: 'NeuralGrid Labs',
    industry: 'AI & ML',
    location: 'Hyderabad',
    size: '200–500 employees',
    openRoles: 12,
    summary: 'Applied enterprise AI, document intelligence, and multilingual LLM workflows.',
  },
  {
    name: 'CloudScale India',
    industry: 'Cloud & SaaS',
    location: 'Pune',
    size: '1,000+ employees',
    openRoles: 24,
    summary: 'Developer-first cloud observability, Kubernetes automation, and edge networking.',
  },
  {
    name: 'PayPulse',
    industry: 'FinTech',
    location: 'Mumbai',
    size: '500–1,000 employees',
    openRoles: 14,
    summary: 'Unified merchant checkout, UPI orchestration, and automated treasury tools.',
  },
  {
    name: 'InfraCore Systems',
    industry: 'Cloud & SaaS',
    location: 'Remote (India)',
    size: '100–250 employees',
    openRoles: 9,
    summary: 'Distributed storage engines and zero-trust infrastructure for modern engineering teams.',
  },
  {
    name: 'HealthBridge Digital',
    industry: 'HealthTech',
    location: 'Delhi NCR',
    size: '250–500 employees',
    openRoles: 11,
    summary: 'Connected diagnostics, tele-health workflows, and clinical data platforms.',
  },
];

export default function CompaniesPage() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [industry, setIndustry] = useState('All');

  const industries = ['All', 'FinTech', 'AI & ML', 'Cloud & SaaS', 'HealthTech'];
  const filtered = COMPANIES.filter((c) => {
    const matchesIndustry = industry === 'All' || c.industry === industry;
    const q = query.toLowerCase();
    const matchesQuery =
      !q ||
      c.name.toLowerCase().includes(q) ||
      c.location.toLowerCase().includes(q) ||
      c.industry.toLowerCase().includes(q);
    return matchesIndustry && matchesQuery;
  });

  return (
    <PublicPageLayout
      badge="Verified Employers • Top Companies"
      title="Top Hiring Companies"
      subtitle="Explore domain-verified companies actively hiring engineers, data scientists, and product leaders across India."
      icon={Building2}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 22 }}>
        <div style={{ position: 'relative', flex: '1 1 280px', maxWidth: 420 }}>
          <Search size={16} color="#64748B" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }} />
          <input
            type="text"
            placeholder="Search company, city, or industry..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            style={{ width: '100%', boxSizing: 'border-box', padding: '10px 14px 10px 36px', borderRadius: 10, border: '1px solid rgba(148,163,184,0.35)', fontSize: 14, background: '#fff', outline: 'none' }}
          />
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {industries.map((ind) => (
            <button
              key={ind}
              type="button"
              onClick={() => setIndustry(ind)}
              style={{
                padding: '8px 14px',
                borderRadius: 999,
                border: industry === ind ? '1px solid #4338CA' : '1px solid rgba(148,163,184,0.3)',
                background: industry === ind ? '#4338CA' : '#fff',
                color: industry === ind ? '#fff' : '#334155',
                fontWeight: 600,
                fontSize: 13,
                cursor: 'pointer',
              }}
            >
              {ind}
            </button>
          ))}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 20 }}>
        {filtered.map((company) => (
          <div
            key={company.name}
            style={{ background: '#fff', borderRadius: 18, padding: 24, border: '1px solid rgba(148,163,184,0.22)', boxShadow: '0 6px 22px rgba(15,23,42,0.04)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 16 }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12, fontWeight: 700, color: '#16A34A', background: '#DCFCE7', padding: '4px 10px', borderRadius: 999 }}>
                  <ShieldCheck size={13} /> Verified
                </span>
                <span style={{ fontSize: 12.5, fontWeight: 700, color: '#4338CA' }}>{company.openRoles} Open Roles</span>
              </div>
              <h2 style={{ margin: '0 0 6px', fontSize: 18.5, fontWeight: 800, color: '#0F172A' }}>{company.name}</h2>
              <p style={{ margin: '0 0 12px', fontSize: 13.5, color: '#475569', lineHeight: 1.55 }}>{company.summary}</p>
              <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', fontSize: 12.5, color: '#64748B', fontWeight: 600 }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><MapPin size={13} /> {company.location}</span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><Users size={13} /> {company.size}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => navigate('/trending-jobs')}
              style={{ width: 'fit-content', display: 'inline-flex', alignItems: 'center', gap: 6, background: '#F8FAFC', border: '1px solid rgba(148,163,184,0.3)', borderRadius: 10, padding: '9px 14px', fontWeight: 600, fontSize: 13.5, color: '#1E293B', cursor: 'pointer' }}
            >
              View Open Roles <ArrowRight size={14} />
            </button>
          </div>
        ))}
      </div>
    </PublicPageLayout>
  );
}
