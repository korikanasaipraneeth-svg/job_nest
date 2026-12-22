import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  Award,
  BarChart3,
  Briefcase,
  CalendarClock,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  Filter,
  Lightbulb,
  RefreshCw,
  Search,
  TrendingUp,
  UserCheck,
  Users,
} from 'lucide-react';
import { useCompanyAuth } from '../context/CompanyAuthContext';

export default function CompanyAnalytics() {
  const { apiFetch } = useCompanyAuth();
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filters
  const [range, setRange] = useState('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [department, setDepartment] = useState('All');
  const [status, setStatus] = useState('All');
  const [search, setSearch] = useState('');

  // Table sorting & pagination
  const [sortBy, setSortBy] = useState('applications');
  const [sortDir, setSortDir] = useState('desc');
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      params.set('range', range);
      if (range === 'custom' && fromDate) params.set('fromDate', fromDate);
      if (range === 'custom' && toDate) params.set('toDate', toDate);
      if (department !== 'All') params.set('department', department);
      if (status !== 'All') params.set('status', status);
      if (search) params.set('search', search);

      const res = await apiFetch(`/api/company/analytics?${params.toString()}`);
      setData(res);
    } catch (err) {
      setError(err?.message || 'Failed to load job analytics.');
    } finally {
      setLoading(false);
    }
  }, [apiFetch, range, fromDate, toDate, department, status, search]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const resetFilters = () => {
    setRange('all');
    setFromDate('');
    setToDate('');
    setDepartment('All');
    setStatus('All');
    setSearch('');
    setPage(1);
  };

  const exportCSV = () => {
    if (!data?.jobPerformance) return;
    const headers = ['Job Title', 'Department', 'Location', 'Type', 'Applications', 'Shortlisted', 'Interviews', 'Offers', 'Hired', 'Conversion', 'Status', 'Published'];
    const rows = data.jobPerformance.map((j) => [
      `"${(j.title || '').replace(/"/g, '""')}"`,
      j.department,
      `"${(j.location || '').replace(/"/g, '""')}"`,
      j.employmentType,
      j.applications,
      j.shortlisted,
      j.interviews,
      j.offers,
      j.hired,
      j.conversionRate,
      j.status,
      j.postedAt,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `jobnest-analytics-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const kpis = data?.kpis || {
    totalJobs: 0,
    activeJobs: 0,
    totalApplications: 0,
    newApplications: 0,
    shortlisted: 0,
    interviewsScheduled: 0,
    offersReleased: 0,
    hiredCandidates: 0,
    conversionRate: '0%',
    avgTimeToHireDays: 0,
  };

  const kpiCards = [
    { label: 'Total Jobs Published', value: kpis.totalJobs, icon: Briefcase, color: '#6A00C7' },
    { label: 'Active Job Openings', value: kpis.activeJobs, icon: CheckCircle2, color: '#16A34A' },
    { label: 'Total Applications', value: kpis.totalApplications, icon: Users, color: '#2563EB' },
    { label: 'New Applications', value: kpis.newApplications, icon: Activity, color: '#7C3AED' },
    { label: 'Shortlisted Candidates', value: kpis.shortlisted, icon: UserCheck, color: '#0D9488' },
    { label: 'Interviews Scheduled', value: kpis.interviewsScheduled, icon: CalendarClock, color: '#D97706' },
    { label: 'Offers Released', value: kpis.offersReleased, icon: Award, color: '#6A00C7' },
    { label: 'Hired Candidates', value: kpis.hiredCandidates, icon: CheckCircle2, color: '#16A34A' },
    { label: 'Application Conversion', value: kpis.conversionRate, icon: TrendingUp, color: '#7C3AED' },
    { label: 'Avg Time to Hire', value: `${kpis.avgTimeToHireDays}d`, icon: Clock, color: '#686779' },
  ];

  const sortedJobs = useMemo(() => {
    const list = [...(data?.jobPerformance || [])];
    list.sort((a, b) => {
      const va = a[sortBy] ?? 0;
      const vb = b[sortBy] ?? 0;
      if (va < vb) return sortDir === 'asc' ? -1 : 1;
      if (va > vb) return sortDir === 'asc' ? 1 : -1;
      return 0;
    });
    return list;
  }, [data?.jobPerformance, sortBy, sortDir]);

  const totalPages = Math.max(1, Math.ceil(sortedJobs.length / pageSize));
  const pagedJobs = sortedJobs.slice((page - 1) * pageSize, page * pageSize);

  const deptOptions = useMemo(() => {
    const set = new Set((data?.departments || []).map((d) => d.department));
    return ['All', ...Array.from(set)];
  }, [data?.departments]);

  const maxTrend = Math.max(1, ...(data?.applicationTrends || []).map((t) => t.count));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <div style={{ fontSize: 12, color: 'var(--cp-text-muted)', marginBottom: 4 }}>
            Employer / <span style={{ color: 'var(--cp-primary)', fontWeight: 600 }}>Job Analytics</span>
          </div>
          <h1 style={{ fontSize: 22, fontWeight: 800, margin: 0 }}>Job Analytics</h1>
          <p style={{ fontSize: 13.5, color: 'var(--cp-text-muted)', margin: '4px 0 0' }}>
            Real-time recruitment intelligence, funnel conversion, and job-wise performance.
            {data?.lastUpdated && ` • Updated ${new Date(data.lastUpdated).toLocaleTimeString()}`}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button type="button" className="cp-btn cp-btn-secondary" onClick={loadAnalytics} disabled={loading}>
            <RefreshCw size={15} /> Refresh Analytics
          </button>
          <button type="button" className="cp-btn cp-btn-primary" onClick={exportCSV} disabled={!data?.jobPerformance?.length}>
            <Download size={15} /> Export Report
          </button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="cp-card" style={{ padding: 14 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 600, color: 'var(--cp-text-muted)' }}>
            <Filter size={15} /> Filters:
          </div>
          <select className="cp-select" style={{ width: 150 }} value={range} onChange={(e) => setRange(e.target.value)}>
            <option value="all">All Time</option>
            <option value="today">Today</option>
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
            <option value="90d">Last 90 Days</option>
            <option value="year">This Year</option>
            <option value="custom">Custom Range</option>
          </select>
          {range === 'custom' && (
            <>
              <input type="date" className="cp-input" style={{ width: 145 }} value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
              <input type="date" className="cp-input" style={{ width: 145 }} value={toDate} onChange={(e) => setToDate(e.target.value)} />
            </>
          )}
          <select className="cp-select" style={{ width: 155 }} value={department} onChange={(e) => setDepartment(e.target.value)}>
            {deptOptions.map((d) => <option key={d} value={d}>{d === 'All' ? 'All Departments' : d}</option>)}
          </select>
          <select className="cp-select" style={{ width: 140 }} value={status} onChange={(e) => setStatus(e.target.value)}>
            {['All', 'Active', 'Draft', 'Paused', 'Closed'].map((s) => <option key={s} value={s}>{s === 'All' ? 'All Statuses' : s}</option>)}
          </select>
          <div style={{ position: 'relative', flex: 1, minWidth: 180 }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: 12, color: 'var(--cp-text-muted)' }} />
            <input className="cp-input" style={{ paddingLeft: 32 }} placeholder="Search job title..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={resetFilters}>Reset Filters</button>
        </div>
      </div>

      {error && (
        <div className="cp-card" style={{ borderColor: '#FCA5A5', background: '#FEF2F2', color: '#991B1B', fontSize: 14 }}>
          {error}
        </div>
      )}

      {/* Section 1: 10 KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))', gap: 14 }}>
        {kpiCards.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className="cp-card" style={{ padding: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: 12, color: 'var(--cp-text-muted)', fontWeight: 600 }}>{c.label}</div>
                <div style={{ fontSize: 24, fontWeight: 800, marginTop: 4 }}>{loading ? '—' : c.value}</div>
              </div>
              <div style={{ width: 38, height: 38, borderRadius: 10, background: 'var(--cp-bg)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: c.color }}>
                <Icon size={18} />
              </div>
            </div>
          );
        })}
      </div>

      {/* Section 2: Application Trends & Recruitment Funnel */}
      <div className="cp-grid-2">
        <div className="cp-card">
          <h3 style={{ fontSize: 15.5, fontWeight: 700, margin: '0 0 14px', display: 'flex', alignItems: 'center', gap: 8 }}>
            <TrendingUp size={17} color="var(--cp-primary)" /> Application Trends
          </h3>
          {!data?.applicationTrends?.length ? (
            <div style={{ padding: 32, textAlign: 'center', color: 'var(--cp-text-muted)', fontSize: 13 }}>No application trend data for selected period.</div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8, height: 180, paddingTop: 12 }}>
              {data.applicationTrends.slice(-14).map((t) => (
                <div key={t.date} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                  <span style={{ fontSize: 11, fontWeight: 700 }}>{t.count}</span>
                  <div
                    title={`${t.date}: ${t.count} applications`}
                    style={{
                      width: '100%',
                      maxWidth: 28,
                      height: `${Math.max(12, Math.round((t.count / maxTrend) * 120))}px`,
                      background: 'linear-gradient(180deg, var(--cp-primary), var(--cp-secondary))',
                      borderRadius: '6px 6px 2px 2px',
                    }}
                  />
                  <span style={{ fontSize: 10, color: 'var(--cp-text-muted)' }}>{t.date.slice(5)}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="cp-card">
          <h3 style={{ fontSize: 15.5, fontWeight: 700, margin: '0 0 14px', display: 'flex', alignItems: 'center', gap: 8 }}>
            <BarChart3 size={17} color="var(--cp-primary)" /> Recruitment Funnel
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {(data?.funnel || []).map((f) => (
              <div key={f.stage}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, marginBottom: 3 }}>
                  <span style={{ fontWeight: 600 }}>{f.stage}</span>
                  <span style={{ color: 'var(--cp-text-muted)' }}><strong>{f.count}</strong> ({f.pct}%)</span>
                </div>
                <div style={{ height: 8, background: 'var(--cp-bg)', borderRadius: 999, overflow: 'hidden' }}>
                  <div style={{ width: `${f.pct}%`, height: '100%', background: 'var(--cp-primary)', borderRadius: 999 }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Section 3: Job-Wise Performance Table */}
      <div className="cp-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <h3 style={{ fontSize: 16, fontWeight: 700, margin: 0 }}>Job-Wise Performance</h3>
          <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => navigate('/company/jobs')}>Manage Jobs</button>
        </div>
        <div className="cp-table-wrap">
          <table className="cp-table">
            <thead>
              <tr>
                <th onClick={() => { setSortBy('title'); setSortDir((d) => (d === 'asc' ? 'desc' : 'asc')); }} style={{ cursor: 'pointer' }}>Job Title</th>
                <th>Department</th>
                <th>Location</th>
                <th>Type</th>
                <th onClick={() => { setSortBy('applications'); setSortDir((d) => (d === 'asc' ? 'desc' : 'asc')); }} style={{ cursor: 'pointer' }}>Applications</th>
                <th>Shortlisted</th>
                <th>Interviews</th>
                <th>Offers</th>
                <th>Hired</th>
                <th>Conversion</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {pagedJobs.length === 0 ? (
                <tr><td colSpan={12} style={{ textAlign: 'center', padding: 28, color: 'var(--cp-text-muted)' }}>No job performance data available.</td></tr>
              ) : (
                pagedJobs.map((j) => (
                  <tr key={j.id}>
                    <td style={{ fontWeight: 600 }}>{j.title}</td>
                    <td>{j.department}</td>
                    <td>{j.location}</td>
                    <td>{j.employmentType}</td>
                    <td><strong>{j.applications}</strong></td>
                    <td>{j.shortlisted}</td>
                    <td>{j.interviews}</td>
                    <td>{j.offers}</td>
                    <td>{j.hired}</td>
                    <td>{j.conversionRate}</td>
                    <td><span className="cp-badge cp-badge-info">{j.status}</span></td>
                    <td>
                      <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => navigate('/company/jobs')}>
                        <Eye size={13} /> View
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {totalPages > 1 && (
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 12, fontSize: 13 }}>
            <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</button>
            <span style={{ display: 'flex', alignItems: 'center' }}>Page {page} of {totalPages}</span>
            <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>Next</button>
          </div>
        )}
      </div>

      {/* Section 4: Sources & Department-Wise */}
      <div className="cp-grid-2">
        <div className="cp-card">
          <h3 style={{ fontSize: 15.5, fontWeight: 700, margin: '0 0 12px' }}>Source of Applications</h3>
          {!data?.sources?.length ? (
            <p style={{ fontSize: 13, color: 'var(--cp-text-muted)' }}>No source data recorded yet.</p>
          ) : (
            data.sources.map((s) => (
              <div key={s.name} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--cp-border)', fontSize: 13.5 }}>
                <span>{s.name}</span>
                <strong>{s.count}</strong>
              </div>
            ))
          )}
        </div>

        <div className="cp-card">
          <h3 style={{ fontSize: 15.5, fontWeight: 700, margin: '0 0 12px' }}>Department-Wise Recruitment</h3>
          {!data?.departments?.length ? (
            <p style={{ fontSize: 13, color: 'var(--cp-text-muted)' }}>No department data available.</p>
          ) : (
            data.departments.map((d) => (
              <div key={d.department} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--cp-border)', fontSize: 13.5 }}>
                <span><strong>{d.department}</strong> ({d.openings} openings)</span>
                <span style={{ color: 'var(--cp-text-muted)' }}>{d.applications} apps • {d.shortlisted} shortlisted • {d.hired} hired</span>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Section 5 & 6: Insights & Recent Activity */}
      <div className="cp-grid-2">
        <div className="cp-card">
          <h3 style={{ fontSize: 15.5, fontWeight: 700, margin: '0 0 12px', display: 'flex', alignItems: 'center', gap: 8 }}>
            <Lightbulb size={17} color="#D97706" /> Recruitment Insights
          </h3>
          {!data?.insights?.length ? (
            <p style={{ fontSize: 13, color: 'var(--cp-text-muted)' }}>Insights will appear as recruitment activity grows.</p>
          ) : (
            <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13.5, display: 'flex', flexDirection: 'column', gap: 8 }}>
              {data.insights.map((ins, i) => <li key={i}>{ins}</li>)}
            </ul>
          )}
        </div>

        <div className="cp-card">
          <h3 style={{ fontSize: 15.5, fontWeight: 700, margin: '0 0 12px' }}>Recent Recruitment Activity</h3>
          {!data?.recentActivity?.length ? (
            <p style={{ fontSize: 13, color: 'var(--cp-text-muted)' }}>No recent recruitment events.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {data.recentActivity.slice(0, 6).map((a) => (
                <div key={a.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, padding: '6px 10px', background: 'var(--cp-bg)', borderRadius: 8 }}>
                  <span>{a.description}</span>
                  <span style={{ color: 'var(--cp-text-muted)', fontSize: 11.5 }}>{new Date(a.timestamp).toLocaleDateString()}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
