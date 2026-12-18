import { useEffect, useState } from 'react';
import { useCompanyAuth } from '../context/CompanyAuthContext';

const STAGES = ['Under Review', 'Shortlisted', 'Interview', 'Selected', 'Rejected'];

export default function CompanyPipeline() {
  const { apiFetch } = useCompanyAuth();
  const [applications, setApplications] = useState([]);

  useEffect(() => {
    apiFetch('/api/company/applications').then((d) => setApplications(d.applications || []));
  }, [apiFetch]);

  return (
    <div>
      <h1 style={{ fontSize: 20, fontWeight: 700, marginBottom: 16 }}>Recruitment Pipeline</h1>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
        {STAGES.map((stage) => {
          const items = applications.filter((a) => a.status === stage);
          return (
            <div key={stage} className="cp-card" style={{ padding: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
                <strong style={{ fontSize: 14 }}>{stage}</strong>
                <span className="cp-badge cp-badge-neutral">{items.length}</span>
              </div>
              {items.length === 0 ? (
                <p style={{ fontSize: 12, color: 'var(--cp-text-muted)' }}>No candidates</p>
              ) : (
                items.map((item) => (
                  <div key={item.id} style={{ padding: 10, border: '1px solid var(--cp-border)', borderRadius: 8, marginBottom: 8, fontSize: 13 }}>
                    <div style={{ fontWeight: 600 }}>{item.jobTitle}</div>
                    <div style={{ fontSize: 11, color: 'var(--cp-text-muted)' }}>{new Date(item.appliedAt).toLocaleDateString()}</div>
                  </div>
                ))
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
