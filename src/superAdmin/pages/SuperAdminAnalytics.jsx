import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BarChart3,
  RefreshCw,
  Download,
  Sparkles,
  Filter,
  RotateCcw,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  CheckCircle2,
  Info,
  Printer,
  ArrowUpRight,
} from 'lucide-react';
import { useSuperAdminAuth } from '../context/SuperAdminAuthContext';
import IsometricEngine from '../components/analytics/IsometricEngine';

const DATE_PRESETS = [
  { id: 'today', label: 'Today' },
  { id: 'yesterday', label: 'Yesterday' },
  { id: '7d', label: '7D' },
  { id: '30d', label: '30D' },
  { id: '90d', label: '90D' },
  { id: 'this_month', label: 'This Month' },
  { id: 'prev_month', label: 'Prev Month' },
  { id: 'this_quarter', label: 'This Quarter' },
  { id: 'this_year', label: 'This Year' },
  { id: 'custom', label: 'Custom' },
];

const DOMAIN_TABS = [
  { id: 'candidates', label: 'A. Candidates' },
  { id: 'companies', label: 'B. Companies' },
  { id: 'jobs', label: 'C. Jobs' },
  { id: 'applications', label: 'D. Applications' },
  { id: 'finance', label: 'F. Finance' },
  { id: 'advertisements', label: 'G. Ads' },
  { id: 'exams', label: 'H. Exams' },
  { id: 'security', label: 'I. Security & System' },
];

