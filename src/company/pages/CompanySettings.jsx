import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCompanyAuth } from '../context/CompanyAuthContext';

export default function CompanySettings() {
  const { company, user, logout, apiFetch } = useCompanyAuth();
  const navigate = useNavigate();
  const [tickets, setTickets] = useState([]);
  const [ticketForm, setTicketForm] = useState({ subject: '', description: '' });

  useEffect(() => {
    apiFetch('/api/company/support/tickets').then((d) => setTickets(d.tickets || []));
  }, [apiFetch]);

  const submitTicket = async (e) => {
    e.preventDefault();
    if (!ticketForm.subject || !ticketForm.description) return;
    const res = await apiFetch('/api/company/support/tickets', {
      method: 'POST',
      body: JSON.stringify(ticketForm),
    });
    setTickets((prev) => [res.ticket, ...prev]);
    setTicketForm({ subject: '', description: '' });
  };

  return (
    <div className="cp-grid-2">
      <div className="cp-card">
        <h1 style={{ fontSize: 18, fontWeight: 700, marginBottom: 12 }}>Billing &amp; Account</h1>
        <p style={{ fontSize: 14, marginBottom: 6 }}><strong>Company:</strong> {company?.name}</p>
        <p style={{ fontSize: 14, marginBottom: 6 }}><strong>Account Owner:</strong> {user?.fullName} ({user?.email})</p>
        <p style={{ fontSize: 14, marginBottom: 16 }}><strong>Subscription Plan:</strong> {company?.subscription?.plan || 'Starter'}</p>
        <button
          type="button"
          className="cp-btn cp-btn-danger"
          onClick={() => {
            logout();
            navigate('/company/login', { replace: true });
          }}
        >
          Sign Out
        </button>
      </div>

      <div className="cp-card">
        <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 12 }}>Support Tickets</h2>
        <form onSubmit={submitTicket} style={{ marginBottom: 16 }}>
          <div className="cp-form-group">
            <label className="cp-label">Subject</label>
            <input className="cp-input" value={ticketForm.subject} onChange={(e) => setTicketForm({ ...ticketForm, subject: e.target.value })} />
          </div>
          <div className="cp-form-group">
            <label className="cp-label">Description</label>
            <textarea className="cp-textarea" rows={3} value={ticketForm.description} onChange={(e) => setTicketForm({ ...ticketForm, description: e.target.value })} />
          </div>
          <button type="submit" className="cp-btn cp-btn-primary">Raise Support Ticket</button>
        </form>
        {tickets.map((t) => (
          <div key={t.id} style={{ padding: 10, border: '1px solid var(--cp-border)', borderRadius: 8, marginBottom: 6, fontSize: 13 }}>
            <strong>{t.subject}</strong> • {t.id} ({t.status})
          </div>
        ))}
      </div>
    </div>
  );
}
