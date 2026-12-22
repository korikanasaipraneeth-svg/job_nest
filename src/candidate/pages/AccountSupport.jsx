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
        <div className="cp-grid-2" style={{ gap: 20, alignItems: 'start' }}>
          <div style={{ padding: 22, background: '#F8FAFC', border: '1px solid #E8E8ED', borderRadius: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div>
              <h3 style={{ fontSize: 16, fontWeight: 700, color: '#172033', margin: '0 0 4px' }}>Account Information</h3>
              <p style={{ fontSize: 13, color: '#667085', margin: 0 }}>Manage your signed-in account details and session.</p>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderTop: '1px solid #EAEAEA', borderBottom: '1px solid #EAEAEA', fontSize: 14 }}>
              <span style={{ color: '#667085', fontWeight: 500 }}>Email</span>
              <span style={{ color: '#172033', fontWeight: 600 }}>{candidate?.email}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 14 }}>
              <span style={{ color: '#667085', fontWeight: 500 }}>Plan</span>
              <span style={{ fontSize: 12, fontWeight: 700, padding: '3px 10px', borderRadius: 999, background: '#F6EDFF', color: '#7000C8' }}>
                {candidate?.subscription?.plan || 'Free'}
              </span>
            </div>
            <div style={{ paddingTop: 6 }}>
              <button
                type="button"
                className="cp-btn cp-btn-danger"
                onClick={() => {
                  logout();
                  navigate('/candidate/login', { replace: true });
                }}
              >
                Sign Out
              </button>
            </div>
          </div>

          <form onSubmit={handlePasswordChange} style={{ padding: 22, background: '#FFFFFF', border: '1px solid #E8E8ED', borderRadius: 18 }}>
            <h3 style={{ fontSize: 16, fontWeight: 700, color: '#172033', margin: '0 0 4px' }}>Change Password</h3>
            <p style={{ fontSize: 13, color: '#667085', margin: '0 0 16px' }}>Use a strong password to keep your account secure.</p>
            <div className="cp-form-group">
              <label className="cp-label">Current Password</label>
              <input type="password" className="cp-input" placeholder="Enter current password" value={pwForm.currentPassword} onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })} />
            </div>
            <div className="cp-form-group">
              <label className="cp-label">New Password</label>
              <input type="password" className="cp-input" placeholder="Enter new password" value={pwForm.newPassword} onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })} />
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
