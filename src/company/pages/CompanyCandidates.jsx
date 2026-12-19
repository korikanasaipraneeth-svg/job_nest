import { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { useCompanyAuth } from '../context/CompanyAuthContext';

export default function CompanyCandidates() {
  const { apiFetch } = useCompanyAuth();
  const [candidates, setCandidates] = useState([]);
  const [query, setQuery] = useState('');

  useEffect(() => {
    apiFetch('/api/company/candidates').then((d) => setCandidates(d.candidates || []));
  }, [apiFetch]);

  const filtered = candidates.filter((c) =>
    !query.trim() ||
    (c.fullName || '').toLowerCase().includes(query.toLowerCase()) ||
    (c.skills || []).some((s) => String(s || '').toLowerCase().includes(query.toLowerCase()))
  );

  return (
    <div className="cp-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
        <h1 style={{ fontSize: 20, fontWeight: 700 }}>Candidate Database</h1>
        <div className="cp-input-wrap" style={{ width: 280 }}>
          <Search size={16} className="cp-input-icon" />
          <input className="cp-input has-icon" placeholder="Search by name or skill..." value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
      </div>

      {filtered.length === 0 ? (
        <p style={{ fontSize: 14, color: 'var(--cp-text-muted)' }}>No matching candidates found.</p>
      ) : (
        <div className="cp-grid-2">
          {filtered.map((c) => (
            <div key={c.id} style={{ padding: 14, border: '1px solid var(--cp-border)', borderRadius: 10 }}>
              <div style={{ fontWeight: 700, fontSize: 15 }}>{c.fullName}</div>
              <div style={{ fontSize: 13, color: 'var(--cp-text-muted)', marginBottom: 8 }}>
                {c.currentDesignation || 'Candidate'} • {c.location || 'India'}
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {(c.skills || []).map((s) => <span key={s} className="cp-badge cp-badge-neutral">{s}</span>)}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
