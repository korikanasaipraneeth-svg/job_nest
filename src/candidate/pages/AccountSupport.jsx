import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import { useCandidateAuth } from '../context/CandidateAuthContext';

export default function AccountSupport() {
  const { candidate, logout, apiFetch } = useCandidateAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState('account');
  const [tickets, setTickets] = useState([]);
  const [ticketForm, setTicketForm] = useState({ subject: '', category: 'General', description: '' });
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '' });
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  useEffect(() => {
    apiFetch('/api/candidate/support/tickets').then((d) => setTickets(d.tickets || []));
  }, [apiFetch]);

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    try {
      const res = await apiFetch('/api/candidate/account/change-password', {
        method: 'POST',
        body: JSON.stringify(pwForm),
      });
      setFeedback({ type: 'success', text: res.message });
      setPwForm({ currentPassword: '', newPassword: '' });
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    }
  };

  const handleCreateTicket = async (e) => {
    e.preventDefault();
    try {
      const res = await apiFetch('/api/candidate/support/tickets', {
        method: 'POST',
        body: JSON.stringify(ticketForm),
      });
      setTickets([res.ticket, ...tickets]);
      setTicketForm({ subject: '', category: 'General', description: '' });
      setFeedback({ type: 'success', text: 'Support ticket submitted.' });
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    }
  };

  return (
    <div className="cp-card">
      <h1 style={{ fontSize: 20, fontWeight: 700, marginBottom: 16 }}>Account &amp; Support</h1>

      <div className="cp-tabs">
        <button type="button" className={`cp-tab ${tab === 'account' ? 'active' : ''}`} onClick={() => setTab('account')}>
          Account &amp; Security
        </button>
        <button type="button" className={`cp-tab ${tab === 'support' ? 'active' : ''}`} onClick={() => setTab('support')}>
          Help &amp; Support Tickets
        </button>
      </div>

      {feedback.text && (
        <div className={`cp-alert ${feedback.type === 'success' ? 'cp-alert-success' : 'cp-alert-error'}`}>
          {feedback.type === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
          <span>{feedback.text}</span>
        </div>
      )}

      {tab === 'account' && (
        <div className="cp-grid-2">
          <div>
            <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 12 }}>Account Information</h3>
            <p style={{ fontSize: 14, marginBottom: 6 }}><strong>Email:</strong> {candidate?.email}</p>
            <p style={{ fontSize: 14, marginBottom: 6 }}><strong>Plan:</strong> {candidate?.subscription?.plan || 'Free'}</p>
            <button
              type="button"
              className="cp-btn cp-btn-danger"
              style={{ marginTop: 16 }}
              onClick={() => {
                logout();
                navigate('/candidate/login', { replace: true });
              }}
            >
              Sign Out
            </button>
          </div>

          <form onSubmit={handlePasswordChange}>
            <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 12 }}>Change Password</h3>
            <div className="cp-form-group">
              <label className="cp-label">Current Password</label>
              <input type="password" className="cp-input" value={pwForm.currentPassword} onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })} />
            </div>
            <div className="cp-form-group">
              <label className="cp-label">New Password</label>
              <input type="password" className="cp-input" value={pwForm.newPassword} onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })} />
            </div>
            <button type="submit" className="cp-btn cp-btn-primary">Update Password</button>
          </form>
        </div>
      )}

      {tab === 'support' && (
        <div className="cp-grid-2">
          <form onSubmit={handleCreateTicket}>
            <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 12 }}>Raise a Support Ticket</h3>
            <div className="cp-form-group">
              <label className="cp-label">Subject</label>
              <input className="cp-input" value={ticketForm.subject} onChange={(e) => setTicketForm({ ...ticketForm, subject: e.target.value })} />
            </div>
            <div className="cp-form-group">
              <label className="cp-label">Description</label>
              <textarea className="cp-textarea" rows={4} value={ticketForm.description} onChange={(e) => setTicketForm({ ...ticketForm, description: e.target.value })} />
            </div>
            <button type="submit" className="cp-btn cp-btn-primary">Submit Ticket</button>
          </form>

          <div>
            <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 12 }}>Your Tickets</h3>
            {tickets.length === 0 ? (
              <p style={{ fontSize: 14, color: 'var(--cp-text-muted)' }}>No support tickets raised.</p>
            ) : (
              tickets.map((t) => (
                <div key={t.id} style={{ padding: 12, border: '1px solid var(--cp-border)', borderRadius: 8, marginBottom: 8 }}>
                  <div style={{ fontWeight: 600 }}>{t.subject}</div>
                  <div style={{ fontSize: 12, color: 'var(--cp-text-muted)' }}>{t.id} • {t.status}</div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
