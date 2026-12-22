import { useCallback, useEffect, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  FileText,
  Plus,
  Search,
  Send,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { useCompanyAuth } from '../context/CompanyAuthContext';

const TABS = ['All Offers', 'Create Offer', 'Pending Responses', 'Offer Templates'];

const STATUS_BADGE = {
  Draft: 'cp-badge-neutral',
  'Pending Approval': 'cp-badge-warning',
  Approved: 'cp-badge-info',
  Sent: 'cp-badge-purple',
  Viewed: 'cp-badge-info',
  'Under Negotiation': 'cp-badge-warning',
  Accepted: 'cp-badge-success',
  Rejected: 'cp-badge-danger',
  Withdrawn: 'cp-badge-neutral',
  Expired: 'cp-badge-danger',
  Joined: 'cp-badge-success',
};

export default function CompanyOffers() {
  const { apiFetch, company } = useCompanyAuth();

  const [tab, setTab] = useState('All Offers');
  const [offers, setOffers] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [applications, setApplications] = useState([]);
  const [stats, setStats] = useState({
    total: 0, draft: 0, pendingApproval: 0, sent: 0, awaitingResponse: 0,
    accepted: 0, rejected: 0, withdrawn: 0, expired: 0, joined: 0,
  });
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  // Filters
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  // Create Offer Form
  const [form, setForm] = useState({
    candidateId: '',
    candidateName: '',
    candidateEmail: '',
    candidatePhone: '',
    jobTitle: '',
    department: 'Engineering',
    employmentType: 'Full-time',
    workLocation: '',
    reportingManager: '',
    salary: '',
    basicSalary: '',
    hra: '',
    variablePay: '',
    joiningBonus: '',
    joiningDate: '',
    probationPeriod: '3 Months',
    expiryDate: '',
    terms: '',
    notes: '',
  });
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  // Modals
  const [activeOffer, setActiveOffer] = useState(null);
  const [negForm, setNegForm] = useState({ revisedSalary: '', reason: '' });
  const [tplForm, setTplForm] = useState({ name: '', type: 'Permanent Employment Offer', body: '' });

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (statusFilter !== 'All') params.set('status', statusFilter);

      const [offRes, appRes] = await Promise.all([
        apiFetch(`/api/company/offers?${params.toString()}`),
        apiFetch('/api/company/applications').catch(() => ({ applications: [] })),
      ]);
      setOffers(offRes.offers || []);
      setTemplates(offRes.templates || []);
      if (offRes.stats) setStats(offRes.stats);
      setApplications(appRes.applications || []);
    } catch (e) {
      showToast(e?.message || 'Failed to load offers', 'error');
    } finally {
      setLoading(false);
    }
  }, [apiFetch, search, statusFilter]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleCreateOffer = async (status) => {
    setFormError('');
    if (!form.candidateName || !form.jobTitle || !form.salary) {
      setFormError('Candidate Name, Job Title, and Offered CTC are required.');
      return;
    }
    setSaving(true);
    try {
      await apiFetch('/api/company/offers', {
        method: 'POST',
        body: JSON.stringify({ ...form, status }),
      });
      showToast(`Offer ${status === 'Draft' ? 'saved as draft' : status === 'Pending Approval' ? 'submitted for approval' : 'sent'} successfully.`);
      setForm({
        candidateId: '', candidateName: '', candidateEmail: '', candidatePhone: '', jobTitle: '',
        department: 'Engineering', employmentType: 'Full-time', workLocation: '', reportingManager: '',
        salary: '', basicSalary: '', hra: '', variablePay: '', joiningBonus: '', joiningDate: '',
        probationPeriod: '3 Months', expiryDate: '', terms: '', notes: '',
      });
      setTab('All Offers');
      loadAll();
    } catch (err) {
      setFormError(err?.message || 'Failed to create offer.');
    } finally {
      setSaving(false);
    }
  };

  const updateOfferStatus = async (id, status, comment = '') => {
    try {
      const res = await apiFetch(`/api/company/offers/${id}/status`, {
        method: 'POST',
        body: JSON.stringify({ status, comment }),
      });
      showToast(`Offer marked as ${status}.`);
      if (activeOffer?.id === id) setActiveOffer(res.offer);
      loadAll();
    } catch (e) {
      showToast(e?.message || 'Status update failed', 'error');
    }
  };

  const handleNegotiate = async (e) => {
    e.preventDefault();
    if (!activeOffer || !negForm.revisedSalary) return;
    try {
      const res = await apiFetch(`/api/company/offers/${activeOffer.id}/negotiate`, {
        method: 'POST',
        body: JSON.stringify(negForm),
      });
      showToast('Compensation revised.');
      setActiveOffer(res.offer);
      setNegForm({ revisedSalary: '', reason: '' });
      loadAll();
    } catch (e) {
      showToast(e?.message || 'Negotiation update failed', 'error');
    }
  };

  const handleCreateTemplate = async (e) => {
    e.preventDefault();
    if (!tplForm.name || !tplForm.body) return;
    try {
      await apiFetch('/api/company/offer-templates', {
        method: 'POST',
        body: JSON.stringify(tplForm),
      });
      showToast('Offer template created.');
      setTplForm({ name: '', type: 'Permanent Employment Offer', body: '' });
      loadAll();
    } catch (e) {
      showToast(e?.message || 'Failed to create template', 'error');
    }
  };

  const exportCSV = () => {
    const headers = ['Offer ID', 'Candidate', 'Email', 'Job Title', 'Department', 'Offered CTC', 'Joining Date', 'Expiry Date', 'Status'];
    const rows = offers.map((o) => [
      o.offerCode || o.id,
      `"${(o.candidateName || '').replace(/"/g, '""')}"`,
      o.candidateEmail || '',
      `"${(o.jobTitle || '').replace(/"/g, '""')}"`,
      o.department || '',
      `"${(o.salary || '').replace(/"/g, '""')}"`,
      o.joiningDate || '',
      o.expiryDate || '',
      o.status,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `jobnest-offers-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const kpiCards = [
    { label: 'Total Offers', value: stats.total, filter: 'All', icon: Award, color: 'var(--cp-primary)' },
    { label: 'Drafts', value: stats.draft, filter: 'Draft', icon: FileText, color: 'var(--cp-text-muted)' },
    { label: 'Pending Approval', value: stats.pendingApproval, filter: 'Pending Approval', icon: Clock, color: 'var(--cp-warning)' },
    { label: 'Offers Sent', value: stats.sent, filter: 'Sent', icon: Send, color: 'var(--cp-info)' },
    { label: 'Awaiting Response', value: stats.awaitingResponse, filter: 'Sent', icon: Clock, color: 'var(--cp-secondary)' },
    { label: 'Accepted', value: stats.accepted, filter: 'Accepted', icon: CheckCircle2, color: 'var(--cp-success)' },
    { label: 'Rejected', value: stats.rejected, filter: 'Rejected', icon: XCircle, color: 'var(--cp-error)' },
    { label: 'Joined', value: stats.joined, filter: 'Joined', icon: Users, color: 'var(--cp-success)' },
  ];

  const pendingOffers = offers.filter((o) => ['Sent', 'Viewed', 'Under Negotiation'].includes(o.status));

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
          <h1 style={{ fontSize: 22, fontWeight: 800, margin: 0 }}>Offers &amp; Hiring</h1>
          <p style={{ fontSize: 13.5, color: 'var(--cp-text-muted)', margin: '4px 0 0' }}>
            Generate offers, manage approvals, track candidate responses, and confirm joining.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" className="cp-btn cp-btn-secondary" onClick={exportCSV} disabled={offers.length === 0}>
            <Download size={15} /> Export CSV
          </button>
          <button type="button" className="cp-btn cp-btn-primary" onClick={() => setTab('Create Offer')}>
            <Plus size={15} /> Create Offer
          </button>
        </div>
      </div>

      {/* 8 KPI Cards */}
      <div className="cp-grid-4">
        {kpiCards.map((c) => {
          const Icon = c.icon;
          return (
            <div
              key={c.label}
              className="cp-card"
              onClick={() => { setStatusFilter(c.filter); setTab('All Offers'); }}
              style={{ padding: 14, cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
            >
              <div>
                <div style={{ fontSize: 12, color: 'var(--cp-text-muted)', fontWeight: 600 }}>{c.label}</div>
                <div style={{ fontSize: 22, fontWeight: 800, marginTop: 4 }}>{c.value}</div>
              </div>
              <Icon size={18} color={c.color} />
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

      {/* TAB 1: ALL OFFERS */}
      {tab === 'All Offers' && (
        <div className="cp-card">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 14, alignItems: 'center' }}>
            <div style={{ position: 'relative', flex: 1, minWidth: 220 }}>
              <Search size={15} style={{ position: 'absolute', left: 12, top: 11, color: 'var(--cp-text-muted)' }} />
              <input className="cp-input" style={{ paddingLeft: 34 }} placeholder="Search by candidate, email, job, or offer ID..." value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <select className="cp-select" style={{ width: 165 }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              {['All', 'Draft', 'Pending Approval', 'Approved', 'Sent', 'Under Negotiation', 'Accepted', 'Rejected', 'Withdrawn', 'Expired', 'Joined'].map((s) => (
                <option key={s} value={s}>{s === 'All' ? 'All Statuses' : s}</option>
              ))}
            </select>
            <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => { setSearch(''); setStatusFilter('All'); }}>Clear</button>
          </div>

          <div className="cp-table-wrap">
            <table className="cp-table">
              <thead>
                <tr>
                  <th>Offer ID</th>
                  <th>Candidate</th>
                  <th>Job Title</th>
                  <th>Department</th>
                  <th>Offered CTC</th>
                  <th>Joining Date</th>
                  <th>Expiry Date</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={9} style={{ textAlign: 'center', padding: 32, color: 'var(--cp-text-muted)' }}>Loading offers...</td></tr>
                ) : offers.length === 0 ? (
                  <tr><td colSpan={9} style={{ textAlign: 'center', padding: 36, color: 'var(--cp-text-muted)' }}>No offers found.</td></tr>
                ) : (
                  offers.map((o) => (
                    <tr key={o.id}>
                      <td style={{ fontWeight: 700, color: 'var(--cp-primary)' }}>{o.offerCode || o.id.slice(0, 8)}</td>
                      <td style={{ fontWeight: 600 }}>{o.candidateName}</td>
                      <td>{o.jobTitle}</td>
                      <td>{o.department || 'General'}</td>
                      <td><strong>{o.salary}</strong></td>
                      <td>{o.joiningDate || '—'}</td>
                      <td>{o.expiryDate || '—'}</td>
                      <td><span className={`cp-badge ${STATUS_BADGE[o.status] || 'cp-badge-neutral'}`}>{o.status}</span></td>
                      <td>
                        <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => setActiveOffer(o)}>
                          <Eye size={14} /> Manage
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: CREATE OFFER */}
      {tab === 'Create Offer' && (
        <div className="cp-card">
          <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 14 }}>Create Job Offer</h2>
          {formError && <div style={{ padding: 10, background: 'var(--cp-error-bg)', color: 'var(--cp-error)', borderRadius: 8, marginBottom: 14, fontSize: 13 }}>{formError}</div>}
          <div className="cp-grid-3">
            <div>
              <label className="cp-label">Select Applicant (Optional)</label>
              <select
                className="cp-select"
                value={form.candidateId}
                onChange={(e) => {
                  const app = applications.find((a) => a.id === e.target.value);
                  if (app) {
                    setForm({
                      ...form,
                      candidateId: app.candidateId || app.id,
                      candidateName: app.candidateName,
                      candidateEmail: app.candidateEmail || '',
                      candidatePhone: app.candidatePhone || '',
                      jobTitle: app.jobTitle,
                      department: app.department || 'Engineering',
                    });
                  }
                }}
              >
                <option value="">-- Manual Entry --</option>
                {applications.map((a) => <option key={a.id} value={a.id}>{a.candidateName} — {a.jobTitle}</option>)}
              </select>
            </div>
            <div><label className="cp-label">Candidate Name *</label><input className="cp-input" value={form.candidateName} onChange={(e) => setForm({ ...form, candidateName: e.target.value })} /></div>
            <div><label className="cp-label">Candidate Email</label><input type="email" className="cp-input" value={form.candidateEmail} onChange={(e) => setForm({ ...form, candidateEmail: e.target.value })} /></div>
            <div><label className="cp-label">Job Title *</label><input className="cp-input" value={form.jobTitle} onChange={(e) => setForm({ ...form, jobTitle: e.target.value })} /></div>
            <div><label className="cp-label">Department</label><input className="cp-input" value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} /></div>
            <div><label className="cp-label">Offered Annual CTC *</label><input className="cp-input" placeholder="e.g., ₹20L or $120,000" value={form.salary} onChange={(e) => setForm({ ...form, salary: e.target.value })} /></div>
            <div><label className="cp-label">Basic Salary</label><input className="cp-input" value={form.basicSalary} onChange={(e) => setForm({ ...form, basicSalary: e.target.value })} /></div>
            <div><label className="cp-label">Variable Pay / Bonus</label><input className="cp-input" value={form.variablePay} onChange={(e) => setForm({ ...form, variablePay: e.target.value })} /></div>
            <div><label className="cp-label">Joining Bonus</label><input className="cp-input" value={form.joiningBonus} onChange={(e) => setForm({ ...form, joiningBonus: e.target.value })} /></div>
            <div><label className="cp-label">Proposed Joining Date</label><input type="date" className="cp-input" value={form.joiningDate} onChange={(e) => setForm({ ...form, joiningDate: e.target.value })} /></div>
            <div><label className="cp-label">Offer Expiry Date</label><input type="date" className="cp-input" value={form.expiryDate} onChange={(e) => setForm({ ...form, expiryDate: e.target.value })} /></div>
            <div><label className="cp-label">Probation Period</label><input className="cp-input" value={form.probationPeriod} onChange={(e) => setForm({ ...form, probationPeriod: e.target.value })} /></div>
            <div style={{ gridColumn: '1 / -1' }}><label className="cp-label">Custom Offer Terms &amp; Conditions</label><textarea className="cp-textarea" rows={3} value={form.terms} onChange={(e) => setForm({ ...form, terms: e.target.value })} /></div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 18, paddingTop: 14, borderTop: '1px solid var(--cp-border)' }}>
            <button type="button" className="cp-btn cp-btn-secondary" disabled={saving} onClick={() => handleCreateOffer('Draft')}>Save as Draft</button>
            <button type="button" className="cp-btn cp-btn-secondary" disabled={saving} onClick={() => handleCreateOffer('Pending Approval')}>Submit for Approval</button>
            <button type="button" className="cp-btn cp-btn-primary" disabled={saving} onClick={() => handleCreateOffer('Sent')}><Send size={15} /> Send Offer</button>
          </div>
        </div>
      )}

      {/* TAB 3: PENDING RESPONSES */}
      {tab === 'Pending Responses' && (
        <div className="cp-card">
          <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 14 }}>Pending Candidate Responses ({pendingOffers.length})</h2>
          {pendingOffers.length === 0 ? (
            <p style={{ color: 'var(--cp-text-muted)', fontSize: 13.5 }}>No offers awaiting candidate response.</p>
          ) : (
            pendingOffers.map((o) => (
              <div key={o.id} style={{ padding: 14, border: '1px solid var(--cp-border)', borderRadius: 10, marginBottom: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                <div>
                  <div style={{ fontWeight: 700 }}>{o.candidateName} — {o.jobTitle}</div>
                  <div style={{ fontSize: 12.5, color: 'var(--cp-text-muted)' }}>CTC: {o.salary} • Expiry: {o.expiryDate || 'None'} • Status: {o.status}</div>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => setActiveOffer(o)}>Manage</button>
                  <button type="button" className="cp-btn cp-btn-danger cp-btn-sm" onClick={() => updateOfferStatus(o.id, 'Withdrawn')}>Withdraw</button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 4: OFFER TEMPLATES */}
      {tab === 'Offer Templates' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="cp-card">
            <h2 style={{ fontSize: 17, fontWeight: 700, marginBottom: 12 }}>Create Offer Template</h2>
            <form onSubmit={handleCreateTemplate} className="cp-grid-2">
              <div><label className="cp-label">Template Name *</label><input className="cp-input" value={tplForm.name} onChange={(e) => setTplForm({ ...tplForm, name: e.target.value })} /></div>
              <div>
                <label className="cp-label">Template Type</label>
                <select className="cp-select" value={tplForm.type} onChange={(e) => setTplForm({ ...tplForm, type: e.target.value })}>
                  {['Permanent Employment Offer', 'Contract Employment Offer', 'Internship Offer', 'Remote Employment Offer'].map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div style={{ gridColumn: '1 / -1' }}><label className="cp-label">Template Body *</label><textarea className="cp-textarea" rows={3} placeholder="Dear {{candidateName}}, we are pleased to offer you..." value={tplForm.body} onChange={(e) => setTplForm({ ...tplForm, body: e.target.value })} /></div>
              <div><button type="submit" className="cp-btn cp-btn-primary cp-btn-sm">Save Template</button></div>
            </form>
          </div>
          <div className="cp-card">
            <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 10 }}>Saved Templates ({templates.length})</h3>
            {templates.length === 0 ? (
              <p style={{ fontSize: 13.5, color: 'var(--cp-text-muted)' }}>No custom templates created yet.</p>
            ) : (
              templates.map((t) => (
                <div key={t.id} style={{ padding: 12, border: '1px solid var(--cp-border)', borderRadius: 8, marginBottom: 8 }}>
                  <div style={{ fontWeight: 700 }}>{t.name} <span className="cp-badge cp-badge-neutral">{t.type}</span></div>
                  <div style={{ fontSize: 12.5, color: 'var(--cp-text-muted)', marginTop: 4 }}>{t.body}</div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Offer Details, Approval, Negotiation & Letter Modal */}
      {activeOffer && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(23,21,43,0.5)', zIndex: 80, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
          <div className="cp-card" style={{ width: '100%', maxWidth: 820, maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14 }}>
              <div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <span className="cp-badge cp-badge-purple">{activeOffer.offerCode || activeOffer.id.slice(0, 8)}</span>
                  <span className={`cp-badge ${STATUS_BADGE[activeOffer.status] || 'cp-badge-neutral'}`}>{activeOffer.status}</span>
                </div>
                <h2 style={{ fontSize: 20, fontWeight: 800, margin: '6px 0 2px' }}>{activeOffer.candidateName} — {activeOffer.jobTitle}</h2>
                <div style={{ fontSize: 13, color: 'var(--cp-text-muted)' }}>{company?.name || 'Company'} • {activeOffer.department} • CTC: {activeOffer.salary}</div>
              </div>
              <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => setActiveOffer(null)}><X size={15} /></button>
            </div>

            {/* Lifecycle Actions */}
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', padding: 12, background: 'var(--cp-bg)', borderRadius: 10, marginBottom: 16 }}>
              {activeOffer.status === 'Pending Approval' && (
                <button type="button" className="cp-btn cp-btn-success cp-btn-sm" onClick={() => updateOfferStatus(activeOffer.id, 'Approved')}>Approve Offer</button>
              )}
              {['Draft', 'Approved'].includes(activeOffer.status) && (
                <button type="button" className="cp-btn cp-btn-primary cp-btn-sm" onClick={() => updateOfferStatus(activeOffer.id, 'Sent')}>Send Offer</button>
              )}
              {['Sent', 'Under Negotiation'].includes(activeOffer.status) && (
                <>
                  <button type="button" className="cp-btn cp-btn-success cp-btn-sm" onClick={() => updateOfferStatus(activeOffer.id, 'Accepted')}>Mark Accepted</button>
                  <button type="button" className="cp-btn cp-btn-danger cp-btn-sm" onClick={() => updateOfferStatus(activeOffer.id, 'Rejected')}>Mark Rejected</button>
                  <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => updateOfferStatus(activeOffer.id, 'Withdrawn')}>Withdraw</button>
                </>
              )}
              {activeOffer.status === 'Accepted' && (
                <button type="button" className="cp-btn cp-btn-primary cp-btn-sm" onClick={() => updateOfferStatus(activeOffer.id, 'Joined')}>Confirm Joining</button>
              )}
            </div>

            {/* Negotiation */}
            <form onSubmit={handleNegotiate} style={{ border: '1px solid var(--cp-border)', borderRadius: 10, padding: 14, marginBottom: 16 }}>
              <h4 style={{ fontSize: 14, fontWeight: 700, margin: '0 0 10px' }}>Compensation Negotiation</h4>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <input className="cp-input" style={{ width: 180 }} placeholder="Revised CTC" value={negForm.revisedSalary} onChange={(e) => setNegForm({ ...negForm, revisedSalary: e.target.value })} />
                <input className="cp-input" style={{ flex: 1 }} placeholder="Negotiation reason..." value={negForm.reason} onChange={(e) => setNegForm({ ...negForm, reason: e.target.value })} />
                <button type="submit" className="cp-btn cp-btn-secondary btn-sm">Revise Offer</button>
              </div>
            </form>

            {/* Activity Log */}
            {Array.isArray(activeOffer.activityLog) && activeOffer.activityLog.length > 0 && (
              <div>
                <h4 style={{ fontSize: 14, fontWeight: 700, marginBottom: 8 }}>Offer Activity Timeline</h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {activeOffer.activityLog.map((a) => (
                    <div key={a.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 10px', background: 'var(--cp-bg)', borderRadius: 8, fontSize: 12.5 }}>
                      <span><strong>{a.event}</strong> by {a.actor}</span>
                      <span style={{ color: 'var(--cp-text-muted)' }}>{new Date(a.timestamp).toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
