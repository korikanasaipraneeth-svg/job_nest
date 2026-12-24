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
  Coins,
  Plus,
  Search,
  UserCheck,
  UserPlus,
  Users,
  UserSearch,
} from 'lucide-react';
import { useCompanyAuth } from '../context/CompanyAuthContext';
import { ExperienceDropdown, LocationDropdown } from '../../components/ui/SearchDropdowns';

export default function CompanyDashboard() {
  const { company, user, apiFetch, socket, realtimeConnected } = useCompanyAuth();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [appSearch, setAppSearch] = useState('');

  // Foundit Recruiter-style Hero Talent Search
  const [talentQuery, setTalentQuery] = useState('');
  const [talentLocation, setTalentLocation] = useState('');
  const [talentExp, setTalentExp] = useState('');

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

  const handleTalentSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (talentQuery.trim()) params.set('search', talentQuery.trim());
    if (talentLocation.trim()) params.set('location', talentLocation.trim());
    if (talentExp !== '') params.set('minExp', talentExp);
    const qs = params.toString();
    navigate(qs ? `/company/candidates?${qs}` : '/company/candidates');
  };

  const s = data?.stats || {};
  const credits = Number(company?.subscription?.credits ?? 0);
  const firstName = (user?.name || user?.fullName || 'Employer').split(' ')[0];

  const kpiCards = [
    { label: 'Active Jobs', value: s.activeJobs ?? 0, to: '/company/jobs', icon: Briefcase, color: '#6A00C7' },
    { label: 'Total Applications', value: s.totalApplications ?? 0, to: '/company/applications', icon: Users, color: '#2563EB' },
    { label: 'Shortlisted', value: s.shortlisted ?? 0, to: '/company/applications', icon: UserCheck, color: '#7C3AED' },
    { label: 'Upcoming Interviews', value: s.upcomingInterviews ?? 0, to: '/company/interviews', icon: CalendarClock, color: '#D97706' },
    { label: 'Offers Sent', value: s.offersSent ?? 0, to: '/company/offers', icon: Award, color: '#6A00C7' },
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
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {error && (
        <div className="cp-card" style={{ borderColor: '#FCA5A5', background: '#FEF2F2', color: '#991B1B', fontSize: 14 }}>
          {error}
        </div>
      )}

      {/* 1. FOUNDIT RECRUITER-STYLE HERO TALENT SEARCH */}
      <div
        style={{
          background: 'linear-gradient(135deg, #F6EDFF 0%, #FFFFFF 55%, #E6F7F3 100%)',
          border: '1px solid var(--cp-border)',
          borderRadius: 20,
          padding: '28px 24px',
          textAlign: 'center',
        }}
      >
        <h1 style={{ fontSize: 26, fontWeight: 800, color: 'var(--cp-text)', margin: '0 0 6px' }}>
          Welcome back, {firstName} — Find Verified Talent Fast
        </h1>
        <p style={{ fontSize: 14, color: 'var(--cp-text-muted)', margin: '0 0 18px' }}>
          Search by skills, job title, or Boolean query across active {company?.name || 'JobNest'} candidate pools.
        </p>

        <form
          onSubmit={handleTalentSearch}
          style={{
            position: 'relative',
            zIndex: 20,
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: 8,
            maxWidth: 880,
            margin: '0 auto 14px',
            padding: '7px 8px 7px 16px',
            background: '#FFFFFF',
            border: '1px solid var(--cp-border)',
            borderRadius: 9999,
            boxShadow: '0 8px 24px rgba(15, 23, 42, 0.06)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: '1.65 1 210px', minWidth: 0 }}>
            <Search size={16} color="var(--cp-text-muted)" />
            <input
              type="text"
              value={talentQuery}
              onChange={(e) => setTalentQuery(e.target.value)}
              placeholder="Skills, title or Boolean (e.g. React AND Node)"
              aria-label="Search candidates by skills or Boolean query"
              style={{ border: 'none', outline: 'none', width: '100%', fontSize: 13.5, background: 'transparent', color: 'var(--cp-text)' }}
            />
          </div>
          <div style={{ width: 1, height: 22, background: 'var(--cp-border)' }} />
          <LocationDropdown value={talentLocation} onChange={setTalentLocation} placeholder="Location" />
          <div style={{ width: 1, height: 22, background: 'var(--cp-border)' }} />
          <ExperienceDropdown value={talentExp} onChange={setTalentExp} placeholder="Min Exp" />
          <button
            type="submit"
            className="cp-btn cp-btn-primary"
            style={{ borderRadius: 9999, padding: '10px 22px', whiteSpace: 'nowrap' }}
          >
            Find Talent
          </button>
        </form>

        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <button type="button" className="cp-btn cp-btn-primary cp-btn-sm" onClick={() => navigate('/company/jobs')} style={{ borderRadius: 999 }}>
            <Plus size={14} /> Post a New Job
          </button>
          <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => navigate('/company/team')} style={{ borderRadius: 999 }}>
            <UserPlus size={14} /> Invite Team Member
          </button>
          <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => navigate('/company/candidates')} style={{ borderRadius: 999 }}>
            <Coins size={14} color="var(--cp-primary)" /> {credits} Sourcing Credits
          </button>
        </div>
      </div>

      {/* 2. ACCOUNT STATUS + 6 KPI CARDS */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))', gap: 14 }}>
        {kpiCards.map((c) => {
          const Icon = c.icon;
          return (
            <div
              key={c.label}
              className="cp-card"
              onClick={() => navigate(c.to)}
              style={{ padding: 16, borderRadius: 16, cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
            >
              <div>
                <div style={{ fontSize: 12.5, color: 'var(--cp-text-muted)', fontWeight: 600 }}>{c.label}</div>
                <div style={{ fontSize: 26, fontWeight: 800, marginTop: 4 }}>{loading ? '—' : c.value}</div>
              </div>
              <div style={{ width: 40, height: 40, borderRadius: 12, background: 'var(--cp-bg)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: c.color }}>
                <Icon size={19} />
              </div>
            </div>
          );
        })}
      </div>

      {/* 3. QUICK ACTIONS BAR */}
      <div className="cp-card" style={{ padding: '14px 18px', borderRadius: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13 }}>
          <strong style={{ color: 'var(--cp-text)' }}>{company?.name || 'Organization'}</strong>
          <span className="cp-badge cp-badge-success">{company?.verificationStatus || 'Pending'}</span>
          <span className="cp-badge cp-badge-purple">{company?.subscription?.plan || 'Starter'} Plan</span>
          <span style={{ color: realtimeConnected ? '#16A34A' : 'var(--cp-text-muted)', fontWeight: 600, fontSize: 12 }}>
            {realtimeConnected ? '• Live Sync' : '• Standard Sync'}
          </span>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => navigate('/company/candidates')}><UserSearch size={14} /> AI JD Match</button>
          <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => navigate('/company/interviews')}><CalendarClock size={14} /> Schedule Interview</button>
          <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => navigate('/company/job-analytics')}><BarChart3 size={14} /> Analytics</button>
        </div>
      </div>

      {/* 4. FUNNEL & UPCOMING INTERVIEWS */}
      <div className="cp-grid-2">
        <div className="cp-card" style={{ borderRadius: 16 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, margin: '0 0 14px' }}>Recruitment Funnel</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {(data?.funnel || []).map((f) => (
              <div key={f.stage}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, marginBottom: 4 }}>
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

        <div className="cp-card" style={{ borderRadius: 16 }}>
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
                <div key={i.id} style={{ padding: 12, border: '1px solid var(--cp-border)', borderRadius: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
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

      {/* 5. RECENT APPLICATIONS & AUDIT ACTIVITY */}
      <div className="cp-grid-2">
        <div className="cp-card" style={{ borderRadius: 16 }}>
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
                <div key={a.id} style={{ padding: 12, border: '1px solid var(--cp-border)', borderRadius: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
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

        <div className="cp-card" style={{ borderRadius: 16 }}>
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
                <div key={act.id} style={{ padding: '10px 12px', background: 'var(--cp-bg)', borderRadius: 10, fontSize: 12.5, display: 'flex', justifyContent: 'space-between', gap: 8 }}>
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
