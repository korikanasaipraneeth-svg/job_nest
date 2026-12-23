import { useEffect, useState, useCallback } from 'react';
import {
  LifeBuoy,
  Inbox,
  Users,
  Clock,
  BookOpen,
  Plus,
  Search,
  Send,
  RefreshCw,
  X,
} from 'lucide-react';
import { useSuperAdminAuth } from '../context/SuperAdminAuthContext';

const TABS = [
  { id: 'overview', label: 'Support Overview', icon: LifeBuoy },
  { id: 'tickets', label: 'All Tickets', icon: Inbox },
  { id: 'departments', label: 'Departments & Agents', icon: Users },
  { id: 'sla', label: 'SLA Management', icon: Clock },
  { id: 'kb', label: 'Knowledge Base', icon: BookOpen },
];

export default function SuperAdminSupport() {
  const { apiFetch } = useSuperAdminAuth();
  const [tab, setTab] = useState('overview');
  const [data, setData] = useState({ tickets: [], kpis: {}, departments: [], agents: [], kbArticles: [], slaConfig: {} });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [toast, setToast] = useState(null);

  const [createModal, setCreateModal] = useState(false);
  const [newTicket, setNewTicket] = useState({ subject: '', description: '', userEmail: '', priority: 'Medium', department: 'General Support' });

  const [activeTicket, setActiveTicket] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [isInternal, setIsInternal] = useState(false);

  const [kbForm, setKbForm] = useState({ title: '', category: 'Getting Started', content: '' });

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const loadSupport = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        ...(statusFilter !== 'All' ? { status: statusFilter } : {}),
        ...(search ? { search } : {}),
      });
      const res = await apiFetch(`/api/super-admin/support?${params.toString()}`);
      setData(res);
    } catch (err) {
      showToast(err.message || 'Failed to load support data.', 'error');
    } finally {
      setLoading(false);
    }
  }, [apiFetch, statusFilter, search]);

  useEffect(() => {
    loadSupport();
  }, [loadSupport]);

  const handleCreateTicket = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/api/super-admin/support/tickets', { method: 'POST', body: JSON.stringify(newTicket) });
      setCreateModal(false);
      setNewTicket({ subject: '', description: '', userEmail: '', priority: 'Medium', department: 'General Support' });
      showToast('Support ticket created.');
      loadSupport();
    } catch (err) {
      showToast(err.message || 'Failed to create ticket.', 'error');
    }
  };

  const handleUpdateTicket = async (id, patch) => {
    try {
      const res = await apiFetch(`/api/super-admin/support/tickets/${id}`, { method: 'PATCH', body: JSON.stringify(patch) });
      setActiveTicket(res.ticket);
      showToast('Ticket updated.');
      loadSupport();
    } catch (err) {
      showToast(err.message || 'Update failed.', 'error');
    }
  };

  const handleReply = async (e) => {
    e.preventDefault();
    if (!replyText.trim() || !activeTicket) return;
    try {
      const res = await apiFetch(`/api/super-admin/support/tickets/${activeTicket.id}/reply`, {
        method: 'POST',
        body: JSON.stringify({ message: replyText, isInternal }),
      });
      setActiveTicket(res.ticket);
      setReplyText('');
      showToast(isInternal ? 'Internal note added.' : 'Reply sent.');
      loadSupport();
    } catch (err) {
      showToast(err.message || 'Reply failed.', 'error');
    }
  };

  const handleCreateKb = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/api/super-admin/support/kb', { method: 'POST', body: JSON.stringify(kbForm) });
      setKbForm({ title: '', category: 'Getting Started', content: '' });
      showToast('Knowledge Base article published.');
      loadSupport();
    } catch (err) {
      showToast(err.message || 'Failed to publish article.', 'error');
    }
  };

  const kpis = data.kpis || {};
  const kpiCards = [
    { label: 'Total Tickets', value: kpis.totalTickets ?? 0 },
    { label: 'Open Tickets', value: kpis.openTickets ?? 0 },
    { label: 'In Progress', value: kpis.inProgress ?? 0 },
    { label: 'Resolved', value: kpis.resolvedTickets ?? 0 },
    { label: 'Closed', value: kpis.closedTickets ?? 0 },
    { label: 'Critical', value: kpis.criticalTickets ?? 0 },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {toast && (
        <div style={{ position: 'fixed', bottom: 24, right: 24, zIndex: 1200, padding: '12px 18px', borderRadius: 10, background: toast.type === 'error' ? '#fef2f2' : '#f0fdf4', border: `1px solid ${toast.type === 'error' ? '#fecaca' : '#bbf7d0'}`, color: toast.type === 'error' ? '#991b1b' : '#166534', fontWeight: 600, fontSize: 13 }}>
          {toast.message}
        </div>
      )}

      <div className="cp-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 20, fontWeight: 700, margin: 0 }}>Support Management</h1>
          <p style={{ fontSize: 13, color: 'var(--cp-text-muted)', margin: '4px 0 0' }}>Enterprise helpdesk, SLA tracking, and knowledge base.</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" className="cp-btn cp-btn-primary cp-btn-sm" onClick={() => setCreateModal(true)}><Plus size={14} /> New Ticket</button>
          <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={loadSupport} disabled={loading}><RefreshCw size={14} /> Refresh</button>
        </div>
      </div>

      <div className="cp-card" style={{ padding: 10, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        {TABS.map((t) => {
          const Icon = t.icon;
          return (
            <button key={t.id} type="button" className={`cp-btn cp-btn-sm ${tab === t.id ? 'cp-btn-primary' : 'cp-btn-secondary'}`} onClick={() => setTab(t.id)}>
              <Icon size={14} /> {t.label}
            </button>
          );
        })}
      </div>

      {tab === 'overview' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 12 }}>
          {kpiCards.map((k) => (
            <div key={k.label} className="cp-card" style={{ padding: 14 }}>
              <div style={{ fontSize: 12, color: 'var(--cp-text-muted)' }}>{k.label}</div>
              <div style={{ fontSize: 22, fontWeight: 700, color: 'var(--cp-primary)' }}>{k.value}</div>
            </div>
          ))}
        </div>
      )}

      {(tab === 'overview' || tab === 'tickets') && (
        <div className="cp-card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: 14, borderBottom: '1px solid var(--cp-border)', display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <div style={{ position: 'relative', flex: '1 1 220px' }}>
              <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--cp-text-muted)' }} />
              <input className="cp-input" style={{ paddingLeft: 30, width: '100%' }} placeholder="Search ticket ID, subject, or email..." value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <select className="cp-input" style={{ width: 'auto' }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="All">All Statuses</option>
              <option value="Open">Open</option>
              <option value="In Progress">In Progress</option>
              <option value="Resolved">Resolved</option>
              <option value="Closed">Closed</option>
            </select>
          </div>
          {data.tickets.length === 0 ? (
            <div style={{ padding: 32, textAlign: 'center', fontSize: 14, color: 'var(--cp-text-muted)' }}>No support tickets open.</div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ background: '#f8fafc', borderBottom: '1px solid var(--cp-border)', textAlign: 'left' }}>
                    <th style={{ padding: '12px 14px' }}>Ticket</th>
                    <th style={{ padding: '12px 14px' }}>Source</th>
                    <th style={{ padding: '12px 14px' }}>Priority</th>
                    <th style={{ padding: '12px 14px' }}>Status</th>
                    <th style={{ padding: '12px 14px', textAlign: 'right' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {data.tickets.map((t) => (
                    <tr key={t.id} style={{ borderBottom: '1px solid var(--cp-border)' }}>
                      <td style={{ padding: '12px 14px' }}>
                        <div style={{ fontWeight: 600 }}>{t.subject}</div>
                        <div style={{ fontSize: 11, color: 'var(--cp-text-muted)' }}>{t.id}</div>
                      </td>
                      <td style={{ padding: '12px 14px' }}>{t.source}</td>
                      <td style={{ padding: '12px 14px' }}><span className="cp-badge cp-badge-primary">{t.priority || 'Medium'}</span></td>
                      <td style={{ padding: '12px 14px' }}><span className="cp-badge cp-badge-warning">{t.status || 'Open'}</span></td>
                      <td style={{ padding: '12px 14px', textAlign: 'right' }}>
                        <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => setActiveTicket(t)}>Open</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {tab === 'departments' && (
        <div className="cp-grid-2">
          <div className="cp-card">
            <h3 style={{ margin: '0 0 10px', fontSize: 15, fontWeight: 700 }}>Support Departments</h3>
            {(data.departments || []).map((d) => (
              <div key={d} style={{ padding: '8px 0', borderBottom: '1px solid var(--cp-border)', fontSize: 13 }}>{d}</div>
            ))}
          </div>
          <div className="cp-card">
            <h3 style={{ margin: '0 0 10px', fontSize: 15, fontWeight: 700 }}>Support Agents</h3>
            {(data.agents || []).map((a) => (
              <div key={a.id} style={{ padding: '8px 0', borderBottom: '1px solid var(--cp-border)', fontSize: 13 }}>
                <strong>{a.fullName}</strong> ({a.role})
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'sla' && (
        <div className="cp-card">
          <h3 style={{ margin: '0 0 12px', fontSize: 16, fontWeight: 700 }}>SLA Targets</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
            {Object.entries(data.slaConfig || {}).map(([prio, cfg]) => (
              <div key={prio} className="cp-card" style={{ padding: 12 }}>
                <div style={{ fontWeight: 700 }}>{prio}</div>
                <div style={{ fontSize: 12, color: 'var(--cp-text-muted)' }}>First Response: {cfg.firstResponseMins} mins</div>
                <div style={{ fontSize: 12, color: 'var(--cp-text-muted)' }}>Resolution: {cfg.resolutionHours} hrs</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'kb' && (
        <div className="cp-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <form onSubmit={handleCreateKb} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <input className="cp-input" placeholder="Article title..." value={kbForm.title} onChange={(e) => setKbForm({ ...kbForm, title: e.target.value })} required />
            <textarea className="cp-input" rows={3} placeholder="Article content..." value={kbForm.content} onChange={(e) => setKbForm({ ...kbForm, content: e.target.value })} required />
            <button type="submit" className="cp-btn cp-btn-primary cp-btn-sm" style={{ alignSelf: 'flex-start' }}><Plus size={14} /> Publish Article</button>
          </form>
          {(data.kbArticles || []).map((a) => (
            <div key={a.id} style={{ padding: 10, border: '1px solid var(--cp-border)', borderRadius: 8, fontSize: 13 }}>
              <strong>{a.title}</strong> • {a.category}
            </div>
          ))}
        </div>
      )}

      {createModal && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1100, background: 'rgba(15,23,42,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
          <form className="cp-card" style={{ width: '100%', maxWidth: 440, display: 'flex', flexDirection: 'column', gap: 10 }} onSubmit={handleCreateTicket}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>Create Support Ticket</h3>
              <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => setCreateModal(false)}><X size={16} /></button>
            </div>
            <input className="cp-input" placeholder="Subject" value={newTicket.subject} onChange={(e) => setNewTicket({ ...newTicket, subject: e.target.value })} required />
            <input type="email" className="cp-input" placeholder="User Email" value={newTicket.userEmail} onChange={(e) => setNewTicket({ ...newTicket, userEmail: e.target.value })} />
            <select className="cp-select" value={newTicket.priority} onChange={(e) => setNewTicket({ ...newTicket, priority: e.target.value })}>
              <option value="Critical">Critical</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
            <textarea className="cp-input" rows={3} placeholder="Description..." value={newTicket.description} onChange={(e) => setNewTicket({ ...newTicket, description: e.target.value })} required />
            <button type="submit" className="cp-btn cp-btn-primary cp-btn-sm">Create Ticket</button>
          </form>
        </div>
      )}

      {activeTicket && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1100, background: 'rgba(15,23,42,0.45)', display: 'flex', justifyContent: 'flex-end' }} onClick={() => setActiveTicket(null)}>
          <div style={{ width: '100%', maxWidth: 500, background: '#fff', height: '100%', overflowY: 'auto', padding: 24, display: 'flex', flexDirection: 'column', gap: 12 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>{activeTicket.subject}</h3>
              <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => setActiveTicket(null)}><X size={16} /></button>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <select className="cp-input" value={activeTicket.status || 'Open'} onChange={(e) => handleUpdateTicket(activeTicket.id, { status: e.target.value })}>
                <option value="Open">Open</option>
                <option value="In Progress">In Progress</option>
                <option value="Waiting for Customer">Waiting for Customer</option>
                <option value="Resolved">Resolved</option>
                <option value="Closed">Closed</option>
              </select>
            </div>
            <div style={{ fontSize: 13, color: 'var(--cp-text-muted)' }}>{activeTicket.description}</div>
            <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 8 }}>
              {(activeTicket.messages || []).map((m) => (
                <div key={m.id} style={{ padding: 10, borderRadius: 8, background: m.isInternal ? '#fef3c7' : '#f8fafc', fontSize: 12 }}>
                  <div style={{ fontWeight: 600 }}>{m.senderRole} {m.isInternal ? '(Internal Note)' : ''}</div>
                  <div>{m.message}</div>
                </div>
              ))}
            </div>
            <form onSubmit={handleReply} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <label style={{ fontSize: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
                <input type="checkbox" checked={isInternal} onChange={(e) => setIsInternal(e.target.checked)} /> Internal Private Note
              </label>
              <div style={{ display: 'flex', gap: 8 }}>
                <input className="cp-input" style={{ flex: 1 }} placeholder="Write a reply..." value={replyText} onChange={(e) => setReplyText(e.target.value)} />
                <button type="submit" className="cp-btn cp-btn-primary cp-btn-sm"><Send size={14} /></button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
