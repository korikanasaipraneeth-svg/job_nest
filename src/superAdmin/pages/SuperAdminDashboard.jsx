import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Users,
  Building2,
  Briefcase,
  ShieldAlert,
  RefreshCw,
  Calendar,
  TrendingUp,
  TrendingDown,
  Activity,
  CheckCircle2,
  Clock,
  AlertTriangle,
  ShieldCheck,
  FileCheck2,
  Lock,
  Settings,
  GraduationCap,
  UserCog,
  ArrowRight,
  Server,
} from 'lucide-react';
import { useSuperAdminAuth } from '../context/SuperAdminAuthContext';
import DashboardCharts from '../components/dashboard/DashboardCharts';
import DashboardAuditSection from '../components/dashboard/DashboardAuditSection';

const DATE_RANGES = [
  { id: 'today', label: 'Today' },
  { id: '7d', label: 'Last 7 Days' },
  { id: '30d', label: 'Last 30 Days' },
  { id: '90d', label: 'Last 90 Days' },
  { id: 'year', label: 'This Year' },
  { id: 'custom', label: 'Custom Range' },
];

const QUICK_ACTIONS = [
  { label: 'Manage Candidates', to: '/super-admin/users', icon: Users },
  { label: 'Manage Companies', to: '/super-admin/companies', icon: Building2 },
  { label: 'Approve Company Verifications', to: '/super-admin/companies', icon: ShieldCheck },
  { label: 'Review Job Postings', to: '/super-admin/job-moderation', icon: FileCheck2 },
  { label: 'Manage Users', to: '/super-admin/users', icon: UserCog },
  { label: 'Manage Administrators', to: '/super-admin/admin-management', icon: ShieldAlert },
  { label: 'View Recruitment Monitoring', to: '/super-admin/recruitment-monitoring', icon: Activity },
  { label: 'Manage Examinations', to: '/super-admin/exam-proctoring', icon: GraduationCap },
  { label: 'View Security & Audit', to: '/super-admin/security', icon: Lock },
  { label: 'Open Platform Settings', to: '/super-admin/settings', icon: Settings },
];

function GrowthBadge({ growthPct }) {
  if (growthPct === null || growthPct === undefined) {
    return <span style={{ fontSize: 11, color: 'var(--cp-text-muted)' }}>No prior period baseline</span>;
  }
  const positive = growthPct >= 0;
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 3,
        fontSize: 11,
        fontWeight: 600,
        color: positive ? '#059669' : '#dc2626',
        background: positive ? '#ecfdf5' : '#fef2f2',
        padding: '2px 7px',
        borderRadius: 999,
      }}
    >
      {positive ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
      {positive ? '+' : ''}
      {growthPct}% vs prev
    </span>
  );
}

function MetricRow({ label, value, highlight }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 0', borderBottom: '1px solid var(--cp-border)', fontSize: 13 }}>
      <span style={{ color: 'var(--cp-text-muted)' }}>{label}</span>
      <strong style={{ color: highlight || 'var(--cp-text)' }}>{value ?? 0}</strong>
    </div>
  );
}

