import { useEffect, useState } from 'react';
import { useCompanyAuth } from '../context/CompanyAuthContext';

export default function CompanyAnalytics() {
  const { apiFetch } = useCompanyAuth();
  const [data, setData] = useState({ totalJobs: 0, totalApplications: 0, conversionRate: '0%', jobPerformance: [] });

  useEffect(() => {
    apiFetch('/api/company/analytics').then(setData);
  }, [apiFetch]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="cp-grid-3">
        <div className="cp-card">
          <div style={{ fontSize: 13, color: 'var(--cp-text-muted)', fontWeight: 600 }}>Total Jobs</div>
          <div style={{ fontSize: 28, fontWeight: 700, marginTop: 4 }}>{data.totalJobs}</div>
        </div>
        <div className="cp-card">
          <div style={{ fontSize: 13, color: 'var(--cp-text-muted)', fontWeight: 600 }}>Total Applications</div>
          <div style={{ fontSize: 28, fontWeight: 700, marginTop: 4 }}>{data.totalApplications}</div>
        </div>
        <div className="cp-card">
          <div style={{ fontSize: 13, color: 'var(--cp-text-muted)', fontWeight: 600 }}>Application Conversion</div>
          <div style={{ fontSize: 28, fontWeight: 700, marginTop: 4 }}>{data.conversionRate}</div>
        </div>
      </div>

      <div className="cp-card">
        <h1 style={{ fontSize: 18, fontWeight: 700, marginBottom: 12 }}>Job-Wise Performance</h1>
        {data.jobPerformance.length === 0 ? (
          <p style={{ fontSize: 14, color: 'var(--cp-text-muted)' }}>No job analytics data available yet.</p>
        ) : (
          data.jobPerformance.map((j) => (
            <div key={j.id} style={{ padding: 12, borderBottom: '1px solid var(--cp-border)', display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ fontWeight: 600 }}>{j.title}</span>
              <span style={{ fontSize: 13, color: 'var(--cp-text-muted)' }}>{j.applications} applications • {j.status}</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
