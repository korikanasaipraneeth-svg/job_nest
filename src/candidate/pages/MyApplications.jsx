import { useEffect, useState } from 'react';
import { useCandidateAuth } from '../context/CandidateAuthContext';

export default function MyApplications() {
  const { apiFetch } = useCandidateAuth();
  const [applications, setApplications] = useState([]);
  const [filter, setFilter] = useState('All');

  const load = () => {
    apiFetch('/api/candidate/applications').then((d) => setApplications(d.applications || []));
  };

  useEffect(() => {
    load();
  }, [apiFetch]);

  const handleWithdraw = async (id) => {
    await apiFetch(`/api/candidate/applications/${id}/withdraw`, { method: 'POST' });
    load();
  };

  const filtered = applications.filter((a) => filter === 'All' || a.status === filter);

  return (
    <div className="cp-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
        <h1 style={{ fontSize: 20, fontWeight: 700 }}>My Applications</h1>
        <select className="cp-select" style={{ width: 180 }} value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="All">All Statuses</option>
          <option value="Under Review">Under Review</option>
          <option value="Shortlisted">Shortlisted</option>
          <option value="Interview">Interview</option>
          <option value="Selected">Selected</option>
          <option value="Withdrawn">Withdrawn</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <p style={{ fontSize: 14, color: 'var(--cp-text-muted)' }}>No applications found.</p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {filtered.map((app) => (
            <div key={app.id} style={{ padding: 16, border: '1px solid var(--cp-border)', borderRadius: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: 15 }}>{app.jobTitle}</div>
                <div style={{ fontSize: 13, color: 'var(--cp-text-muted)' }}>
                  {app.company} • Applied {new Date(app.appliedAt).toLocaleDateString()}
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span className="cp-badge cp-badge-primary">{app.status}</span>
                {app.status !== 'Withdrawn' && (
                  <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => handleWithdraw(app.id)}>
                    Withdraw
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
