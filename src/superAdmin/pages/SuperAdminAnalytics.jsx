import { useEffect, useState } from 'react';
import { useSuperAdminAuth } from '../context/SuperAdminAuthContext';

export default function SuperAdminAnalytics() {
  const { apiFetch } = useSuperAdminAuth();
  const [data, setData] = useState({});

  useEffect(() => {
    apiFetch('/api/super-admin/analytics').then(setData);
  }, [apiFetch]);

  return (
    <div className="cp-card">
      <h1 style={{ fontSize: 20, fontWeight: 700, marginBottom: 16 }}>Platform Analytics &amp; Reports</h1>
      <div className="cp-grid-4">
        <div className="cp-card"><strong>Candidates</strong><div style={{ fontSize: 24, fontWeight: 700 }}>{data.candidatesCount ?? 0}</div></div>
        <div className="cp-card"><strong>Companies</strong><div style={{ fontSize: 24, fontWeight: 700 }}>{data.companiesCount ?? 0}</div></div>
        <div className="cp-card"><strong>Jobs</strong><div style={{ fontSize: 24, fontWeight: 700 }}>{data.jobsCount ?? 0}</div></div>
        <div className="cp-card"><strong>Applications</strong><div style={{ fontSize: 24, fontWeight: 700 }}>{data.applicationsCount ?? 0}</div></div>
      </div>
    </div>
  );
}
