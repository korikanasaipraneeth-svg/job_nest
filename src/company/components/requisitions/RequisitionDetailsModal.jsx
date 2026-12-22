import { useState } from 'react';
import { Briefcase, Check, ExternalLink, RotateCcw, X, XCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const TABS = [
  'Overview',
  'Job Description',
  'Candidate Requirements',
  'Compensation & Budget',
  'Hiring Plan',
  'Approvals',
  'Documents',
  'Activity Timeline',
];

export default function RequisitionDetailsModal({
  requisition,
  userRole,
  onClose,
  onStatusChange,
  onConvertToJob,
}) {
  const [tab, setTab] = useState('Overview');
  const [comment, setComment] = useState('');
  const [actionError, setActionError] = useState('');
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  if (!requisition) return null;

  const isApprover = ['Company Owner', 'Company Admin', 'HR Manager'].includes(userRole);
  const isRecruiter = ['Company Owner', 'Company Admin', 'HR Manager', 'Talent Acquisition Manager', 'Recruiter'].includes(userRole);

  const handleDecision = async (status) => {
    if (['Rejected', 'Changes Requested'].includes(status) && !comment.trim()) {
      setActionError(`Please provide a reason/comment for ${status}.`);
      return;
    }
    setActionError('');
    setBusy(true);
    try {
      await onStatusChange(requisition.id, status, comment);
      setComment('');
    } catch (e) {
      setActionError(e?.message || 'Action failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleConvert = async () => {
    setBusy(true);
    setActionError('');
    try {
      await onConvertToJob(requisition.id);
    } catch (e) {
      setActionError(e?.message || 'Conversion failed.');
    } finally {
      setBusy(false);
    }
  };

  const desc = typeof requisition.description === 'object' ? requisition.description : { overview: requisition.description };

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
          maxWidth: 960,
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          padding: 0,
          overflow: 'hidden',
        }}
      >
        {/* Header */}
        <div style={{ padding: '18px 24px', borderBottom: '1px solid var(--cp-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span className="cp-badge cp-badge-purple">{requisition.reqCode || requisition.id}</span>
              <span className="cp-badge cp-badge-info">{requisition.status}</span>
              <span className="cp-badge cp-badge-warning">{requisition.priority} Priority</span>
            </div>
            <h2 style={{ fontSize: 20, fontWeight: 700, margin: '8px 0 4px' }}>{requisition.title}</h2>
            <div style={{ fontSize: 13, color: 'var(--cp-text-muted)' }}>
              {requisition.department} • {requisition.headcount} Openings • Created {new Date(requisition.createdAt).toLocaleDateString()}
            </div>
          </div>
          <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={onClose}>
            <X size={16} /> Close
          </button>
        </div>

        {/* Tabs */}
        <div style={{ display: 'flex', gap: 4, padding: '10px 24px 0', borderBottom: '1px solid var(--cp-border)', overflowX: 'auto', background: 'var(--cp-bg)' }}>
          {TABS.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              style={{
                padding: '8px 14px',
                border: 'none',
                borderBottom: `2px solid ${tab === t ? 'var(--cp-primary)' : 'transparent'}`,
                background: 'transparent',
                color: tab === t ? 'var(--cp-primary)' : 'var(--cp-text-muted)',
                fontWeight: tab === t ? 700 : 500,
                fontSize: 13,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              {t}
            </button>
          ))}
        </div>

        {/* Body */}
        <div style={{ padding: 24, overflowY: 'auto', flex: 1 }}>
          {tab === 'Overview' && (
            <div className="cp-grid-3" style={{ fontSize: 13.5 }}>
              <div><strong>Requisition ID:</strong> {requisition.reqCode || requisition.id}</div>
              <div><strong>Department:</strong> {requisition.department}</div>
              <div><strong>Category:</strong> {requisition.category || 'General'}</div>
              <div><strong>Headcount:</strong> {requisition.headcount} (Filled: {requisition.filledCount || 0})</div>
              <div><strong>Employment Type:</strong> {requisition.employmentType || 'Full-time'}</div>
              <div><strong>Work Mode:</strong> {requisition.workMode || 'Hybrid'}</div>
              <div><strong>Position Type:</strong> {requisition.positionType || 'New Position'}</div>
              <div><strong>Location:</strong> {[requisition.city, requisition.state, requisition.country].filter(Boolean).join(', ') || '—'}</div>
              <div><strong>Requested By:</strong> {requisition.createdByName || requisition.createdBy || '—'}</div>
              <div style={{ gridColumn: '1 / -1', marginTop: 8 }}>
                <strong>Hiring Reason:</strong>
                <p style={{ margin: '4px 0 0', color: 'var(--cp-text-muted)' }}>{requisition.hiringReason || 'Not specified.'}</p>
              </div>
            </div>
          )}

          {tab === 'Job Description' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14, fontSize: 13.5 }}>
              <div>
                <h4 style={{ margin: '0 0 6px', fontWeight: 700 }}>Overview</h4>
                <p style={{ whiteSpace: 'pre-wrap', margin: 0, color: 'var(--cp-text-muted)' }}>{desc.overview || 'No overview provided.'}</p>
              </div>
              <div>
                <h4 style={{ margin: '0 0 6px', fontWeight: 700 }}>Responsibilities</h4>
                <p style={{ whiteSpace: 'pre-wrap', margin: 0, color: 'var(--cp-text-muted)' }}>{desc.responsibilities || 'No responsibilities listed.'}</p>
              </div>
              <div>
                <h4 style={{ margin: '0 0 6px', fontWeight: 700 }}>Benefits</h4>
                <p style={{ whiteSpace: 'pre-wrap', margin: 0, color: 'var(--cp-text-muted)' }}>{desc.benefits || 'Standard company benefits.'}</p>
              </div>
            </div>
          )}

          {tab === 'Candidate Requirements' && (
            <div className="cp-grid-2" style={{ fontSize: 13.5 }}>
              <div><strong>Experience:</strong> {requisition.minExperience || 0} - {requisition.maxExperience || 0} years</div>
              <div><strong>Education:</strong> {requisition.minEducation || '—'}</div>
              <div><strong>Certifications:</strong> {requisition.certifications || 'None'}</div>
              <div><strong>Languages:</strong> {requisition.languageRequirements || 'English'}</div>
              <div style={{ gridColumn: '1 / -1' }}>
                <strong>Required Skills:</strong>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
                  {(requisition.requiredSkills || []).length === 0 ? 'None specified' : requisition.requiredSkills.map((s) => (
                    <span key={s} className="cp-badge cp-badge-purple">{s}</span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'Compensation & Budget' && (
            <div className="cp-grid-2" style={{ fontSize: 13.5 }}>
              <div><strong>Salary Range:</strong> {requisition.salaryBudget || 'Competitive'}</div>
              <div><strong>Salary Period:</strong> {requisition.salaryPeriod || 'Annual'}</div>
              <div><strong>Variable Pay:</strong> {requisition.variablePay || '—'}</div>
              <div><strong>Recruitment Budget:</strong> {requisition.recruitmentBudget ? `${requisition.currency || 'USD'} ${requisition.recruitmentBudget}` : '—'}</div>
              <div><strong>Negotiable:</strong> {requisition.negotiableSalary ? 'Yes' : 'No'}</div>
            </div>
          )}

          {tab === 'Hiring Plan' && (
            <div className="cp-grid-2" style={{ fontSize: 13.5 }}>
              <div><strong>Hiring Manager:</strong> {requisition.hiringManager || '—'}</div>
              <div><strong>Assigned Recruiter:</strong> {requisition.assignedRecruiter || '—'}</div>
              <div><strong>Expected Joining Date:</strong> {requisition.expectedJoiningDate || '—'}</div>
              <div><strong>Target Completion Date:</strong> {requisition.targetCompletionDate || '—'}</div>
              <div><strong>Interview Rounds:</strong> {requisition.interviewRounds || 2}</div>
              <div><strong>Interview Type:</strong> {requisition.interviewType || 'Technical + HR'}</div>
            </div>
          )}

          {tab === 'Approvals' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {(requisition.approvalHistory || []).length === 0 ? (
                <p style={{ color: 'var(--cp-text-muted)', fontSize: 13 }}>No approval history recorded yet.</p>
              ) : (
                requisition.approvalHistory.map((h) => (
                  <div key={h.id} style={{ padding: 12, border: '1px solid var(--cp-border)', borderRadius: 8 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, fontWeight: 700 }}>
                      <span>{h.action} — {h.actor} ({h.role})</span>
                      <span style={{ color: 'var(--cp-text-muted)', fontWeight: 400 }}>{new Date(h.timestamp).toLocaleString()}</span>
                    </div>
                    {h.comment && <div style={{ fontSize: 13, color: 'var(--cp-text-muted)', marginTop: 4 }}>{h.comment}</div>}
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'Documents' && (
            <div style={{ fontSize: 13.5, color: 'var(--cp-text-muted)' }}>
              {(requisition.supportingDocuments || []).length === 0
                ? 'No supporting documents attached.'
                : requisition.supportingDocuments.map((d, i) => <div key={i}>{d.name || d}</div>)}
            </div>
          )}

          {tab === 'Activity Timeline' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {(requisition.activityLog || []).map((a) => (
                <div key={a.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: 'var(--cp-bg)', borderRadius: 8, fontSize: 13 }}>
                  <span><strong>{a.event}</strong> by {a.actor}</span>
                  <span style={{ color: 'var(--cp-text-muted)' }}>{new Date(a.timestamp).toLocaleString()}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div style={{ padding: '14px 24px', borderTop: '1px solid var(--cp-border)', background: 'var(--cp-bg)' }}>
          {actionError && (
            <div style={{ color: 'var(--cp-error)', fontSize: 12.5, fontWeight: 600, marginBottom: 8 }}>{actionError}</div>
          )}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            {isApprover && ['Submitted', 'Pending Approval', 'Under Review'].includes(requisition.status) ? (
              <div style={{ display: 'flex', gap: 8, flex: 1, minWidth: 260, flexWrap: 'wrap' }}>
                <input
                  className="cp-input"
                  style={{ flex: 1, minWidth: 200 }}
                  placeholder="Approval comment or rejection reason..."
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                />
                <button type="button" className="cp-btn cp-btn-success cp-btn-sm" disabled={busy} onClick={() => handleDecision('Approved')}>
                  <Check size={14} /> Approve
                </button>
                <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" disabled={busy} onClick={() => handleDecision('Changes Requested')}>
                  <RotateCcw size={14} /> Request Changes
                </button>
                <button type="button" className="cp-btn cp-btn-danger cp-btn-sm" disabled={busy} onClick={() => handleDecision('Rejected')}>
                  <XCircle size={14} /> Reject
                </button>
              </div>
            ) : (
              <div />
            )}

            <div style={{ display: 'flex', gap: 8 }}>
              {isRecruiter && requisition.status === 'Approved' && !requisition.jobId && (
                <button type="button" className="cp-btn cp-btn-primary cp-btn-sm" disabled={busy} onClick={handleConvert}>
                  <Briefcase size={14} /> Convert to Job Posting
                </button>
              )}
              {requisition.jobId && (
                <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => { onClose(); navigate('/company/jobs'); }}>
                  <ExternalLink size={14} /> View Linked Job
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
