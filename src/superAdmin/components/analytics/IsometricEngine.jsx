import { useState } from 'react';
import { Box, Maximize2, Minimize2, Download } from 'lucide-react';

function shadeHex(hex, percent) {
  const num = parseInt(hex.replace('#', ''), 16);
  const amt = Math.round(2.55 * percent);
  const R = Math.min(255, Math.max(0, (num >> 16) + amt));
  const G = Math.min(255, Math.max(0, ((num >> 8) & 0x00ff) + amt));
  const B = Math.min(255, Math.max(0, (num & 0x0000ff) + amt));
  return `#${(0x1000000 + R * 0x10000 + G * 0x100 + B).toString(16).slice(1)}`;
}

function IsometricBarChart({ items, title, subtitle }) {
  const [hoverIdx, setHoverIdx] = useState(null);
  const data = items || [];
  const maxVal = Math.max(1, ...data.map((d) => Number(d.value) || 0));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div>
        <div style={{ fontSize: 15, fontWeight: 700, color: '#0f172a' }}>{title}</div>
        {subtitle && <div style={{ fontSize: 12, color: 'var(--cp-text-muted)' }}>{subtitle}</div>}
      </div>

      {data.length === 0 ? (
        <div style={{ height: 220, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--cp-text-muted)', fontSize: 13 }}>
          No data available for this visualization.
        </div>
      ) : (
        <div style={{ position: 'relative', background: 'linear-gradient(180deg, #f8fafc 0%, #f1f5f9 100%)', borderRadius: 12, padding: '18px 12px 12px', border: '1px solid var(--cp-border)' }}>
          <svg viewBox="0 0 560 230" style={{ width: '100%', height: 220, overflow: 'visible' }}>
            {/* Isometric grid floor */}
            <ellipse cx="280" cy="195" rx="230" ry="26" fill="rgba(124, 58, 237, 0.06)" />
            {data.map((item, idx) => {
              const val = Number(item.value) || 0;
              const barH = Math.max(14, Math.round((val / maxVal) * 125));
              const spacing = 500 / Math.max(1, data.length);
              const cx = 55 + idx * spacing + spacing / 2 - 20;
              const baseY = 185;
              const topY = baseY - barH;
              const w = 24; // half-width
              const d = 12; // isometric depth
              const color = item.color || '#7c3aed';
              const isHover = hoverIdx === idx;
              const lift = isHover ? -6 : 0;

              const topFace = `${cx},${topY - d + lift} ${cx + w},${topY + lift} ${cx},${topY + d + lift} ${cx - w},${topY + lift}`;
              const leftFace = `${cx - w},${topY + lift} ${cx},${topY + d + lift} ${cx},${baseY + d + lift} ${cx - w},${baseY + lift}`;
              const rightFace = `${cx},${topY + d + lift} ${cx + w},${topY + lift} ${cx + w},${baseY + lift} ${cx},${baseY + d + lift}`;

              return (
                <g
                  key={item.label}
                  onMouseEnter={() => setHoverIdx(idx)}
                  onMouseLeave={() => setHoverIdx(null)}
                  style={{ cursor: 'pointer', transition: 'transform 0.2s ease' }}
                >
                  {/* Shadow */}
                  <polygon points={`${cx - w},${baseY + 4} ${cx},${baseY + d + 6} ${cx + w},${baseY + 4} ${cx},${baseY - d + 4}`} fill="rgba(15, 23, 42, 0.12)" />
                  {/* Left face */}
                  <polygon points={leftFace} fill={shadeHex(color, -12)} />
                  {/* Right face */}
                  <polygon points={rightFace} fill={shadeHex(color, -26)} />
                  {/* Top face */}
                  <polygon points={topFace} fill={shadeHex(color, 14)} stroke="#fff" strokeWidth="0.8" />
                  {/* Value label */}
                  <text x={cx} y={topY - d - 8 + lift} textAnchor="middle" fontSize="12" fontWeight="700" fill="#0f172a">
                    {val.toLocaleString()}
                  </text>
                  {/* Axis label */}
                  <text x={cx} y={baseY + d + 20} textAnchor="middle" fontSize="11" fontWeight="600" fill="#475569">
                    {item.label}
                  </text>
                </g>
              );
            })}
          </svg>
          {hoverIdx !== null && data[hoverIdx] && (
            <div style={{ position: 'absolute', top: 10, right: 12, background: '#0f172a', color: '#fff', fontSize: 12, padding: '5px 10px', borderRadius: 8 }}>
              {data[hoverIdx].label}: <strong>{Number(data[hoverIdx].value || 0).toLocaleString()}</strong>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function IsometricEngine({ isometric, onExportCsv }) {
  const [activeTab, setActiveTab] = useState('overview');
  const [fullscreen, setFullscreen] = useState(false);
  const iso = isometric || {};

  const tabs = [
    { id: 'overview', label: '1. Platform Overview' },
    { id: 'funnel', label: '2. Recruitment Funnel' },
    { id: 'company', label: '3. Company Performance' },
    { id: 'revenue', label: '4. Revenue Analytics' },
    { id: 'candidate', label: '5. Candidate Activity' },
  ];

  const wrapperStyle = fullscreen
    ? { position: 'fixed', inset: 16, zIndex: 120, background: '#fff', borderRadius: 16, padding: 24, boxShadow: '0 25px 50px rgba(15,23,42,0.25)', overflowY: 'auto' }
    : {};

  return (
    <div className="cp-card" style={{ display: 'flex', flexDirection: 'column', gap: 16, ...wrapperStyle }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Box size={19} color="var(--cp-primary)" />
          <h2 style={{ fontSize: 17, fontWeight: 700, margin: 0 }}>3D Isometric Visualization Engine</h2>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => onExportCsv?.(activeTab)} style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <Download size={14} />
            <span>CSV</span>
          </button>
          <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => setFullscreen((f) => !f)} aria-label="Toggle fullscreen">
            {fullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
          </button>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id)}
            className={`cp-btn cp-btn-sm ${activeTab === t.id ? 'cp-btn-primary' : 'cp-btn-secondary'}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {activeTab === 'overview' && (
        <IsometricBarChart
          items={iso.platformOverview}
          title="3D Isometric Platform Overview"
          subtitle="Cross-domain volume across Candidates, Companies, Jobs, Applications, Interviews, and Placements"
        />
      )}

      {activeTab === 'funnel' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div>
            <div style={{ fontSize: 15, fontWeight: 700, color: '#0f172a' }}>3D Isometric Recruitment Funnel</div>
            <div style={{ fontSize: 12, color: 'var(--cp-text-muted)' }}>Stage-by-stage conversion and drop-off percentages</div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 10 }}>
            {(iso.recruitmentFunnel || []).map((st, idx) => (
              <div
                key={st.stage}
                style={{
                  background: 'linear-gradient(135deg, #ffffff 0%, #f5f3ff 100%)',
                  border: '1px solid #ddd6fe',
                  borderRadius: 10,
                  padding: 12,
                  boxShadow: '4px 4px 0px #ede9fe',
                }}
              >
                <div style={{ fontSize: 11, fontWeight: 700, color: '#6d28d9' }}>STAGE {idx + 1}</div>
                <div style={{ fontSize: 13, fontWeight: 700, marginTop: 2 }}>{st.stage}</div>
                <div style={{ fontSize: 22, fontWeight: 800, color: '#0f172a', margin: '4px 0' }}>{st.count}</div>
                {st.convPct !== null && (
                  <div style={{ fontSize: 11, color: '#059669' }}>
                    Conv: {st.convPct}% • Drop: {st.dropPct}%
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'company' && (
        <IsometricBarChart
          items={iso.companyPerformance}
          title="3D Isometric Company Performance"
          subtitle="Registered, Active, Verified companies vs Jobs Posted and Hires"
        />
      )}

      {activeTab === 'revenue' && (
        <IsometricBarChart
          items={iso.revenueAnalytics}
          title="3D Isometric Revenue Analytics"
          subtitle="Total Revenue, Active Subscriptions, MRR, and ARR estimates"
        />
      )}

      {activeTab === 'candidate' && (
        <IsometricBarChart
          items={iso.candidateActivity}
          title="3D Isometric Candidate Activity"
          subtitle="New registrations, active profiles, verified accounts, resumes, applications, and interviews"
        />
      )}
    </div>
  );
}
