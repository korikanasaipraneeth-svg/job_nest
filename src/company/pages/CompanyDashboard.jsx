import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Briefcase, Users, CalendarClock, Award, Plus } from 'lucide-react';
import { useCompanyAuth } from '../context/CompanyAuthContext';

export default function CompanyDashboard() {
  const { company, apiFetch } = useCompanyAuth();
  const navigate = useNavigate();
  const [data, setData] = useState(null);

  useEffect(() => {
    apiFetch('/api/company/dashboard').then(setData);
  }, [apiFetch]);

  const s = data?.stats || {};

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="cp-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 700 }}>{company?.name || 'Company'} Recruitment Overview</h1>
          <p style={{ fontSize: 13, color: 'var(--cp-text-muted)' }}>
            Verification Status: <strong>{company?.verificationStatus}</strong>
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button type="button" className="cp-btn cp-btn-secondary" onClick={() => navigate('/company/team')}>
            Invite Team Member
          </button>
          <button type="button" className="cp-btn cp-btn-primary" onClick={() => navigate('/company/jobs')}>
            <Plus size={16} /> Create Job
          </button>
        </div>
      </div>

      <div className="cp-grid-4">
        <div className="cp-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
            <span style={{ fontSize: 13, color: 'var(--cp-text-muted)', fontWeight: 600 }}>Active Jobs</span>
            <Briefcase size={18} color="var(--cp-primary)" />
          </div>
          <div style={{ fontSize: 28, fontWeight: 700 }}>{s.activeJobs ?? 0}</div>
        </div>
        <div className="cp-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
            <span style={{ fontSize: 13, color: 'var(--cp-text-muted)', fontWeight: 600 }}>Total Applications</span>
            <Users size={18} color="var(--cp-primary)" />
          </div>
          <div style={{ fontSize: 28, fontWeight: 700 }}>{s.totalApplications ?? 0}</div>
        </div>
        <div className="cp-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
            <span style={{ fontSize: 13, color: 'var(--cp-text-muted)', fontWeight: 600 }}>Upcoming Interviews</span>
            <CalendarClock size={18} color="var(--cp-primary)" />
          </div>
          <div style={{ fontSize: 28, fontWeight: 700 }}>{s.upcomingInterviews ?? 0}</div>
        </div>
        <div className="cp-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
            <span style={{ fontSize: 13, color: 'var(--cp-text-muted)', fontWeight: 600 }}>Offers Sent</span>
            <Award size={18} color="var(--cp-success)" />
          </div>
          <div style={{ fontSize: 28, fontWeight: 700 }}>{s.offersSent ?? 0}</div>
        </div>
      </div>

      <div className="cp-grid-2">
        <div className="cp-card">
          <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 12 }}>Recent Applications</h2>
          {(data?.recentApplications || []).length === 0 ? (
            <p style={{ fontSize: 14, color: 'var(--cp-text-muted)' }}>No applications received yet.</p>
          ) : (
            data.recentApplications.map((a) => (
              <div key={a.id} style={{ padding: 12, border: '1px solid var(--cp-border)', borderRadius: 8, marginBottom: 8, display: 'flex', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 14 }}>{a.jobTitle}</div>
                  <div style={{ fontSize: 12, color: 'var(--cp-text-muted)' }}>{new Date(a.appliedAt).toLocaleDateString()}</div>
                </div>
                <span className="cp-badge cp-badge-primary">{a.status}</span>
              </div>
            ))
          )}
        </div>

        <div className="cp-card">
          <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 12 }}>Recent Audit Activity</h2>
          {(data?.recentActivity || []).length === 0 ? (
            <p style={{ fontSize: 14, color: 'var(--cp-text-muted)' }}>No recent activity.</p>
          ) : (
            data.recentActivity.map((log) => (
              <div key={log.id} style={{ padding: 10, borderBottom: '1px solid var(--cp-border)', fontSize: 13 }}>
                <strong>{log.action}</strong> — {log.details}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
