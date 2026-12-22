import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Briefcase, Users, CalendarClock, Award, Plus, BarChart3, UserSearch, ArrowRight } from 'lucide-react';
import { useCompanyAuth } from '../context/CompanyAuthContext';

export default function CompanyDashboard() {
  const { company, user, apiFetch, socket, realtimeConnected } = useCompanyAuth();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    try {
      const res = await apiFetch('/api/company/dashboard');
      setData(res);
      setError('');
    } catch (err) {
      setError(err.message || 'Failed to load dashboard data.');
    } finally {
      setLoading(false);
    }
  }, [apiFetch]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    if (!socket) return undefined;
    const events = [
      'company:dashboard_updated',
      'company:team_updated',
      'company:jobs_updated',
      'company:applications_updated',
      'company:interviews_updated',
      'company:offers_updated',
    ];
    events.forEach((ev) => socket.on(ev, loadDashboard));
    return () => {
      events.forEach((ev) => socket.off(ev, loadDashboard));
    };
  }, [socket, loadDashboard]);

  useEffect(() => {
    if (realtimeConnected) return undefined;
    const timer = setInterval(loadDashboard, 60000);
    return () => clearInterval(timer);
  }, [realtimeConnected, loadDashboard]);

  const s = data?.stats || {};
  const todayStr = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {error && (
        <div className="cp-card" style={{ borderColor: '#FCA5A5', background: '#FEF2F2', color: '#991B1B', fontSize: 14 }}>
          {error}
        </div>
      )}

      <div className="cp-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <div style={{ fontSize: 12, color: 'var(--cp-text-muted)', marginBottom: 4 }}>
            Welcome back, <strong>{user?.fullName || 'Employer'}</strong> • {todayStr}
          </div>
          <h1 style={{ fontSize: 22, fontWeight: 700, margin: 0 }}>{company?.name || 'Company'} Recruitment Overview</h1>
          <p style={{ fontSize: 13, color: 'var(--cp-text-muted)', marginTop: 4 }}>
            Verification Status: <strong>{company?.verificationStatus || 'Pending'}</strong>
            {' • '}
            <span style={{ color: realtimeConnected ? '#16A34A' : 'var(--cp-text-muted)' }}>
              {realtimeConnected ? 'Live Sync Active' : 'Standard Sync'}
            </span>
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
          <div style={{ fontSize: 28, fontWeight: 700 }}>{loading ? '—' : s.activeJobs ?? 0}</div>
        </div>
        <div className="cp-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
            <span style={{ fontSize: 13, color: 'var(--cp-text-muted)', fontWeight: 600 }}>Total Applications</span>
            <Users size={18} color="var(--cp-primary)" />
          </div>
          <div style={{ fontSize: 28, fontWeight: 700 }}>{loading ? '—' : s.totalApplications ?? 0}</div>
        </div>
        <div className="cp-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
            <span style={{ fontSize: 13, color: 'var(--cp-text-muted)', fontWeight: 600 }}>Upcoming Interviews</span>
            <CalendarClock size={18} color="var(--cp-primary)" />
          </div>
          <div style={{ fontSize: 28, fontWeight: 700 }}>{loading ? '—' : s.upcomingInterviews ?? 0}</div>
        </div>
        <div className="cp-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
            <span style={{ fontSize: 13, color: 'var(--cp-text-muted)', fontWeight: 600 }}>Offers Sent</span>
            <Award size={18} color="var(--cp-success)" />
          </div>
          <div style={{ fontSize: 28, fontWeight: 700 }}>{loading ? '—' : s.offersSent ?? 0}</div>
        </div>
      </div>

      <div className="cp-card" style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--cp-text-muted)' }}>Quick Actions</span>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => navigate('/company/candidates')}>
            <UserSearch size={14} /> Manage Candidates
          </button>
          <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => navigate('/company/interviews')}>
            <CalendarClock size={14} /> Schedule Interview
          </button>
          <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => navigate('/company/job-analytics')}>
            <BarChart3 size={14} /> View Analytics
          </button>
        </div>
      </div>

      <div className="cp-grid-2">
        <div className="cp-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, margin: 0 }}>Recent Applications</h2>
            <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => navigate('/company/applications')}>
              View All <ArrowRight size={13} />
            </button>
          </div>
          {(data?.recentApplications || []).length === 0 ? (
            <p style={{ fontSize: 14, color: 'var(--cp-text-muted)' }}>No applications received yet.</p>
          ) : (
            data.recentApplications.map((a) => (
              <div key={a.id} style={{ padding: 12, border: '1px solid var(--cp-border)', borderRadius: 8, marginBottom: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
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
              <div key={log.id} style={{ padding: '10px 0', borderBottom: '1px solid var(--cp-border)', display: 'flex', justifyContent: 'space-between', gap: 10, fontSize: 13 }}>
                <span><strong>{log.action}</strong> — {log.details}</span>
                <span style={{ color: 'var(--cp-text-muted)', whiteSpace: 'nowrap', fontSize: 12 }}>
                  {log.createdAt ? new Date(log.createdAt).toLocaleDateString() : ''}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
