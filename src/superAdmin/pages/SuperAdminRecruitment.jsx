import { useEffect, useState } from 'react';
import { useSuperAdminAuth } from '../context/SuperAdminAuthContext';

export default function SuperAdminRecruitment() {
  const { apiFetch } = useSuperAdminAuth();
  const [data, setData] = useState({ applications: [], interviewsCount: 0, offersCount: 0 });

  useEffect(() => {
    apiFetch('/api/super-admin/recruitment').then(setData);
  }, [apiFetch]);

  return (
    <div className="cp-card">
      <h1 style={{ fontSize: 20, fontWeight: 700, marginBottom: 12 }}>Recruitment Monitoring</h1>
      <p style={{ fontSize: 14, color: 'var(--cp-text-muted)', marginBottom: 16 }}>
        Interviews: <strong>{data.interviewsCount}</strong> • Offers: <strong>{data.offersCount}</strong>
      </p>
      {data.applications.map((a) => (
        <div key={a.id} style={{ padding: 10, borderBottom: '1px solid var(--cp-border)', display: 'flex', justifyContent: 'space-between' }}>
          <span><strong>{a.jobTitle}</strong> ({a.company})</span>
          <span className="cp-badge cp-badge-primary">{a.status}</span>
        </div>
      ))}
    </div>
  );
}
