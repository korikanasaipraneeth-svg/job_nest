import { useState } from 'react';
import { BarChart3, TrendingUp } from 'lucide-react';

function EmptyChart({ message = 'No data available for the selected range.' }) {
  return (
    <div style={{ height: 180, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--cp-text-muted)', fontSize: 13, background: '#faf9fc', borderRadius: 10, border: '1px dashed var(--cp-border)' }}>
      {message}
    </div>
  );
}

function SimpleLineChart({ data, valueKey = 'count', color = '#7c3aed', label = 'Count' }) {
  const [hoverIdx, setHoverIdx] = useState(null);
  if (!data || data.length === 0 || data.every((d) => (d[valueKey] || 0) === 0)) {
    return <EmptyChart />;
  }
  const w = 420;
  const h = 160;
  const pad = 24;
  const maxVal = Math.max(1, ...data.map((d) => d[valueKey] || 0));
  const stepX = data.length > 1 ? (w - pad * 2) / (data.length - 1) : 0;

  const pts = data.map((d, i) => {
    const x = pad + i * stepX;
    const y = h - pad - ((d[valueKey] || 0) / maxVal) * (h - pad * 2);
    return { x, y, ...d };
  });

  const pathD = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  const areaD = `${pathD} L ${pts[pts.length - 1].x} ${h - pad} L ${pts[0].x} ${h - pad} Z`;

  return (
    <div style={{ position: 'relative' }}>
      <svg viewBox={`0 0 ${w} ${h}`} style={{ width: '100%', height: 180, overflow: 'visible' }}>
        <defs>
          <linearGradient id={`grad-${valueKey}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.22" />
            <stop offset="100%" stopColor={color} stopOpacity="0.01" />
          </linearGradient>
        </defs>
        <path d={areaD} fill={`url(#grad-${valueKey})`} />
        <path d={pathD} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        {pts.map((p, i) => (
          <g key={i} onMouseEnter={() => setHoverIdx(i)} onMouseLeave={() => setHoverIdx(null)} style={{ cursor: 'pointer' }}>
            <circle cx={p.x} cy={p.y} r={hoverIdx === i ? 5 : 3} fill={color} stroke="#fff" strokeWidth="1.5" />
          </g>
        ))}
      </svg>
      {hoverIdx !== null && pts[hoverIdx] && (
        <div style={{ position: 'absolute', top: 6, right: 8, background: '#1e1b4b', color: '#fff', fontSize: 12, padding: '4px 10px', borderRadius: 6, pointerEvents: 'none' }}>
          {pts[hoverIdx].label}: <strong>{pts[hoverIdx][valueKey]}</strong> {label}
        </div>
      )}
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--cp-text-muted)', marginTop: 4 }}>
        <span>{data[0]?.label}</span>
        <span>{data[Math.floor(data.length / 2)]?.label}</span>
        <span>{data[data.length - 1]?.label}</span>
      </div>
    </div>
  );
}

function SimpleBarChart({ data, keys, colors, labels }) {
  const [hoverIdx, setHoverIdx] = useState(null);
  if (!data || data.length === 0 || data.every((d) => keys.every((k) => (d[k] || 0) === 0))) {
    return <EmptyChart />;
  }
  const maxVal = Math.max(1, ...data.map((d) => keys.reduce((sum, k) => sum + (d[k] || 0), 0)));

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6, height: 160, padding: '12px 4px 0', borderBottom: '1px solid var(--cp-border)' }}>
        {data.map((d, i) => {
          const total = keys.reduce((sum, k) => sum + (d[k] || 0), 0);
          const pct = Math.max(4, Math.round((total / maxVal) * 100));
          return (
            <div
              key={i}
              onMouseEnter={() => setHoverIdx(i)}
              onMouseLeave={() => setHoverIdx(null)}
              style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100%', justifyContent: 'flex-end', position: 'relative', cursor: 'pointer' }}
            >
              {hoverIdx === i && (
                <div style={{ position: 'absolute', bottom: '102%', background: '#1e1b4b', color: '#fff', fontSize: 11, padding: '4px 8px', borderRadius: 6, whiteSpace: 'nowrap', zIndex: 10 }}>
                  {d.label}: {keys.map((k, ki) => `${labels[ki]} ${d[k] || 0}`).join(' • ')}
                </div>
              )}
              <div style={{ width: '75%', maxWidth: 28, height: `${pct}%`, display: 'flex', flexDirection: 'column', borderRadius: '5px 5px 0 0', overflow: 'hidden' }}>
                {keys.map((k, ki) => {
                  const v = d[k] || 0;
                  const segPct = total > 0 ? (v / total) * 100 : 0;
                  return <div key={k} style={{ height: `${segPct}%`, background: colors[ki] }} />;
                })}
              </div>
            </div>
          );
        })}
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--cp-text-muted)', marginTop: 6 }}>
        <span>{data[0]?.label}</span>
        <span>{data[data.length - 1]?.label}</span>
      </div>
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 8, fontSize: 11, color: 'var(--cp-text-muted)' }}>
        {labels.map((lbl, idx) => (
          <span key={lbl} style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <span style={{ width: 8, height: 8, borderRadius: 2, background: colors[idx] }} />
            {lbl}
          </span>
        ))}
      </div>
    </div>
  );
}

