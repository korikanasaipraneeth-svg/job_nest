import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  Award,
  BarChart3,
  Briefcase,
  CalendarClock,
  CheckCircle2,
  Plus,
  Search,
  UserCheck,
  UserPlus,
  Users,
  UserSearch,
} from 'lucide-react';
import { useCompanyAuth } from '../context/CompanyAuthContext';

export default function CompanyDashboard() {
  const { company, user, apiFetch, socket, realtimeConnected } = useCompanyAuth();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [appSearch, setAppSearch] = useState('');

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

  const kpiCards = [
    { label: 'Active Jobs', value: s.activeJobs ?? 0, to: '/company/jobs', icon: Briefcase, color: '#6D28D9' },
    { label: 'Total Applications', value: s.totalApplications ?? 0, to: '/company/applications', icon: Users, color: '#2563EB' },
    { label: 'Shortlisted', value: s.shortlisted ?? 0, to: '/company/applications', icon: UserCheck, color: '#8B5CF6' },
    { label: 'Upcoming Interviews', value: s.upcomingInterviews ?? 0, to: '/company/interviews', icon: CalendarClock, color: '#D97706' },
    { label: 'Offers Sent', value: s.offersSent ?? 0, to: '/company/offers', icon: Award, color: '#6D28D9' },
    { label: 'Successful Hires', value: s.hired ?? 0, to: '/company/offers', icon: CheckCircle2, color: '#16A34A' },
  ];

  const filteredApps = useMemo(() => {
    const list = data?.recentApplications || [];
    if (!appSearch.trim()) return list;
    const q = appSearch.toLowerCase();
    return list.filter(
      (a) =>
        (a.jobTitle || '').toLowerCase().includes(q) ||
        (a.candidateName || '').toLowerCase().includes(q) ||
        (a.status || '').toLowerCase().includes(q)
    );
  }, [data?.recentApplications, appSearch]);

  const maxFunnel = Math.max(1, ...(data?.funnel || []).map((f) => f.count));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {error && (
        <div className="cp-card" style={{ borderColor: '#FCA5A5', background: '#FEF2F2', color: '#991B1B', fontSize: 14 }}>
          {error}
        </div>
      )}

      {/* Welcome Banner */}
      <div className="cp-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14 }}>
        <div>
          <div style={{ fontSize: 12.5, color: 'var(--cp-text-muted)', marginBottom: 4 }}>
            Welcome back, <strong>{user?.name || user?.fullName || 'Employer'}</strong> • {todayStr}
          </div>
          <h1 style={{ fontSize: 22, fontWeight: 800, margin: 0 }}>{company?.name || 'Company'} Recruitment Overview</h1>
          <div style={{ fontSize: 13, color: 'var(--cp-text-muted)', marginTop: 4, display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
            <span>Verification: <strong>{company?.verificationStatus || 'Pending'}</strong></span>
            <span>•</span>
            <span>Plan: <strong>{company?.subscription?.plan || 'Starter'}</strong></span>
            <span>•</span>
            <span style={{ color: realtimeConnected ? '#16A34A' : 'var(--cp-text-muted)', fontWeight: 600 }}>
              {realtimeConnected ? 'Live Sync Active' : 'Standard Sync'}
            </span>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button type="button" className="cp-btn cp-btn-secondary" onClick={() => navigate('/company/team')}>
            <UserPlus size={15} /> Invite Team Member
          </button>
          <button type="button" className="cp-btn cp-btn-primary" onClick={() => navigate('/company/jobs')}>
            <Plus size={16} /> Create Job
          </button>
        </div>
      </div>

      {/* 6 KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(195px, 1fr))', gap: 14 }}>
        {kpiCards.map((c) => {
          const Icon = c.icon;
          return (
            <div
              key={c.label}
              className="cp-card"
              onClick={() => navigate(c.to)}
              style={{ padding: 16, cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
            >
              <div>
                <div style={{ fontSize: 12.5, color: 'var(--cp-text-muted)', fontWeight: 600 }}>{c.label}</div>
                <div style={{ fontSize: 26, fontWeight: 800, marginTop: 4 }}>{loading ? '—' : c.value}</div>
              </div>
              <div style={{ width: 38, height: 38, borderRadius: 10, background: 'var(--cp-bg)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: c.color }}>
                <Icon size={19} />
              </div>
            </div>
          );
        })}
      </div>

      {/* Quick Actions */}
      <div className="cp-card" style={{ padding: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <span style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--cp-text-muted)' }}>Quick Actions</span>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => navigate('/company/jobs')}><Plus size={14} /> Create Job</button>
          <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => navigate('/company/candidates')}><UserSearch size={14} /> Manage Candidates</button>
          <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => navigate('/company/interviews')}><CalendarClock size={14} /> Schedule Interview</button>
          <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => navigate('/company/applications')}><Users size={14} /> Review Applications</button>
          <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => navigate('/company/job-analytics')}><BarChart3 size={14} /> View Analytics</button>
        </div>
      </div>

      {/* Funnel & Upcoming Interviews */}
      <div className="cp-grid-2">
        <div className="cp-card">
          <h2 style={{ fontSize: 16, fontWeight: 700, margin: '0 0 12px' }}>Recruitment Funnel</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {(data?.funnel || []).map((f) => (
              <div key={f.stage}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, marginBottom: 3 }}>
                  <span style={{ fontWeight: 600 }}>{f.stage}</span>
                  <strong>{f.count}</strong>
                </div>
                <div style={{ height: 8, background: 'var(--cp-bg)', borderRadius: 999, overflow: 'hidden' }}>
                  <div style={{ width: `${Math.round((f.count / maxFunnel) * 100)}%`, height: '100%', background: 'var(--cp-primary)', borderRadius: 999 }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="cp-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, margin: 0 }}>Upcoming Interviews</h2>
            <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => navigate('/company/interviews')}>
              View All <ArrowRight size={13} />
            </button>
          </div>
          {!(data?.upcomingInterviewsList || []).length ? (
            <p style={{ fontSize: 13.5, color: 'var(--cp-text-muted)' }}>No upcoming interviews scheduled.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {data.upcomingInterviewsList.map((i) => (
                <div key={i.id} style={{ padding: 10, border: '1px solid var(--cp-border)', borderRadius: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 13.5 }}>{i.candidateName} — {i.jobTitle}</div>
                    <div style={{ fontSize: 12, color: 'var(--cp-text-muted)' }}>{i.mode} • {new Date(i.scheduledAt).toLocaleString()}</div>
                  </div>
                  <span className="cp-badge cp-badge-info">{i.status}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Applications & Audit Activity */}
      <div className="cp-grid-2">
        <div className="cp-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, gap: 8, flexWrap: 'wrap' }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, margin: 0 }}>Recent Applications</h2>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <div style={{ position: 'relative', width: 170 }}>
                <Search size={13} style={{ position: 'absolute', left: 10, top: 10, color: 'var(--cp-text-muted)' }} />
                <input className="cp-input" style={{ height: 32, paddingLeft: 28, fontSize: 12.5 }} placeholder="Search..." value={appSearch} onChange={(e) => setAppSearch(e.target.value)} />
              </div>
              <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => navigate('/company/applications')}>
                View All <ArrowRight size={13} />
              </button>
            </div>
          </div>
          {filteredApps.length === 0 ? (
            <p style={{ fontSize: 13.5, color: 'var(--cp-text-muted)' }}>No applications received yet.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {filteredApps.map((a) => (
                <div key={a.id} style={{ padding: 10, border: '1px solid var(--cp-border)', borderRadius: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 13.5 }}>{a.candidateName || a.jobTitle}</div>
                    <div style={{ fontSize: 12, color: 'var(--cp-text-muted)' }}>{a.jobTitle} • {new Date(a.appliedAt).toLocaleDateString()}</div>
                  </div>
                  <span className="cp-badge cp-badge-purple">{a.status}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="cp-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Activity size={17} color="var(--cp-primary)" /> Recent Audit Activity
            </h2>
            <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => navigate('/company/communication')}>
              Full Log <ArrowRight size={13} />
            </button>
          </div>
          {!(data?.recentActivity || []).length ? (
            <p style={{ fontSize: 13.5, color: 'var(--cp-text-muted)' }}>No recent activity recorded.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {data.recentActivity.map((act) => (
                <div key={act.id} style={{ padding: '8px 10px', background: 'var(--cp-bg)', borderRadius: 8, fontSize: 12.5, display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                  <span><strong>{act.action}</strong> — {act.details}</span>
                  <span style={{ color: 'var(--cp-text-muted)', whiteSpace: 'nowrap' }}>{act.timestamp ? new Date(act.timestamp).toLocaleDateString() : ''}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