function MiniSparkline({ points = [] }) {
  if (!points || points.length < 2) return null;
  const max = Math.max(1, ...points);
  const w = 72;
  const h = 24;
  const step = w / (points.length - 1);
  const d = points
    .map((v, i) => `${i === 0 ? 'M' : 'L'} ${i * step} ${h - (v / max) * (h - 4) - 2}`)
    .join(' ');
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
      <path d={d} fill="none" stroke="#7c3aed" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function DistributionList({ items, emptyText = 'No records available.' }) {
  if (!items || items.length === 0) {
    return <div style={{ fontSize: 13, color: 'var(--cp-text-muted)', padding: '12px 0' }}>{emptyText}</div>;
  }
  const max = Math.max(1, ...items.map((i) => i.count || 0));
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {items.map((item) => (
        <div key={item.name}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 3 }}>
            <span style={{ fontWeight: 600 }}>{item.name}</span>
            <span style={{ color: 'var(--cp-text-muted)' }}>{item.count}</span>
          </div>
          <div style={{ height: 7, background: '#f1f5f9', borderRadius: 999, overflow: 'hidden' }}>
            <div style={{ width: `${Math.max(4, Math.round((item.count / max) * 100))}%`, height: '100%', background: '#7c3aed', borderRadius: 999 }} />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function SuperAdminAnalytics() {
  const { apiFetch } = useSuperAdminAuth();
  const navigate = useNavigate();

  const [range, setRange] = useState('30d');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [companyId, setCompanyId] = useState('all');
  const [jobCategory, setJobCategory] = useState('all');
  const [appStatus, setAppStatus] = useState('all');
  const [industry, setIndustry] = useState('all');
  const [location, setLocation] = useState('all');
  const [activeDomain, setActiveDomain] = useState('candidates');

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAnalytics = useCallback(
    async (forceRefresh = false) => {
      try {
        setError('');
        const params = new URLSearchParams({
          range,
          companyId,
          jobCategory,
          appStatus,
          industry,
          location,
        });
        if (range === 'custom') {
          if (customStart) params.set('startDate', customStart);
          if (customEnd) params.set('endDate', customEnd);
        }
        if (forceRefresh) params.set('refresh', 'true');
        const res = await apiFetch(`/api/super-admin/analytics?${params.toString()}`);
        setData(res);
      } catch (err) {
        setError(err?.message || 'Failed to load analytics.');
      } finally {
        setLoading(false);
      }
    },
    [apiFetch, range, customStart, customEnd, companyId, jobCategory, appStatus, industry, location]
  );

  useEffect(() => {
    loadAnalytics(false);
  }, [loadAnalytics]);

  const resetFilters = () => {
    setRange('30d');
    setCustomStart('');
    setCustomEnd('');
    setCompanyId('all');
    setJobCategory('all');
    setAppStatus('all');
    setIndustry('all');
    setLocation('all');
  };

  const exportCsv = (sectionName = 'platform-analytics') => {
    const kpis = data?.kpis || [];
    const rows = [
      ['JobNest Enterprise Analytics Report', sectionName, new Date().toISOString()],
      [],
      ['Metric', 'Value', 'In Selected Range', 'Growth %'],
      ...kpis.map((k) => [k.label, k.value, k.inRange, k.growthPct ?? 'N/A']),
    ];
    const csv = rows.map((r) => r.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `jobnest-${sectionName}-${range}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const kpis = data?.kpis || [];
  const dom = data?.domains || {};
  const opts = data?.filterOptions || {};
  const insights = data?.aiInsights || [];

  const formatKpiVal = (k) => {
    if (k.format === 'currency') return `₹${Number(k.value || 0).toLocaleString()}`;
    if (k.format === 'percent') return `${k.value ?? 0}%`;
    return Number(k.value || 0).toLocaleString();
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Header Section */}
      <div className="cp-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <BarChart3 size={20} color="var(--cp-primary)" />
            <h1 style={{ fontSize: 20, fontWeight: 700, margin: 0 }}>Platform Analytics &amp; Reports</h1>
          </div>
          <p style={{ fontSize: 13, color: 'var(--cp-text-muted)', margin: '4px 0 0' }}>
            Enterprise 3D Isometric Command Center • Last updated:{' '}
            {data?.meta?.generatedAt ? new Date(data.meta.generatedAt).toLocaleTimeString() : '—'}
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => loadAnalytics(true)} style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <RefreshCw size={14} />
            <span>Refresh</span>
          </button>
          <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => window.print()} style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <Printer size={14} />
            <span>Print / PDF</span>
          </button>
          <button type="button" className="cp-btn cp-btn-primary cp-btn-sm" onClick={() => exportCsv('executive-report')} style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <Download size={14} />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Centralized Filter System */}
      <div className="cp-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 700 }}>
            <Filter size={15} color="var(--cp-primary)" />
            <span>Centralized Analytics Filters</span>
          </div>
          <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={resetFilters} style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <RotateCcw size={13} />
            <span>Reset</span>
          </button>
        </div>

        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {DATE_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setRange(p.id)}
              className={`cp-btn cp-btn-sm ${range === p.id ? 'cp-btn-primary' : 'cp-btn-secondary'}`}
            >
              {p.label}
            </button>
          ))}
          {range === 'custom' && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <input type="date" className="cp-input" value={customStart} onChange={(e) => setCustomStart(e.target.value)} style={{ padding: '4px 8px', fontSize: 12 }} />
              <span style={{ fontSize: 12 }}>to</span>
              <input type="date" className="cp-input" value={customEnd} onChange={(e) => setCustomEnd(e.target.value)} style={{ padding: '4px 8px', fontSize: 12 }} />
            </div>
          )}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10 }}>
          <select className="cp-input" value={companyId} onChange={(e) => setCompanyId(e.target.value)}>
            <option value="all">All Companies</option>
            {(opts.companies || []).map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          <select className="cp-input" value={jobCategory} onChange={(e) => setJobCategory(e.target.value)}>
            <option value="all">All Job Categories</option>
            {(opts.jobCategories || []).map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
          <select className="cp-input" value={appStatus} onChange={(e) => setAppStatus(e.target.value)}>
            <option value="all">All Application Statuses</option>
            {['Applied', 'Reviewed', 'Shortlisted', 'Interview', 'Selected', 'Rejected'].map((st) => (
              <option key={st} value={st}>{st}</option>
            ))}
          </select>
          <select className="cp-input" value={industry} onChange={(e) => setIndustry(e.target.value)}>
            <option value="all">All Industries</option>
            {(opts.industries || []).map((ind) => (
              <option key={ind} value={ind}>{ind}</option>
            ))}
          </select>
          <select className="cp-input" value={location} onChange={(e) => setLocation(e.target.value)}>
            <option value="all">All Locations</option>
            {(opts.locations || []).map((loc) => (
              <option key={loc} value={loc}>{loc}</option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <div className="cp-card" style={{ borderColor: '#fca5a5', background: '#fef2f2', color: '#991b1b', fontSize: 13 }}>
          {error}
        </div>
      )}

      {/* 12 Executive KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 14 }}>
        {kpis.map((k) => (
          <div
            key={k.id}
            className="cp-card"
            title={k.tooltip}
            onClick={() => navigate(k.route)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === 'Enter' && navigate(k.route)}
            style={{ cursor: 'pointer', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 8 }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--cp-text-muted)' }}>{k.label}</span>
              <ArrowUpRight size={14} color="var(--cp-text-muted)" />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
              <div style={{ fontSize: 24, fontWeight: 800, color: '#0f172a' }}>
                {loading && !data ? '—' : formatKpiVal(k)}
              </div>
              <MiniSparkline points={k.sparkline} />
            </div>
            <div style={{ fontSize: 11, color: 'var(--cp-text-muted)', display: 'flex', alignItems: 'center', gap: 4 }}>
              {k.growthPct !== null && k.growthPct !== undefined ? (
                <span style={{ color: k.growthPct >= 0 ? '#059669' : '#dc2626', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 2 }}>
                  {k.growthPct >= 0 ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                  {k.growthPct >= 0 ? '+' : ''}{k.growthPct}% vs prev
                </span>
              ) : (
                <span>In range: {k.inRange}</span>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* 3D Isometric Visualization Engine */}
      <IsometricEngine isometric={data?.isometric} onExportCsv={exportCsv} />

      {/* Domain-Wise Analytics */}
      <div className="cp-card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <h2 style={{ fontSize: 17, fontWeight: 700, margin: 0 }}>Domain-Wise Analytics</h2>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {DOMAIN_TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveDomain(t.id)}
                className={`cp-btn cp-btn-sm ${activeDomain === t.id ? 'cp-btn-primary' : 'cp-btn-secondary'}`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {activeDomain === 'candidates' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16 }}>
            <div>
              <h4 style={{ fontSize: 14, fontWeight: 700, marginBottom: 8 }}>Candidate Overview</h4>
              <div style={{ fontSize: 13, display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div>Total: <strong>{dom.candidates?.total ?? 0}</strong></div>
                <div>Active / Inactive: <strong>{dom.candidates?.active ?? 0} / {dom.candidates?.inactive ?? 0}</strong></div>
                <div>With Resume: <strong>{dom.candidates?.withResume ?? 0}</strong></div>
              </div>
            </div>
            <div>
              <h4 style={{ fontSize: 14, fontWeight: 700, marginBottom: 8 }}>Top Locations</h4>
              <DistributionList items={dom.candidates?.byLocation} />
            </div>
            <div>
              <h4 style={{ fontSize: 14, fontWeight: 700, marginBottom: 8 }}>Top Skills</h4>
              <DistributionList items={dom.candidates?.bySkill} />
            </div>
          </div>
        )}

        {activeDomain === 'companies' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16 }}>
            <div>
              <h4 style={{ fontSize: 14, fontWeight: 700, marginBottom: 8 }}>Company Overview</h4>
              <div style={{ fontSize: 13, display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div>Total Registered: <strong>{dom.companies?.total ?? 0}</strong></div>
                <div>Verified: <strong>{dom.companies?.verified ?? 0}</strong></div>
                <div>Active: <strong>{dom.companies?.active ?? 0}</strong></div>
              </div>
            </div>
            <div>
              <h4 style={{ fontSize: 14, fontWeight: 700, marginBottom: 8 }}>Industry Distribution</h4>
              <DistributionList items={dom.companies?.byIndustry} />
            </div>
          </div>
        )}

        {activeDomain === 'jobs' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16 }}>
            <div>
              <h4 style={{ fontSize: 14, fontWeight: 700, marginBottom: 8 }}>Job Status Breakdown</h4>
              <div style={{ fontSize: 13, display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div>Total: <strong>{dom.jobs?.total ?? 0}</strong></div>
                <div>Active: <strong>{dom.jobs?.active ?? 0}</strong></div>
                <div>Pending Approval: <strong>{dom.jobs?.pending ?? 0}</strong></div>
                <div>Closed / Expired: <strong>{dom.jobs?.closed ?? 0} / {dom.jobs?.expired ?? 0}</strong></div>
              </div>
            </div>
            <div>
              <h4 style={{ fontSize: 14, fontWeight: 700, marginBottom: 8 }}>By Category</h4>
              <DistributionList items={dom.jobs?.byCategory} />
            </div>
            <div>
              <h4 style={{ fontSize: 14, fontWeight: 700, marginBottom: 8 }}>By Employment Type</h4>
              <DistributionList items={dom.jobs?.byType} />
            </div>
          </div>
        )}

        {activeDomain === 'applications' && (
          <div>
            <h4 style={{ fontSize: 14, fontWeight: 700, marginBottom: 8 }}>Application Status Distribution ({dom.applications?.total ?? 0} total)</h4>
            <DistributionList items={dom.applications?.byStatus} />
          </div>
        )}

        {activeDomain === 'finance' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16 }}>
            <div style={{ fontSize: 13, display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div>Total Revenue: <strong>₹{Number(dom.finance?.totalRevenue ?? 0).toLocaleString()}</strong></div>
              <div>Active Subscriptions: <strong>{dom.finance?.activeSubscriptions ?? 0}</strong></div>
              <div>Expired Subscriptions: <strong>{dom.finance?.expiredSubscriptions ?? 0}</strong></div>
            </div>
            <div>
              <h4 style={{ fontSize: 14, fontWeight: 700, marginBottom: 8 }}>By Plan</h4>
              <DistributionList items={dom.finance?.byPlan} />
            </div>
          </div>
        )}

        {activeDomain === 'advertisements' && (
          <div style={{ fontSize: 13, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
            <div>Total Ads: <strong>{dom.advertisements?.total ?? 0}</strong></div>
            <div>Active Ads: <strong>{dom.advertisements?.active ?? 0}</strong></div>
            <div>Impressions: <strong>{dom.advertisements?.impressions ?? 0}</strong></div>
            <div>Clicks: <strong>{dom.advertisements?.clicks ?? 0}</strong></div>
          </div>
        )}

        {activeDomain === 'exams' && (
          <div style={{ fontSize: 13, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
            <div>Total Exams: <strong>{dom.exams?.total ?? 0}</strong></div>
            <div>Enrolled Candidates: <strong>{dom.exams?.enrolled ?? 0}</strong></div>
            <div>Completed: <strong>{dom.exams?.completed ?? 0}</strong></div>
            <div>Pass Rate: <strong>{dom.exams?.passRate !== null && dom.exams?.passRate !== undefined ? `${dom.exams.passRate}%` : 'N/A'}</strong></div>
          </div>
        )}

        {activeDomain === 'security' && (
          <div style={{ fontSize: 13, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
            <div>Active Sessions: <strong>{dom.security?.activeSessions ?? 0}</strong></div>
            <div>Unresolved Alerts: <strong>{dom.security?.unresolvedAlerts ?? 0}</strong></div>
            <div>Audit Events: <strong>{dom.security?.auditEvents ?? 0}</strong></div>
            <div>Server Memory / Uptime: <strong>{dom.security?.memoryUsedMb ?? 0} MB • {dom.security?.uptimeSeconds ?? 0}s</strong></div>
          </div>
        )}
      </div>

      {/* AI-Powered Analytics Insights */}
      <div className="cp-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Sparkles size={18} color="var(--cp-primary)" />
          <h2 style={{ fontSize: 17, fontWeight: 700, margin: 0 }}>AI-Powered Analytics Insights</h2>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 12 }}>
          {insights.map((ins, i) => {
            const Icon = ins.type === 'alert' || ins.type === 'warning' ? AlertTriangle : ins.type === 'opportunity' ? CheckCircle2 : Info;
            const color = ins.type === 'alert' ? '#dc2626' : ins.type === 'warning' ? '#d97706' : '#059669';
            return (
              <div key={i} style={{ padding: 14, borderRadius: 10, border: '1px solid var(--cp-border)', background: '#faf9fc' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 14, fontWeight: 700, color }}>
                  <Icon size={16} />
                  <span>{ins.title}</span>
                </div>
                <p style={{ fontSize: 13, margin: '6px 0', color: '#0f172a' }}>{ins.detail}</p>
                <p style={{ fontSize: 12, margin: 0, color: 'var(--cp-text-muted)' }}>
                  <strong>Recommendation:</strong> {ins.recommendation}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
