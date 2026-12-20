import { useState } from 'react';
import { IndianRupee, Search } from 'lucide-react';
import PublicPageLayout from '../components/PublicPageLayout';

const SALARY_DATA = [
  { role: 'Software Development Engineer (SDE-1)', level: '0–2 yrs', min: '₹6 LPA', median: '₹11 LPA', top: '₹18 LPA', city: 'Bengaluru / Hyderabad' },
  { role: 'Senior Full-Stack Engineer (React / Node)', level: '3–6 yrs', min: '₹18 LPA', median: '₹26 LPA', top: '₹38 LPA', city: 'Bengaluru / Pune' },
  { role: 'Data Scientist / Applied ML Engineer', level: '2–5 yrs', min: '₹14 LPA', median: '₹22 LPA', top: '₹34 LPA', city: 'Bengaluru / Delhi NCR' },
  { role: 'Cloud & DevOps Engineer', level: '2–5 yrs', min: '₹12 LPA', median: '₹20 LPA', top: '₹30 LPA', city: 'Hyderabad / Pune' },
  { role: 'Product Manager', level: '2–5 yrs', min: '₹15 LPA', median: '₹24 LPA', top: '₹36 LPA', city: 'Bengaluru / Mumbai' },
  { role: 'UI/UX Product Designer', level: '1–4 yrs', min: '₹8 LPA', median: '₹15 LPA', top: '₹24 LPA', city: 'Bengaluru / Remote' },
  { role: 'QA Automation Engineer', level: '1–4 yrs', min: '₹6 LPA', median: '₹11 LPA', top: '₹17 LPA', city: 'Pune / Chennai' },
];

export default function SalaryGuidePage() {
  const [query, setQuery] = useState('');

  const filtered = SALARY_DATA.filter(
    (row) =>
      row.role.toLowerCase().includes(query.toLowerCase()) ||
      row.city.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <PublicPageLayout
      badge="Resources • Compensation Benchmarks"
      title="Salary Guide (India)"
      subtitle="Transparent annual CTC benchmarks across experience levels, tech hubs, and high-demand roles."
      icon={IndianRupee}
    >
      <div style={{ background: '#fff', borderRadius: 18, padding: 24, border: '1px solid rgba(148,163,184,0.22)', boxShadow: '0 8px 26px rgba(15,23,42,0.04)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 20 }}>
          <div style={{ position: 'relative', flex: '1 1 280px', maxWidth: 420 }}>
            <Search size={16} color="#64748B" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }} />
            <input
              type="text"
              placeholder="Search role or city (e.g. Full-Stack, Bengaluru)..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              style={{ width: '100%', boxSizing: 'border-box', padding: '10px 14px 10px 36px', borderRadius: 10, border: '1px solid rgba(148,163,184,0.35)', fontSize: 14, outline: 'none' }}
            />
          </div>
          <span style={{ fontSize: 13, color: '#64748B', fontWeight: 600 }}>
            Showing {filtered.length} of {SALARY_DATA.length} roles
          </span>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: 14 }}>
            <thead>
              <tr style={{ borderBottom: '2px solid #E2E8F0', color: '#475569', fontSize: 12.5, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                <th style={{ padding: '12px 14px' }}>Role</th>
                <th style={{ padding: '12px 14px' }}>Experience</th>
                <th style={{ padding: '12px 14px' }}>Entry / Min</th>
                <th style={{ padding: '12px 14px' }}>Median CTC</th>
                <th style={{ padding: '12px 14px' }}>Top Quartile</th>
                <th style={{ padding: '12px 14px' }}>Top Hubs</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((row) => (
                <tr key={row.role} style={{ borderBottom: '1px solid #F1F5F9' }}>
                  <td style={{ padding: '14px', fontWeight: 700, color: '#0F172A' }}>{row.role}</td>
                  <td style={{ padding: '14px', color: '#475569' }}>{row.level}</td>
                  <td style={{ padding: '14px', color: '#475569' }}>{row.min}</td>
                  <td style={{ padding: '14px', fontWeight: 700, color: '#4338CA' }}>{row.median}</td>
                  <td style={{ padding: '14px', fontWeight: 700, color: '#16A34A' }}>{row.top}</td>
                  <td style={{ padding: '14px', color: '#64748B' }}>{row.city}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </PublicPageLayout>
  );
}
