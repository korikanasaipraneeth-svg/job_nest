import { useEffect, useState } from 'react';
import { ExternalLink, BookOpen } from 'lucide-react';
import { useCandidateAuth } from '../context/CandidateAuthContext';

export default function CareerDevelopment() {
  const { apiFetch } = useCandidateAuth();
  const [data, setData] = useState({ courses: [], salaryInsights: [] });

  useEffect(() => {
    apiFetch('/api/candidate/career').then(setData);
  }, [apiFetch]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="cp-card">
        <h1 style={{ fontSize: 20, fontWeight: 700, marginBottom: 16 }}>Recommended Courses &amp; Resources</h1>
        <div className="cp-grid-3">
          {data.courses.map((c) => (
            <div key={c.id} style={{ padding: 16, border: '1px solid var(--cp-border)', borderRadius: 10, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 10 }}>
              <div>
                <span className={`cp-badge ${c.type === 'integrated' ? 'cp-badge-primary' : 'cp-badge-neutral'}`} style={{ marginBottom: 8 }}>
                  {c.type === 'integrated' ? 'Integrated Course' : 'External Resource'}
                </span>
                <h3 style={{ fontSize: 15, fontWeight: 700 }}>{c.title}</h3>
                <p style={{ fontSize: 13, color: 'var(--cp-text-muted)', marginTop: 4 }}>{c.provider} • {c.duration}</p>
              </div>
              {c.type === 'external' ? (
                <a href={c.url} target="_blank" rel="noreferrer" className="cp-btn cp-btn-secondary cp-btn-sm">
                  Open External <ExternalLink size={14} />
                </a>
              ) : (
                <button type="button" className="cp-btn cp-btn-primary cp-btn-sm">
                  <BookOpen size={14} /> Start Learning
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="cp-card">
        <h2 style={{ fontSize: 17, fontWeight: 700, marginBottom: 12 }}>Salary Insights</h2>
        <div className="cp-grid-3">
          {data.salaryInsights.map((s) => (
            <div key={s.role} style={{ padding: 14, border: '1px solid var(--cp-border)', borderRadius: 10 }}>
              <div style={{ fontWeight: 600 }}>{s.role}</div>
              <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--cp-primary)', margin: '4px 0' }}>{s.range}</div>
              <div style={{ fontSize: 12, color: 'var(--cp-text-muted)' }}>Market Demand: {s.demand}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
