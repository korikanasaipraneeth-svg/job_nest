import { useCallback, useEffect, useState } from 'react';
import { UserPlus, RefreshCw, XCircle, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { useCompanyAuth } from '../context/CompanyAuthContext';

const STATUS_BADGE = {
  Active: 'cp-badge-success',
  Accepted: 'cp-badge-success',
  Pending: 'cp-badge-warning',
  Invited: 'cp-badge-warning',
  Expired: 'cp-badge-warning',
  Failed: 'cp-badge-danger',
  Revoked: 'cp-badge-danger',
  Deactivated: 'cp-badge-danger',
};

export default function CompanyTeam() {
  const { apiFetch, socket } = useCompanyAuth();
  const [team, setTeam] = useState([]);
  const [roles, setRoles] = useState([]);
  const [smtpConfigured, setSmtpConfigured] = useState(true);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [actionId, setActionId] = useState(null);
  const [feedback, setFeedback] = useState({ type: '', text: '' });
  const [invite, setInvite] = useState({ fullName: '', email: '', role: 'Recruiter', department: 'Talent Acquisition' });

  const load = useCallback(async () => {
    try {
      const d = await apiFetch('/api/company/team');
      setTeam(d.team || []);
      setRoles(d.roles || []);
      setSmtpConfigured(d.smtpConfigured !== false);
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Failed to load team members.' });
    } finally {
      setLoading(false);
    }
  }, [apiFetch]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!socket) return undefined;
    const onTeamUpdated = () => load();
    socket.on('company:team_updated', onTeamUpdated);
    return () => socket.off('company:team_updated', onTeamUpdated);
  }, [socket, load]);

  const handleInvite = async (e) => {
    e.preventDefault();
    if (!invite.fullName.trim() || !invite.email.trim()) return;
    setSubmitting(true);
    setFeedback({ type: '', text: '' });
    try {
      const res = await apiFetch('/api/company/team/invite', {
        method: 'POST',
        body: JSON.stringify(invite),
      });
      setInvite({ fullName: '', email: '', role: 'Recruiter', department: 'Talent Acquisition' });
      setFeedback({ type: 'success', text: res.message || 'Invitation email sent successfully.' });
      await load();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Failed to send invitation email.' });
      await load();
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async (id) => {
    setActionId(id);
    setFeedback({ type: '', text: '' });
    try {
      const res = await apiFetch(`/api/company/team/${id}/resend`, { method: 'POST' });
      setFeedback({ type: 'success', text: res.message || 'Invitation email resent.' });
      await load();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Failed to resend invitation.' });
      await load();
    } finally {
      setActionId(null);
    }
  };

  const handleRevoke = async (id) => {
    setActionId(id);
    setFeedback({ type: '', text: '' });
    try {
      await apiFetch(`/api/company/team/${id}/revoke`, { method: 'POST' });
      setFeedback({ type: 'success', text: 'Invitation revoked.' });
      await load();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Failed to revoke invitation.' });
    } finally {
      setActionId(null);
    }
  };

  const toggleStatus = async (id) => {
    setActionId(id);
    setFeedback({ type: '', text: '' });
    try {
      await apiFetch(`/api/company/team/${id}/toggle-status`, { method: 'POST' });
      await load();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Failed to update member status.' });
    } finally {
      setActionId(null);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {!smtpConfigured && (
        <div className="cp-card" style={{ borderColor: '#FDE68A', background: '#FFFBEB', color: '#92400E', display: 'flex', alignItems: 'center', gap: 10, fontSize: 13 }}>
          <AlertTriangle size={18} style={{ flexShrink: 0 }} />
          <span>
            <strong>SMTP Email Not Configured:</strong> Set <code>SMTP_HOST</code>, <code>SMTP_PORT</code>, <code>SMTP_USER</code>, <code>SMTP_PASS</code>, and <code>SMTP_FROM</code> on the server to deliver invitation emails.
          </span>
        </div>
      )}

      {feedback.text && (
        <div
          className="cp-card"
          style={{
            borderColor: feedback.type === 'error' ? '#FCA5A5' : '#86EFAC',
            background: feedback.type === 'error' ? '#FEF2F2' : '#F0FDF4',
            color: feedback.type === 'error' ? '#991B1B' : '#166534',
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            fontSize: 14,
          }}
        >
          {feedback.type === 'error' ? <AlertTriangle size={18} /> : <CheckCircle2 size={18} />}
          <span>{feedback.text}</span>
        </div>
      )}

      <div className="cp-card">
        <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 12 }}>Invite Team Member</h2>
        <form onSubmit={handleInvite} className="cp-grid-4" style={{ alignItems: 'end' }}>
          <div>
            <label className="cp-label">Full Name</label>
            <input
              className="cp-input"
              required
              placeholder="e.g. Priya Nair"
              value={invite.fullName}
              onChange={(e) => setInvite({ ...invite, fullName: e.target.value })}
            />
          </div>
          <div>
            <label className="cp-label">Work Email</label>
            <input
              type="email"
              required
              className="cp-input"
              placeholder="priya@company.com"
              value={invite.email}
              onChange={(e) => setInvite({ ...invite, email: e.target.value })}
            />
          </div>
          <div>
            <label className="cp-label">Role</label>
            <select className="cp-select" value={invite.role} onChange={(e) => setInvite({ ...invite, role: e.target.value })}>
              {roles.map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
          </div>
          <button type="submit" className="cp-btn cp-btn-primary" disabled={submitting}>
            <UserPlus size={16} /> {submitting ? 'Sending...' : 'Invite'}
          </button>
        </form>
      </div>

      <div className="cp-card">
        <h1 style={{ fontSize: 18, fontWeight: 700, marginBottom: 12 }}>Team &amp; Access Management</h1>
        {loading ? (
          <p style={{ fontSize: 14, color: 'var(--cp-text-muted)' }}>Loading team members...</p>
        ) : team.length === 0 ? (
          <p style={{ fontSize: 14, color: 'var(--cp-text-muted)' }}>No team members yet. Invite your first colleague above.</p>
        ) : (
          team.map((m) => {
            const isInviteState = ['Pending', 'Invited', 'Expired', 'Failed', 'Revoked'].includes(m.status);
            const busy = actionId === m.id;
            return (
              <div
                key={m.id}
                style={{
                  padding: 14,
                  border: '1px solid var(--cp-border)',
                  borderRadius: 8,
                  marginBottom: 8,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 10,
                }}
              >
                <div>
                  <div style={{ fontWeight: 600 }}>{m.fullName}</div>
                  <div style={{ fontSize: 12, color: 'var(--cp-text-muted)' }}>
                    {m.email} • {m.role} • {m.department}
                  </div>
                  {m.status === 'Failed' && m.lastError && (
                    <div style={{ fontSize: 12, color: '#DC2626', marginTop: 4 }}>{m.lastError}</div>
                  )}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <span className={`cp-badge ${STATUS_BADGE[m.status] || 'cp-badge-warning'}`}>{m.status}</span>
                  {isInviteState && m.status !== 'Revoked' && (
                    <>
                      <button
                        type="button"
                        className="cp-btn cp-btn-secondary cp-btn-sm"
                        disabled={busy}
                        onClick={() => handleResend(m.id)}
                      >
                        <RefreshCw size={13} /> Resend
                      </button>
                      <button
                        type="button"
                        className="cp-btn cp-btn-secondary cp-btn-sm"
                        style={{ color: '#DC2626' }}
                        disabled={busy}
                        onClick={() => handleRevoke(m.id)}
                      >
                        <XCircle size={13} /> Revoke
                      </button>
                    </>
                  )}
                  {!isInviteState && m.role !== 'Company Owner' && (
                    <button
                      type="button"
                      className="cp-btn cp-btn-secondary cp-btn-sm"
                      disabled={busy}
                      onClick={() => toggleStatus(m.id)}
                    >
                      {m.status === 'Active' ? 'Deactivate' : 'Activate'}
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
