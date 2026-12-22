import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  Archive,
  BarChart3,
  Clock,
  Download,
  FileText,
  Mail,
  MessageSquare,
  Plus,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Star,
  X,
} from 'lucide-react';
import { useCompanyAuth } from '../context/CompanyAuthContext';

const TABS = ['Messaging Center', 'Message Templates', 'Recruitment Audit Logs', 'Report Builder & Schedules'];
const FOLDERS = [
  { id: 'all', label: 'All' },
  { id: 'candidate', label: 'Candidate' },
  { id: 'team', label: 'Team' },
  { id: 'unread', label: 'Unread' },
  { id: 'starred', label: 'Starred' },
  { id: 'archived', label: 'Archived' },
  { id: 'sent', label: 'Sent' },
];

export default function CompanyCommunication() {
  const { apiFetch } = useCompanyAuth();

  const [tab, setTab] = useState('Messaging Center');
  const [data, setData] = useState({
    messages: [],
    auditLogs: [],
    templates: [],
    scheduledReports: [],
    stats: { totalMessages: 0, unreadMessages: 0, pendingReplies: 0, auditCount: 0 },
  });
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  // Filters
  const [folder, setFolder] = useState('all');
  const [search, setSearch] = useState('');
  const [auditSearch, setAuditSearch] = useState('');

  // Compose Modal
  const [composeOpen, setComposeOpen] = useState(false);
  const [msgForm, setMsgForm] = useState({
    recipientType: 'candidate',
    candidateId: '',
    recipientName: '',
    subject: '',
    priority: 'Normal',
    text: '',
  });

  // Template Form
  const [tplForm, setTplForm] = useState({ name: '', category: 'Interview Invitation', subject: '', body: '' });

  // Report Builder
  const [reportCat, setReportCat] = useState('Recruitment Overview');
  const [generatedReport, setGeneratedReport] = useState(null);
  const [schedForm, setSchedForm] = useState({ category: 'Recruitment Overview', frequency: 'Weekly', recipients: '' });

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('folder', folder);
      if (search) params.set('search', search);
      if (auditSearch) params.set('auditSearch', auditSearch);

      const res = await apiFetch(`/api/company/communication?${params.toString()}`);
      setData(res);
    } catch (e) {
      showToast(e?.message || 'Failed to load communication data', 'error');
    } finally {
      setLoading(false);
    }
  }, [apiFetch, folder, search, auditSearch]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!msgForm.text.trim()) return;
    try {
      await apiFetch('/api/company/communication/messages', {
        method: 'POST',
        body: JSON.stringify(msgForm),
      });
      showToast('Message sent successfully.');
      setComposeOpen(false);
      setMsgForm({ recipientType: 'candidate', candidateId: '', recipientName: '', subject: '', priority: 'Normal', text: '' });
      loadAll();
    } catch (err) {
      showToast(err?.message || 'Failed to send message', 'error');
    }
  };

  const updateMsgState = async (id, patch) => {
    try {
      await apiFetch(`/api/company/communication/messages/${id}/state`, {
        method: 'POST',
        body: JSON.stringify(patch),
      });
      loadAll();
    } catch {
      // ignore
    }
  };

  const handleCreateTemplate = async (e) => {
    e.preventDefault();
    if (!tplForm.name || !tplForm.body) return;
    try {
      await apiFetch('/api/company/communication/templates', {
        method: 'POST',
        body: JSON.stringify(tplForm),
      });
      showToast('Message template saved.');
      setTplForm({ name: '', category: 'Interview Invitation', subject: '', body: '' });
      loadAll();
    } catch (err) {
      showToast(err?.message || 'Failed to save template', 'error');
    }
  };

  const handleGenerateReport = async () => {
    try {
      const res = await apiFetch(`/api/company/communication/reports/generate?category=${encodeURIComponent(reportCat)}`);
      setGeneratedReport(res.report);
      showToast('Report generated from live database.');
      loadAll();
    } catch (err) {
      showToast(err?.message || 'Failed to generate report', 'error');
    }
  };

  const handleScheduleReport = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/api/company/communication/reports/schedule', {
        method: 'POST',
        body: JSON.stringify(schedForm),
      });
      showToast('Report schedule saved.');
      loadAll();
    } catch (err) {
      showToast(err?.message || 'Failed to schedule report', 'error');
    }
  };

  const exportAuditCSV = () => {
    const headers = ['Action', 'Details', 'Actor', 'Timestamp'];
    const rows = (data.auditLogs || []).map((l) => [
      l.action,
      `"${(l.details || '').replace(/"/g, '""')}"`,
      l.userId || 'System',
      l.timestamp || '',
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `jobnest-audit-logs-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const stats = data.stats || { totalMessages: 0, unreadMessages: 0, pendingReplies: 0, auditCount: 0 };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {toast && (
        <div
          style={{
            position: 'fixed',
            bottom: 24,
            right: 24,
            zIndex: 90,
            padding: '12px 18px',
            borderRadius: 10,
            background: toast.type === 'error' ? 'var(--cp-error)' : 'var(--cp-text)',
            color: '#fff',
            fontSize: 13.5,
            fontWeight: 600,
            boxShadow: 'var(--cp-shadow-md)',
          }}
        >
          {toast.msg}
        </div>
      )}

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 800, margin: 0 }}>Communication &amp; Reports</h1>
          <p style={{ fontSize: 13.5, color: 'var(--cp-text-muted)', margin: '4px 0 0' }}>
            Manage recruitment conversations, team collaboration, audit activities, and business reports in one place.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="cp-btn cp-btn-secondary" onClick={exportAuditCSV}>
            <Download size={15} /> Export Reports
          </button>
          <button type="button" className="cp-btn cp-btn-secondary" onClick={() => setTab('Report Builder & Schedules')}>
            <BarChart3 size={15} /> Create Report
          </button>
          <button type="button" className="cp-btn cp-btn-primary" onClick={() => setComposeOpen(true)}>
            <Plus size={15} /> Compose Message
          </button>
        </div>
      </div>

      {/* 4 Communication Overview KPI Cards */}
      <div className="cp-grid-4">
        {[
          { label: 'Total Messages', value: stats.totalMessages, icon: MessageSquare, color: 'var(--cp-primary)' },
          { label: 'Unread Messages', value: stats.unreadMessages, icon: Mail, color: 'var(--cp-info)' },
          { label: 'Pending Replies', value: stats.pendingReplies, icon: Clock, color: 'var(--cp-warning)' },
          { label: 'Audit Activities', value: stats.auditCount, icon: ShieldCheck, color: 'var(--cp-success)' },
        ].map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className="cp-card" style={{ padding: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: 12, color: 'var(--cp-text-muted)', fontWeight: 600 }}>{c.label}</div>
                <div style={{ fontSize: 24, fontWeight: 800, marginTop: 4 }}>{c.value}</div>
              </div>
              <Icon size={20} color={c.color} />
            </div>
          );
        })}
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 6, borderBottom: '1px solid var(--cp-border)', paddingBottom: 8, overflowX: 'auto' }}>
        {TABS.map((t) => (
          <button
            key={t}
            type="button"
            className={`cp-btn cp-btn-sm ${tab === t ? 'cp-btn-primary' : 'cp-btn-secondary'}`}
            onClick={() => setTab(t)}
          >
            {t}
          </button>
        ))}
      </div>

      {/* TAB 1: MESSAGING CENTER */}
      {tab === 'Messaging Center' && (
        <div className="cp-card">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 14, alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {FOLDERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  className={`cp-btn cp-btn-sm ${folder === f.id ? 'cp-btn-primary' : 'cp-btn-secondary'}`}
                  onClick={() => setFolder(f.id)}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <div style={{ position: 'relative', width: 260 }}>
              <Search size={14} style={{ position: 'absolute', left: 10, top: 12, color: 'var(--cp-text-muted)' }} />
              <input className="cp-input" style={{ paddingLeft: 32 }} placeholder="Search messages..." value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
          </div>

          {loading ? (
            <p style={{ color: 'var(--cp-text-muted)', fontSize: 13.5 }}>Loading messages...</p>
          ) : data.messages.length === 0 ? (
            <div style={{ padding: 36, textAlign: 'center', color: 'var(--cp-text-muted)' }}>
              No conversations yet. Start communicating with your candidates or hiring team.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {data.messages.map((m) => (
                <div
                  key={m.id}
                  style={{
                    padding: 12,
                    border: '1px solid var(--cp-border)',
                    borderRadius: 10,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 12,
                    background: m.read ? '#fff' : 'var(--cp-primary-light)',
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                      <strong style={{ fontSize: 14 }}>{m.subject || 'Recruitment Update'}</strong>
                      <span className="cp-badge cp-badge-neutral">{m.recipientType === 'team' ? 'Team' : 'Candidate'}</span>
                      {m.priority === 'High' && <span className="cp-badge cp-badge-danger">High</span>}
                    </div>
                    <div style={{ fontSize: 13, color: 'var(--cp-text-muted)', marginTop: 2 }}>
                      To: <strong>{m.recipientName || m.candidateId}</strong> • {m.text}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                    <span style={{ fontSize: 11.5, color: 'var(--cp-text-muted)' }}>{new Date(m.createdAt).toLocaleDateString()}</span>
                    <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => updateMsgState(m.id, { starred: !m.starred })} title="Star">
                      <Star size={13} color={m.starred ? '#D97706' : 'currentColor'} />
                    </button>
                    <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => updateMsgState(m.id, { archived: !m.archived })} title="Archive">
                      <Archive size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: MESSAGE TEMPLATES */}
      {tab === 'Message Templates' && (
        <div className="cp-grid-2">
          <div className="cp-card">
            <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 12 }}>Create Message Template</h3>
            <form onSubmit={handleCreateTemplate} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div><label className="cp-label">Template Name *</label><input className="cp-input" value={tplForm.name} onChange={(e) => setTplForm({ ...tplForm, name: e.target.value })} /></div>
              <div>
                <label className="cp-label">Category</label>
                <select className="cp-select" value={tplForm.category} onChange={(e) => setTplForm({ ...tplForm, category: e.target.value })}>
                  {['Application Received', 'Application Shortlisted', 'Interview Invitation', 'Offer Released', 'Application Rejected'].map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div><label className="cp-label">Subject</label><input className="cp-input" value={tplForm.subject} onChange={(e) => setTplForm({ ...tplForm, subject: e.target.value })} /></div>
              <div><label className="cp-label">Body *</label><textarea className="cp-textarea" rows={4} value={tplForm.body} onChange={(e) => setTplForm({ ...tplForm, body: e.target.value })} /></div>
              <button type="submit" className="cp-btn cp-btn-primary btn-sm">Save Template</button>
            </form>
          </div>
          <div className="cp-card">
            <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 12 }}>Saved Templates ({data.templates.length})</h3>
            {data.templates.length === 0 ? (
              <p style={{ color: 'var(--cp-text-muted)', fontSize: 13.5 }}>No templates created yet.</p>
            ) : (
              data.templates.map((t) => (
                <div key={t.id} style={{ padding: 12, border: '1px solid var(--cp-border)', borderRadius: 8, marginBottom: 8 }}>
                  <div style={{ fontWeight: 700 }}>{t.name} <span className="cp-badge cp-badge-purple">{t.category}</span></div>
                  <div style={{ fontSize: 12.5, color: 'var(--cp-text-muted)', marginTop: 4 }}>{t.body}</div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 3: RECRUITMENT AUDIT LOGS */}
      {tab === 'Recruitment Audit Logs' && (
        <div className="cp-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 10 }}>
            <h3 style={{ fontSize: 16, fontWeight: 700, margin: 0 }}>Recruitment Audit Reports</h3>
            <div style={{ display: 'flex', gap: 8 }}>
              <input className="cp-input" style={{ width: 220 }} placeholder="Search audit logs..." value={auditSearch} onChange={(e) => setAuditSearch(e.target.value)} />
              <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={exportAuditCSV}><Download size={14} /> Export CSV</button>
            </div>
          </div>
          <div className="cp-table-wrap">
            <table className="cp-table">
              <thead>
                <tr>
                  <th>Activity</th>
                  <th>Details</th>
                  <th>Performed By</th>
                  <th>Date &amp; Time</th>
                </tr>
              </thead>
              <tbody>
                {data.auditLogs.length === 0 ? (
                  <tr><td colSpan={4} style={{ textAlign: 'center', padding: 32, color: 'var(--cp-text-muted)' }}>No recruitment activity has been recorded for the selected period.</td></tr>
                ) : (
                  data.auditLogs.map((l) => (
                    <tr key={l.id}>
                      <td><span className="cp-badge cp-badge-info">{l.action}</span></td>
                      <td>{l.details}</td>
                      <td>{l.userId || 'System'}</td>
                      <td>{l.timestamp ? new Date(l.timestamp).toLocaleString() : '—'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: REPORT BUILDER & SCHEDULES */}
      {tab === 'Report Builder & Schedules' && (
        <div className="cp-grid-2">
          <div className="cp-card">
            <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 12 }}>Recruitment Report Builder</h3>
            <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
              <select className="cp-select" style={{ flex: 1 }} value={reportCat} onChange={(e) => setReportCat(e.target.value)}>
                {['Recruitment Overview', 'Job Performance', 'Candidate Applications', 'Interview Performance', 'Offer & Hiring Performance'].map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <button type="button" className="cp-btn cp-btn-primary" onClick={handleGenerateReport}>Generate</button>
            </div>
            {generatedReport ? (
              <div style={{ padding: 14, background: 'var(--cp-bg)', borderRadius: 10 }}>
                <div style={{ fontWeight: 700, marginBottom: 8 }}>{generatedReport.category}</div>
                <div className="cp-grid-2" style={{ fontSize: 13 }}>
                  <div>Total Jobs: <strong>{generatedReport.metrics.totalJobs}</strong></div>
                  <div>Active Jobs: <strong>{generatedReport.metrics.activeJobs}</strong></div>
                  <div>Applications: <strong>{generatedReport.metrics.totalApplications}</strong></div>
                  <div>Shortlisted: <strong>{generatedReport.metrics.shortlisted}</strong></div>
                  <div>Interviews: <strong>{generatedReport.metrics.interviewsScheduled}</strong></div>
                  <div>Offers Released: <strong>{generatedReport.metrics.offersReleased}</strong></div>
                  <div>Offers Accepted: <strong>{generatedReport.metrics.offersAccepted}</strong></div>
                  <div>Hired: <strong>{generatedReport.metrics.hired}</strong></div>
                </div>
              </div>
            ) : (
              <p style={{ fontSize: 13, color: 'var(--cp-text-muted)' }}>Select a category and click Generate to view live metrics.</p>
            )}
          </div>

          <div className="cp-card">
            <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 12 }}>Scheduled Reports ({data.scheduledReports.length})</h3>
            <form onSubmit={handleScheduleReport} style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 14 }}>
              <div className="cp-grid-2">
                <select className="cp-select" value={schedForm.category} onChange={(e) => setSchedForm({ ...schedForm, category: e.target.value })}>
                  <option value="Recruitment Overview">Recruitment Overview</option>
                  <option value="Recruitment Audit">Recruitment Audit</option>
                </select>
                <select className="cp-select" value={schedForm.frequency} onChange={(e) => setSchedForm({ ...schedForm, frequency: e.target.value })}>
                  <option value="Daily">Daily</option>
                  <option value="Weekly">Weekly</option>
                  <option value="Monthly">Monthly</option>
                </select>
              </div>
              <input className="cp-input" placeholder="Recipient emails..." value={schedForm.recipients} onChange={(e) => setSchedForm({ ...schedForm, recipients: e.target.value })} />
              <button type="submit" className="cp-btn cp-btn-secondary btn-sm">Schedule Report</button>
            </form>
            {data.scheduledReports.map((s) => (
              <div key={s.id} style={{ padding: 8, borderBottom: '1px solid var(--cp-border)', fontSize: 12.5, display: 'flex', justifyContent: 'space-between' }}>
                <span><strong>{s.category}</strong> ({s.frequency})</span>
                <span className="cp-badge cp-badge-success">Active</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Compose Message Modal */}
      {composeOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(23,21,43,0.5)', zIndex: 80, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
          <div className="cp-card" style={{ width: '100%', maxWidth: 560 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h2 style={{ fontSize: 18, fontWeight: 700, margin: 0 }}>Compose Message</h2>
              <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => setComposeOpen(false)}><X size={15} /></button>
            </div>
            <form onSubmit={handleSendMessage} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div className="cp-grid-2">
                <div>
                  <label className="cp-label">Recipient Type</label>
                  <select className="cp-select" value={msgForm.recipientType} onChange={(e) => setMsgForm({ ...msgForm, recipientType: e.target.value })}>
                    <option value="candidate">Candidate</option>
                    <option value="team">Internal Team</option>
                  </select>
                </div>
                <div>
                  <label className="cp-label">Priority</label>
                  <select className="cp-select" value={msgForm.priority} onChange={(e) => setMsgForm({ ...msgForm, priority: e.target.value })}>
                    <option value="Normal">Normal</option>
                    <option value="High">High</option>
                  </select>
                </div>
              </div>
              <div><label className="cp-label">Recipient Name / Email</label><input className="cp-input" value={msgForm.recipientName} onChange={(e) => setMsgForm({ ...msgForm, recipientName: e.target.value })} /></div>
              <div><label className="cp-label">Subject</label><input className="cp-input" value={msgForm.subject} onChange={(e) => setMsgForm({ ...msgForm, subject: e.target.value })} /></div>
              <div><label className="cp-label">Message *</label><textarea className="cp-textarea" rows={4} value={msgForm.text} onChange={(e) => setMsgForm({ ...msgForm, text: e.target.value })} /></div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button type="button" className="cp-btn cp-btn-secondary" onClick={() => setComposeOpen(false)}>Cancel</button>
                <button type="submit" className="cp-btn cp-btn-primary"><Send size={14} /> Send</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