export default function SuperAdminDashboard() {
  const { apiFetch } = useSuperAdminAuth();
  const navigate = useNavigate();

  const [dateRange, setDateRange] = useState('30d');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [granularity, setGranularity] = useState('daily');

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(
    async (forceRefresh = false) => {
      try {
        setError('');
        const params = new URLSearchParams({ range: dateRange, granularity });
        if (dateRange === 'custom') {
          if (customStart) params.set('startDate', customStart);
          if (customEnd) params.set('endDate', customEnd);
        }
        if (forceRefresh) params.set('refresh', 'true');
        const res = await apiFetch(`/api/super-admin/dashboard?${params.toString()}`);
        setData(res);
      } catch (err) {
        setError(err?.message || 'Failed to load dashboard metrics.');
      } finally {
        setLoading(false);
      }
    },
    [apiFetch, dateRange, customStart, customEnd, granularity]
  );

  useEffect(() => {
    loadDashboard(false);
    const timer = setInterval(() => loadDashboard(false), 15000);
    return () => clearInterval(timer);
  }, [loadDashboard]);

  const s = data?.stats || {};
  const kpiMeta = s.kpiMeta || {};
  const cand = data?.candidateAnalytics || {};
  const comp = data?.companyAnalytics || {};
  const rec = data?.recruitmentAnalytics || {};
  const exam = data?.examinationAnalytics || {};
  const mon = data?.monitoring || {};
  const health = mon.systemHealth || {};
  const approvals = data?.pendingApprovals || [];

  const kpiCards = [
    {
      title: 'Total Candidates',
      value: s.totalCandidates ?? 0,
      meta: kpiMeta.candidates,
      icon: Users,
      color: 'var(--cp-primary)',
      to: '/super-admin/users',
    },
    {
      title: 'Total Companies',
      value: s.totalCompanies ?? 0,
      meta: kpiMeta.companies,
      icon: Building2,
      color: 'var(--cp-primary)',
      to: '/super-admin/companies',
    },
    {
      title: 'Active Jobs',
      value: s.activeJobs ?? 0,
      meta: kpiMeta.activeJobs,
      icon: Briefcase,
      color: 'var(--cp-primary)',
      to: '/super-admin/job-moderation',
    },
    {
      title: 'Pending Verifications',
      value: s.pendingVerifications ?? 0,
      meta: kpiMeta.pendingVerifications,
      icon: ShieldAlert,
      color: 'var(--cp-warning)',
      to: '/super-admin/companies',
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Global Filter Bar */}
      <div className="cp-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, padding: '12px 16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <Calendar size={16} color="var(--cp-primary)" />
          <span style={{ fontSize: 13, fontWeight: 600 }}>Date Range:</span>
          {DATE_RANGES.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setDateRange(r.id)}
              className={`cp-btn cp-btn-sm ${dateRange === r.id ? 'cp-btn-primary' : 'cp-btn-secondary'}`}
            >
              {r.label}
            </button>
          ))}
          {dateRange === 'custom' && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <input type="date" className="cp-input" value={customStart} onChange={(e) => setCustomStart(e.target.value)} style={{ padding: '4px 8px', fontSize: 12 }} />
              <span style={{ fontSize: 12 }}>to</span>
              <input type="date" className="cp-input" value={customEnd} onChange={(e) => setCustomEnd(e.target.value)} style={{ padding: '4px 8px', fontSize: 12 }} />
            </div>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: 12, color: 'var(--cp-text-muted)', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#10b981' }} />
            Live (15s sync)
          </span>
          <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => loadDashboard(true)} style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <RefreshCw size={14} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="cp-card" style={{ borderColor: '#fca5a5', background: '#fef2f2', color: '#991b1b', fontSize: 13 }}>
          {error}
        </div>
      )}

      {/* Top 4 KPI Cards */}
      <div className="cp-grid-4">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.title}
              className="cp-card"
              onClick={() => navigate(card.to)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === 'Enter' && navigate(card.to)}
              style={{ cursor: 'pointer', transition: 'transform 0.15s ease, box-shadow 0.15s ease' }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <span style={{ fontSize: 13, color: 'var(--cp-text-muted)', fontWeight: 600 }}>{card.title}</span>
                <Icon size={18} color={card.color} />
              </div>
              <div style={{ fontSize: 28, fontWeight: 700, marginBottom: 6 }}>
                {loading && !data ? '—' : card.value}
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <GrowthBadge growthPct={card.meta?.growthPct} />
                <ArrowRight size={14} color="var(--cp-text-muted)" />
              </div>
            </div>
          );
        })}
      </div>

      {/* 4 Advanced Analytics Sections */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16 }}>
        <div className="cp-card">
          <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 8, color: 'var(--cp-primary)' }}>Candidate Analytics</h3>
          <MetricRow label="Total Registered" value={cand.total} />
          <MetricRow label="New in Selected Range" value={cand.newRegistrations} />
          <MetricRow label="Verified Candidates" value={cand.verified} highlight="#059669" />
          <MetricRow label="Unverified Candidates" value={cand.unverified} highlight="#d97706" />
          <MetricRow label="Active / Inactive" value={`${cand.active ?? 0} / ${cand.inactive ?? 0}`} />
        </div>

        <div className="cp-card">
          <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 8, color: 'var(--cp-primary)' }}>Company Analytics</h3>
          <MetricRow label="Total Registered" value={comp.total} />
          <MetricRow label="Approved Companies" value={comp.approved} highlight="#059669" />
          <MetricRow label="Pending Approvals" value={comp.pending} highlight="#d97706" />
          <MetricRow label="Rejected Companies" value={comp.rejected} highlight="#dc2626" />
          <MetricRow label="Active / Inactive" value={`${comp.active ?? 0} / ${comp.inactive ?? 0}`} />
        </div>

        <div className="cp-card">
          <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 8, color: 'var(--cp-primary)' }}>Recruitment Analytics</h3>
          <MetricRow label="Total / Active Jobs" value={`${rec.totalJobs ?? 0} / ${rec.activeJobs ?? 0}`} />
          <MetricRow label="Closed / Expired" value={`${rec.closedJobs ?? 0} / ${rec.expiredJobs ?? 0}`} />
          <MetricRow label="Pending Job Approvals" value={rec.pendingApprovals} highlight="#d97706" />
          <MetricRow label="Total Applications" value={rec.totalApplications} />
          <MetricRow label="Shortlisted / Selected" value={`${rec.shortlisted ?? 0} / ${rec.selected ?? 0}`} highlight="#059669" />
        </div>

        <div className="cp-card">
          <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 8, color: 'var(--cp-primary)' }}>Examination Analytics</h3>
          <MetricRow label="Total Examinations" value={exam.totalExams} />
          <MetricRow label="Scheduled / Ongoing" value={`${exam.scheduled ?? 0} / ${exam.ongoing ?? 0}`} />
          <MetricRow label="Completed Exams" value={exam.completed} />
          <MetricRow label="Total Enrolled" value={exam.totalEnrolled} />
          <MetricRow label="Pass Rate" value={exam.passRate !== null && exam.passRate !== undefined ? `${exam.passRate}%` : 'N/A'} highlight="var(--cp-primary)" />
        </div>
      </div>

      {/* 6 Interactive Charts */}
      <DashboardCharts charts={data?.charts} granularity={granularity} onGranularityChange={setGranularity} />

      {/* Real-Time Platform Monitoring & Pending Approvals */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 16 }}>
        <div className="cp-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Server size={18} color="var(--cp-primary)" />
              <h2 style={{ fontSize: 16, fontWeight: 700, margin: 0 }}>Real-Time Platform Monitoring</h2>
            </div>
            <span className="cp-badge cp-badge-primary">{health.apiStatus || 'Operational'}</span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
            <div style={{ padding: 10, background: '#faf9fc', borderRadius: 8, border: '1px solid var(--cp-border)' }}>
              <div style={{ fontSize: 11, color: 'var(--cp-text-muted)' }}>Active Sessions</div>
              <div style={{ fontSize: 18, fontWeight: 700 }}>{mon.activeUsersCount ?? 0}</div>
            </div>
            <div style={{ padding: 10, background: '#faf9fc', borderRadius: 8, border: '1px solid var(--cp-border)' }}>
              <div style={{ fontSize: 11, color: 'var(--cp-text-muted)' }}>DB Connectivity</div>
              <div style={{ fontSize: 14, fontWeight: 700, color: '#059669' }}>{health.dbStatus || 'Connected'}</div>
            </div>
            <div style={{ padding: 10, background: '#faf9fc', borderRadius: 8, border: '1px solid var(--cp-border)' }}>
              <div style={{ fontSize: 11, color: 'var(--cp-text-muted)' }}>Memory / Uptime</div>
              <div style={{ fontSize: 13, fontWeight: 600 }}>{health.memoryUsedMb ?? 0} MB • {health.uptimeSeconds ?? 0}s</div>
            </div>
          </div>

          <div style={{ fontSize: 13 }}>
            <div style={{ fontWeight: 600, marginBottom: 6 }}>Recent Registrations</div>
            {(mon.recentRegistrations || []).length === 0 ? (
              <div style={{ color: 'var(--cp-text-muted)', fontSize: 12 }}>No recent registrations.</div>
            ) : (
              mon.recentRegistrations.map((r) => (
                <div key={r.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 0', borderBottom: '1px solid var(--cp-border)', fontSize: 12 }}>
                  <span><strong>{r.name}</strong> ({r.type})</span>
                  <span style={{ color: 'var(--cp-text-muted)' }}>{r.createdAt ? new Date(r.createdAt).toLocaleDateString() : '—'}</span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="cp-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <AlertTriangle size={18} color="var(--cp-warning)" />
              <h2 style={{ fontSize: 16, fontWeight: 700, margin: 0 }}>Pending Approvals & Alerts</h2>
            </div>
            <span className="cp-badge cp-badge-primary">{approvals.length} items</span>
          </div>

          {approvals.length === 0 ? (
            <div style={{ padding: 20, textAlign: 'center', color: 'var(--cp-text-muted)', fontSize: 13, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
              <CheckCircle2 size={22} color="#10b981" />
              <span>All caught up! No pending approvals or unresolved alerts.</span>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {approvals.slice(0, 6).map((item) => (
                <Link
                  key={item.id}
                  to={item.route}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '9px 12px',
                    borderRadius: 8,
                    border: '1px solid var(--cp-border)',
                    textDecoration: 'none',
                    color: 'var(--cp-text)',
                    background: '#faf9fc',
                  }}
                >
                  <div>
                    <div style={{ fontSize: 11, fontWeight: 700, color: item.priority === 'high' ? '#dc2626' : '#d97706', textTransform: 'uppercase' }}>
                      {item.type}
                    </div>
                    <div style={{ fontSize: 13, fontWeight: 600 }}>{item.title}</div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: 'var(--cp-text-muted)' }}>
                    <Clock size={12} />
                    <span>{item.createdAt ? new Date(item.createdAt).toLocaleDateString() : 'Now'}</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Smart Admin Quick Actions */}
      <div className="cp-card">
        <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 12 }}>Smart Admin Quick Actions</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))', gap: 10 }}>
          {QUICK_ACTIONS.map((qa) => {
            const Icon = qa.icon;
            return (
              <Link
                key={qa.label}
                to={qa.to}
                className="cp-btn cp-btn-secondary"
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-start', gap: 8, textDecoration: 'none', padding: '10px 12px', fontSize: 13 }}
              >
                <Icon size={16} color="var(--cp-primary)" />
                <span>{qa.label}</span>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Upgraded Recent Platform Audit Activity */}
      <DashboardAuditSection dateRange={dateRange} customStart={customStart} customEnd={customEnd} />
    </div>
  );
}
