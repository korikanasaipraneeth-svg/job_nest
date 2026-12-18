import { useEffect, useState } from 'react';
import { useCompanyAuth } from '../context/CompanyAuthContext';

export default function CompanyApplications() {
  const { apiFetch } = useCompanyAuth();
  const [applications, setApplications] = useState([]);

  const load = () => {
    apiFetch('/api/company/applications').then((d) => setApplications(d.applications || []));
  };

  useEffect(() => {
    load();
  }, [apiFetch]);

  const updateStage = async (id, status) => {
    await apiFetch(`/api/company/applications/${id}/stage`, { method: 'POST', body: JSON.stringify({ status }) });
    load();
  };

  return (
    <div className="cp-card">
      <h1 style={{ fontSize: 20, fontWeight: 700, marginBottom: 16 }}>Applications &amp; Screening</h1>
      {applications.length === 0 ? (
        <p style={{ fontSize: 14, color: 'var(--cp-text-muted)' }}>No applications received yet.</p>
      ) : (
        applications.map((a) => (
          <div key={a.id} style={{ padding: 14, border: '1px solid var(--cp-border)', borderRadius: 8, marginBottom: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <div>
              <div style={{ fontWeight: 700 }}>{a.jobTitle}</div>
              <div style={{ fontSize: 12, color: 'var(--cp-text-muted)' }}>Applied {new Date(a.appliedAt).toLocaleDateString()}</div>
            </div>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <span className="cp-badge cp-badge-primary">{a.status}</span>
              <select className="cp-select" style={{ width: 150 }} value={a.status} onChange={(e) => updateStage(a.id, e.target.value)}>
                <option value="Under Review">Under Review</option>
                <option value="Shortlisted">Shortlisted</option>
                <option value="Interview">Interview</option>
                <option value="Selected">Selected</option>
                <option value="Rejected">Rejected</option>
              </select>
            </div>
          </div>
        ))
      )}
    </div>
  );
}
