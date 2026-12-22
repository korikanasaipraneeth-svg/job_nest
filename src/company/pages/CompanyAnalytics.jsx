import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BarChart3, Briefcase, Users, TrendingUp, ArrowRight } from 'lucide-react';
import { useCompanyAuth } from '../context/CompanyAuthContext';

export default function CompanyAnalytics() {
  const { apiFetch } = useCompanyAuth();
  const navigate = useNavigate();
  const [data, setData] = useState({ totalJobs: 0, totalApplications: 0, conversionRate: '0%', jobPerformance: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    apiFetch('/api/company/analytics')
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Failed to load job analytics.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [apiFetch]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {error && (
        <div className="cp-card" style={{ borderColor: '#FCA5A5', background: '#FEF2F2', color: '#991B1B', fontSize: 14 }}>
          {error}
        </div>
      )}

      <div className="cp-grid-3">
        <div className="cp-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: 13, color: 'var(--cp-text-muted)', fontWeight: 600 }}>Total Jobs</div>
            <div style={{ fontSize: 28, fontWeight: 700, marginTop: 4 }}>{loading ? '—' : data.totalJobs}</div>
          </div>
          <Briefcase size={24} color="var(--cp-primary)" />
        </div>
        <div className="cp-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: 13, color: 'var(--cp-text-muted)', fontWeight: 600 }}>Total Applications</div>
            <div style={{ fontSize: 28, fontWeight: 700, marginTop: 4 }}>{loading ? '—' : data.totalApplications}</div>
          </div>
          <Users size={24} color="var(--cp-primary)" />
        </div>
        <div className="cp-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: 13, color: 'var(--cp-text-muted)', fontWeight: 600 }}>Application Conversion</div>
            <div style={{ fontSize: 28, fontWeight: 700, marginTop: 4 }}>{loading ? '—' : data.conversionRate}</div>
          </div>
          <TrendingUp size={24} color="var(--cp-secondary)" />
        </div>
      </div>

      <div className="cp-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <BarChart3 size={18} color="var(--cp-primary)" />
            <h1 style={{ fontSize: 18, fontWeight: 700, margin: 0 }}>Job-Wise Performance</h1>
          </div>
          <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => navigate('/company/jobs')}>
            Manage Jobs
          </button>
        </div>

        {loading ? (
          <p style={{ fontSize: 14, color: 'var(--cp-text-muted)' }}>Loading job analytics...</p>
        ) : data.jobPerformance.length === 0 ? (
          <div style={{ padding: '24px 0', textAlign: 'center' }}>
            <p style={{ fontSize: 14, color: 'var(--cp-text-muted)', marginBottom: 12 }}>No job analytics data available yet.</p>
            <button type="button" className="cp-btn cp-btn-primary cp-btn-sm" onClick={() => navigate('/company/jobs')}>
              Post Your First Job
            </button>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--cp-border)', fontSize: 12, color: 'var(--cp-text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  <th style={{ padding: '10px 12px', fontWeight: 600 }}>Job Title</th>
                  <th style={{ padding: '10px 12px', fontWeight: 600, textAlign: 'right' }}>Applications</th>
                  <th style={{ padding: '10px 12px', fontWeight: 600, textAlign: 'center' }}>Status</th>
                  <th style={{ padding: '10px 12px', fontWeight: 600, textAlign: 'right' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {data.jobPerformance.map((j) => (
                  <tr key={j.id} style={{ borderBottom: '1px solid var(--cp-border)' }}>
                    <td style={{ padding: '14px 12px', fontWeight: 600, color: 'var(--cp-text)', verticalAlign: 'middle' }}>
                      {j.title}
                    </td>
                    <td style={{ padding: '14px 12px', textAlign: 'right', fontWeight: 600, fontVariantNumeric: 'tabular-nums', color: 'var(--cp-text)', verticalAlign: 'middle' }}>
                      {j.applications}
                    </td>
                    <td style={{ padding: '14px 12px', textAlign: 'center', verticalAlign: 'middle' }}>
                      <span className={`cp-badge ${j.status === 'Active' ? 'cp-badge-success' : 'cp-badge-warning'}`}>
                        {j.status}
                      </span>
                    </td>
                    <td style={{ padding: '14px 12px', textAlign: 'right', verticalAlign: 'middle' }}>
                      <button
                        type="button"
                        className="cp-btn cp-btn-secondary cp-btn-sm"
                        style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
                        onClick={() => navigate('/company/applications')}
                      >
                        View <ArrowRight size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