export default function DashboardCharts({ charts, granularity, onGranularityChange }) {
  const c = charts || {};
  const funnel = c.recruitmentFunnel || [];
  const maxFunnel = Math.max(1, ...funnel.map((f) => f.count || 0));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <BarChart3 size={18} color="var(--cp-primary)" />
          <h2 style={{ fontSize: 17, fontWeight: 700, margin: 0 }}>Interactive Data Visualization</h2>
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          {['daily', 'weekly', 'monthly', 'yearly'].map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => onGranularityChange(g)}
              className={`cp-btn cp-btn-sm ${granularity === g ? 'cp-btn-primary' : 'cp-btn-secondary'}`}
              style={{ textTransform: 'capitalize' }}
            >
              {g}
            </button>
          ))}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16 }}>
        <div className="cp-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
            <span style={{ fontSize: 14, fontWeight: 700 }}>1. Candidate Registration Trends</span>
            <TrendingUp size={16} color="#7c3aed" />
          </div>
          <SimpleLineChart data={c.candidateTrends} valueKey="count" color="#7c3aed" label="Registrations" />
        </div>

        <div className="cp-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
            <span style={{ fontSize: 14, fontWeight: 700 }}>2. Company Growth</span>
            <TrendingUp size={16} color="#6d28d9" />
          </div>
          <SimpleLineChart data={c.companyGrowth} valueKey="cumulative" color="#6d28d9" label="Total Companies" />
        </div>

        <div className="cp-card">
          <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 10 }}>3. Job Posting Statistics</div>
          <SimpleBarChart
            data={c.jobPostingStats}
            keys={['active', 'closed', 'pending']}
            colors={['#7c3aed', '#94a3b8', '#f59e0b']}
            labels={['Active', 'Closed', 'Pending']}
          />
        </div>

        <div className="cp-card">
          <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 10 }}>4. Recruitment Funnel</div>
          {funnel.every((f) => f.count === 0) ? (
            <EmptyChart message="No application funnel data in this period." />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, paddingTop: 8 }}>
              {funnel.map((stage, idx) => {
                const pct = Math.round((stage.count / maxFunnel) * 100);
                const colors = ['#7c3aed', '#8b5cf6', '#a78bfa', '#10b981'];
                return (
                  <div key={stage.stage}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
                      <span style={{ fontWeight: 600 }}>{stage.stage}</span>
                      <span style={{ color: 'var(--cp-text-muted)' }}>{stage.count}</span>
                    </div>
                    <div style={{ height: 10, background: '#f1f5f9', borderRadius: 999, overflow: 'hidden' }}>
                      <div style={{ width: `${Math.max(4, pct)}%`, height: '100%', background: colors[idx % colors.length], borderRadius: 999 }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="cp-card">
          <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 10 }}>5. Examination Performance</div>
          <SimpleBarChart
            data={c.examPerformance}
            keys={['count']}
            colors={['#7c3aed']}
            labels={['Candidates']}
          />
        </div>

        <div className="cp-card">
          <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 10 }}>6. Platform Activity</div>
          <SimpleBarChart
            data={c.platformActivity}
            keys={['registrations', 'jobs', 'applications', 'auditEvents']}
            colors={['#7c3aed', '#0ea5e9', '#10b981', '#f59e0b']}
            labels={['Registrations', 'Jobs', 'Applications', 'Audit']}
          />
        </div>
      </div>
    </div>
  );
}
