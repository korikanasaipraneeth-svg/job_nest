import { useEffect, useState } from 'react';
import { useSuperAdminAuth } from '../context/SuperAdminAuthContext';

export default function SuperAdminJobModeration() {
  const { apiFetch } = useSuperAdminAuth();
  const [jobs, setJobs] = useState([]);

  const load = () => {
    apiFetch('/api/super-admin/jobs').then((d) => setJobs(d.jobs || []));
  };

  useEffect(() => {
    load();
  }, [apiFetch]);

  const moderate = async (id, status) => {
    await apiFetch(`/api/super-admin/jobs/${id}/moderate`, {
      method: 'POST',
      body: JSON.stringify({ status }),
    });
    load();
  };

  return (
    <div className="cp-card">
      <h1 style={{ fontSize: 20, fontWeight: 700, marginBottom: 16 }}>Job Moderation</h1>
      {jobs.map((j) => (
        <div key={j.id} style={{ padding: 14, border: '1px solid var(--cp-border)', borderRadius: 8, marginBottom: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <div>
            <div style={{ fontWeight: 700 }}>{j.title}</div>
            <div style={{ fontSize: 12, color: 'var(--cp-text-muted)' }}>{j.company} • {j.location}</div>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <span className="cp-badge cp-badge-primary">{j.status || 'Active'}</span>
            <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => moderate(j.id, 'Active')}>Approve</button>
            <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => moderate(j.id, 'Suspended')}>Suspend</button>
          </div>
        </div>
      ))}
    </div>
  );
}
