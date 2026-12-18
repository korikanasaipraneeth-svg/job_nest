import { useEffect, useState } from 'react';
import { Users, Building2, Briefcase, ShieldAlert } from 'lucide-react';
import { useSuperAdminAuth } from '../context/SuperAdminAuthContext';

export default function SuperAdminDashboard() {
  const { apiFetch } = useSuperAdminAuth();
  const [data, setData] = useState(null);

  useEffect(() => {
    apiFetch('/api/super-admin/dashboard').then(setData);
  }, [apiFetch]);

  const s = data?.stats || {};

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="cp-grid-4">
        <div className="cp-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
            <span style={{ fontSize: 13, color: 'var(--cp-text-muted)', fontWeight: 600 }}>Total Candidates</span>
            <Users size={18} color="var(--cp-primary)" />
          </div>
          <div style={{ fontSize: 28, fontWeight: 700 }}>{s.totalCandidates ?? 0}</div>
        </div>
        <div className="cp-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
            <span style={{ fontSize: 13, color: 'var(--cp-text-muted)', fontWeight: 600 }}>Total Companies</span>
            <Building2 size={18} color="var(--cp-primary)" />
          </div>
          <div style={{ fontSize: 28, fontWeight: 700 }}>{s.totalCompanies ?? 0}</div>
        </div>
        <div className="cp-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
            <span style={{ fontSize: 13, color: 'var(--cp-text-muted)', fontWeight: 600 }}>Active Jobs</span>
            <Briefcase size={18} color="var(--cp-primary)" />
          </div>
          <div style={{ fontSize: 28, fontWeight: 700 }}>{s.activeJobs ?? 0}</div>
        </div>
        <div className="cp-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
            <span style={{ fontSize: 13, color: 'var(--cp-text-muted)', fontWeight: 600 }}>Pending Verifications</span>
            <ShieldAlert size={18} color="var(--cp-warning)" />
          </div>
          <div style={{ fontSize: 28, fontWeight: 700 }}>{s.pendingVerifications ?? 0}</div>
        </div>
      </div>

      <div className="cp-card">
        <h2 style={{ fontSize: 17, fontWeight: 700, marginBottom: 12 }}>Recent Platform Audit Activity</h2>
        {(data?.recentAuditLogs || []).length === 0 ? (
          <p style={{ fontSize: 14, color: 'var(--cp-text-muted)' }}>No recent audit events.</p>
        ) : (
          data.recentAuditLogs.map((l) => (
            <div key={l.id} style={{ padding: 10, borderBottom: '1px solid var(--cp-border)', fontSize: 13 }}>
              <strong>{l.action}</strong> — {l.details} ({new Date(l.createdAt).toLocaleString()})
            </div>
          ))
        )}
      </div>
    </div>
  );
}
