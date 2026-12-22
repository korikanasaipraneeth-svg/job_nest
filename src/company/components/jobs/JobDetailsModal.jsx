import { Edit3, Users, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function JobDetailsModal({ job, onClose, onEdit, onStatusChange }) {
  const navigate = useNavigate();
  if (!job) return null;

  const convRate = job.views > 0 ? `${Math.round(((job.totalApplications || 0) / job.views) * 100)}%` : '—';

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(23, 21, 43, 0.5)',
        zIndex: 70,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      }}
    >
      <div
        className="cp-card"
        style={{
          width: '100%',
          maxWidth: 900,
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          padding: 0,
          overflow: 'hidden',
          borderRadius: 16,
        }}
      >
        {/* Header */}
        <div style={{ padding: '18px 24px', borderBottom: '1px solid var(--cp-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
          <div>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              <span className="cp-badge cp-badge-purple">{job.jobCode || job.id.slice(0, 8)}</span>
              <span className="cp-badge cp-badge-info">{job.status || 'Active'}</span>
              {job.isExpiringSoon && <span className="cp-badge cp-badge-warning">Expiring Soon</span>}
            </div>
            <h2 style={{ fontSize: 20, fontWeight: 800, margin: '8px 0 4px' }}>{job.title}</h2>
            <div style={{ fontSize: 13, color: 'var(--cp-text-muted)' }}>
              {job.department || 'General'} • {job.location} • {job.workMode} • {job.employmentType}
            </div>
          </div>
          <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={onClose}>
            <X size={16} /> Close
          </button>
        </div>

        {/* Body */}
        <div style={{ padding: 24, overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Performance Insights */}
          <div>
            <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 10 }}>Performance Insights</h3>
            <div className="cp-grid-4">
              <div style={{ padding: 12, background: 'var(--cp-bg)', borderRadius: 10 }}>
                <div style={{ fontSize: 12, color: 'var(--cp-text-muted)' }}>Total Applications</div>
                <div style={{ fontSize: 20, fontWeight: 800 }}>{job.totalApplications || 0}</div>
              </div>
              <div style={{ padding: 12, background: 'var(--cp-bg)', borderRadius: 10 }}>
                <div style={{ fontSize: 12, color: 'var(--cp-text-muted)' }}>Shortlisted</div>
                <div style={{ fontSize: 20, fontWeight: 800 }}>{job.shortlistedCount || 0}</div>
              </div>
              <div style={{ padding: 12, background: 'var(--cp-bg)', borderRadius: 10 }}>
                <div style={{ fontSize: 12, color: 'var(--cp-text-muted)' }}>Interviews</div>
                <div style={{ fontSize: 20, fontWeight: 800 }}>{job.interviewCount || 0}</div>
              </div>
              <div style={{ padding: 12, background: 'var(--cp-bg)', borderRadius: 10 }}>
                <div style={{ fontSize: 12, color: 'var(--cp-text-muted)' }}>Views / Conv. Rate</div>
                <div style={{ fontSize: 20, fontWeight: 800 }}>{job.views || 0} <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--cp-text-muted)' }}>({convRate})</span></div>
              </div>
            </div>
          </div>

          {/* Job Information */}
          <div className="cp-grid-3" style={{ fontSize: 13.5 }}>
            <div><strong>Salary:</strong> {job.salary || 'Competitive'}</div>
            <div><strong>Experience:</strong> {job.experience || '—'}</div>
            <div><strong>Vacancies:</strong> {job.vacancies || 1}</div>
            <div><strong>Recruiter:</strong> {job.recruiterAssigned || '—'}</div>
            <div><strong>Published:</strong> {job.postedAt || '—'}</div>
            <div><strong>Deadline:</strong> {job.applicationDeadline || 'Open until filled'}</div>
          </div>

          {/* Skills */}
          {Array.isArray(job.skills) && job.skills.length > 0 && (
            <div>
              <strong style={{ fontSize: 13 }}>Required Skills:</strong>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
                {job.skills.map((s) => <span key={s} className="cp-badge cp-badge-purple">{s}</span>)}
              </div>
            </div>
          )}

          {/* Description */}
          <div style={{ fontSize: 13.5, lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>
            {job.overview && (
              <div style={{ marginBottom: 12 }}>
                <strong>Overview</strong>
                <div style={{ color: 'var(--cp-text-muted)', marginTop: 4 }}>{job.overview}</div>
              </div>
            )}
            <div>
              <strong>Description</strong>
              <div style={{ color: 'var(--cp-text-muted)', marginTop: 4 }}>{job.description}</div>
            </div>
            {job.responsibilities && (
              <div style={{ marginTop: 12 }}>
                <strong>Responsibilities</strong>
                <div style={{ color: 'var(--cp-text-muted)', marginTop: 4 }}>{job.responsibilities}</div>
              </div>
            )}
          </div>

          {/* Activity History */}
          {Array.isArray(job.activityLog) && job.activityLog.length > 0 && (
            <div>
              <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 8 }}>Activity History</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {job.activityLog.map((a) => (
                  <div key={a.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: 'var(--cp-bg)', borderRadius: 8, fontSize: 12.5 }}>
                    <span><strong>{a.event}</strong> by {a.actor}</span>
                    <span style={{ color: 'var(--cp-text-muted)' }}>{new Date(a.timestamp).toLocaleString()}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div style={{ padding: '14px 24px', borderTop: '1px solid var(--cp-border)', background: 'var(--cp-bg)', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => { onClose(); onEdit(job); }}>
              <Edit3 size={14} /> Edit Job
            </button>
            <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => { onClose(); navigate('/company/applications'); }}>
              <Users size={14} /> Manage Applicants
            </button>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            {job.status === 'Active' && (
              <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => onStatusChange(job.id, 'Paused')}>Pause</button>
            )}
            {['Paused', 'Closed', 'Draft'].includes(job.status) && (
              <button type="button" className="cp-btn cp-btn-success cp-btn-sm" onClick={() => onStatusChange(job.id, 'Active')}>
                {job.status === 'Draft' ? 'Publish' : 'Reopen'}
              </button>
            )}
            {job.status !== 'Closed' && (
              <button type="button" className="cp-btn cp-btn-danger cp-btn-sm" onClick={() => onStatusChange(job.id, 'Closed')}>Close Job</button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
