import { SlidersHorizontal, Sparkles, X } from 'lucide-react';

const RECENCY_OPTIONS = [
  { value: '', label: 'Any Time' },
  { value: '1', label: 'Last 1 Day (24h)' },
  { value: '3', label: 'Last 3 Days' },
  { value: '7', label: 'Last 7 Days' },
  { value: '30', label: 'Last 30 Days' },
  { value: '90', label: 'Last 90 Days' },
  { value: '180', label: 'Last 6 Months' },
  { value: '365', label: 'Last 1 Year' },
];

const RECENCY_FIELD_OPTIONS = [
  { value: 'lastActiveAt', label: 'Active / Logged In' },
  { value: 'profileUpdatedAt', label: 'Profile Updated' },
  { value: 'registeredAt', label: 'New Registration' },
];

const NOTICE_OPTIONS = ['All', 'Immediate', '15 Days', '30 Days', '60 Days', '90 Days'];

export default function SourcingFilterBar({
  open,
  onToggle,
  jdText,
  onJdChange,
  jdInsights,
  mustHaveSkills,
  onMustHaveChange,
  niceToHaveSkills,
  onNiceToHaveChange,
  locationFilter,
  onLocationChange,
  noticePeriod,
  onNoticeChange,
  recencyDays,
  onRecencyDaysChange,
  recencyField,
  onRecencyFieldChange,
  includeInactive,
  onIncludeInactiveChange,
  dormantCount = 0,
  onApplyJd,
  onClearAdvanced,
}) {
  const activeCount = [
    jdText.trim(),
    mustHaveSkills.trim(),
    niceToHaveSkills.trim(),
    locationFilter.trim(),
    noticePeriod !== 'All' ? noticePeriod : '',
    recencyDays,
    includeInactive ? '1' : '',
  ].filter(Boolean).length;

  return (
    <div style={{ marginBottom: 14 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
        <button
          type="button"
          className={`cp-btn cp-btn-sm ${open || activeCount > 0 ? 'cp-btn-primary' : 'cp-btn-secondary'}`}
          onClick={onToggle}
          aria-expanded={open}
        >
          <SlidersHorizontal size={14} />
          <span>Advanced Sourcing {activeCount > 0 ? `(${activeCount})` : ''}</span>
        </button>

        <span style={{ fontSize: 12, color: 'var(--cp-text-muted)' }}>
          Boolean search supported: <code>React AND Node NOT Intern</code>, <code>&quot;full stack&quot; OR Java</code>
        </span>
      </div>

      {open && (
        <div
          style={{
            marginTop: 12,
            padding: 16,
            background: 'var(--cp-bg)',
            border: '1px solid var(--cp-border)',
            borderRadius: 'var(--cp-radius)',
            display: 'flex',
            flexDirection: 'column',
            gap: 14,
          }}
        >
          {/* AI JD-to-Candidate Search */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6, gap: 8 }}>
              <label className="cp-label" style={{ margin: 0, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <Sparkles size={14} color="var(--cp-primary)" /> Search by Job Description (AI Match)
              </label>
              {jdText && (
                <button
                  type="button"
                  className="cp-btn cp-btn-secondary cp-btn-sm"
                  onClick={() => onJdChange('')}
                >
                  <X size={12} /> Clear JD
                </button>
              )}
            </div>
            <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start', flexWrap: 'wrap' }}>
              <textarea
                className="cp-textarea"
                rows={2}
                style={{ flex: 1, minWidth: 260, background: 'var(--cp-card)' }}
                placeholder="Paste a Job Description to auto-extract skills & locations and rank matching candidates..."
                value={jdText}
                onChange={(e) => onJdChange(e.target.value)}
              />
              <button type="button" className="cp-btn cp-btn-primary" onClick={onApplyJd}>
                <Sparkles size={14} /> Match JD
              </button>
            </div>
            {jdInsights && (jdInsights.extractedSkills?.length > 0 || jdInsights.extractedLocations?.length > 0) && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8, alignItems: 'center' }}>
                <span style={{ fontSize: 12, color: 'var(--cp-text-muted)', fontWeight: 600 }}>Detected:</span>
                {(jdInsights.extractedSkills || []).map((sk) => (
                  <span key={sk} className="cp-badge cp-badge-purple">{sk}</span>
                ))}
                {(jdInsights.extractedLocations || []).map((loc) => (
                  <span key={loc} className="cp-badge cp-badge-info">{loc}</span>
                ))}
              </div>
            )}
          </div>

          {/* Structured Skillset & Recency Grid */}
          <div className="cp-grid-3" style={{ gap: 12 }}>
            <div>
              <label className="cp-label">Must-Have Skills (all required)</label>
              <input
                className="cp-input"
                placeholder="e.g. React, PostgreSQL"
                value={mustHaveSkills}
                onChange={(e) => onMustHaveChange(e.target.value)}
              />
            </div>
            <div>
              <label className="cp-label">Nice-to-Have Skills (bonus)</label>
              <input
                className="cp-input"
                placeholder="e.g. Docker, AWS"
                value={niceToHaveSkills}
                onChange={(e) => onNiceToHaveChange(e.target.value)}
              />
            </div>
            <div>
              <label className="cp-label">Location</label>
              <input
                className="cp-input"
                placeholder="e.g. Bengaluru, Remote"
                value={locationFilter}
                onChange={(e) => onLocationChange(e.target.value)}
              />
            </div>
            <div>
              <label className="cp-label">Activity Type</label>
              <select className="cp-select" value={recencyField} onChange={(e) => onRecencyFieldChange(e.target.value)}>
                {RECENCY_FIELD_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="cp-label">Recency Window</label>
              <select className="cp-select" value={recencyDays} onChange={(e) => onRecencyDaysChange(e.target.value)}>
                {RECENCY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="cp-label">Notice Period</label>
              <select className="cp-select" value={noticePeriod} onChange={(e) => onNoticeChange(e.target.value)}>
                {NOTICE_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>{opt === 'All' ? 'Any Notice Period' : opt}</option>
                ))}
              </select>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, paddingTop: 4 }}>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'var(--cp-text)', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={includeInactive}
                onChange={(e) => onIncludeInactiveChange(e.target.checked)}
              />
              <span>Include inactive / dormant profiles (&gt;1 yr no change){dormantCount > 0 ? ` (${dormantCount})` : ''}</span>
            </label>
            <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={onClearAdvanced}>
              Reset Sourcing Filters
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
