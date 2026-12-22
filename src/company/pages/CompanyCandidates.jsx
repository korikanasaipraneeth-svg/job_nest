import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  Archive,
  CheckCircle2,
  Database,
  Download,
  Eye,
  LayoutGrid,
  List,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  Upload,
  UserCheck,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { useCompanyAuth } from '../context/CompanyAuthContext';

const STATUS_OPTIONS = [
  'New',
  'Under Review',
  'Shortlisted',
  'Screening',
  'Interview Scheduled',
  'Interview Completed',
  'Selected',
  'Offer Released',
  'Hired',
  'Rejected',
  'On Hold',
  'Archived',
];

const STATUS_BADGE = {
  New: 'cp-badge-info',
  'Under Review': 'cp-badge-info',
  Shortlisted: 'cp-badge-purple',
  Screening: 'cp-badge-warning',
  'Interview Scheduled': 'cp-badge-warning',
  Selected: 'cp-badge-success',
  'Offer Released': 'cp-badge-purple',
  Hired: 'cp-badge-success',
  Rejected: 'cp-badge-danger',
  'On Hold': 'cp-badge-neutral',
  Archived: 'cp-badge-neutral',
};

export default function CompanyCandidates() {
  const { apiFetch, user } = useCompanyAuth();

  const [candidates, setCandidates] = useState([]);
  const [total, setTotal] = useState(0);
  const [stats, setStats] = useState({ total: 0, active: 0, new: 0, shortlisted: 0, interview: 0, hired: 0, rejected: 0, archived: 0 });
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  // View & Filters
  const [viewMode, setViewMode] = useState('table');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [sourceFilter, setSourceFilter] = useState('All');
  const [minExp, setMinExp] = useState('');
  const [maxExp, setMaxExp] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Selection
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkStatus, setBulkStatus] = useState('Shortlisted');

  // Modals
  const [addOpen, setAddOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [monitoringOpen, setMonitoringOpen] = useState(false);
  const [monitoring, setMonitoring] = useState(null);
  const [profileCand, setProfileCand] = useState(null);
  const [statusNote, setStatusNote] = useState('');

  // Add Candidate Form
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    currentDesignation: '',
    totalExperience: 0,
    currentCompany: '',
    expectedSalary: '',
    noticePeriod: '',
    location: '',
    skills: '',
    highestQualification: '',
    appliedJob: '',
    source: 'Direct Entry',
    notes: '',
    linkedinUrl: '',
    githubUrl: '',
  });
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  // Import CSV
  const [csvText, setCsvText] = useState('');
  const [importResult, setImportResult] = useState(null);

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  const loadCandidates = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (statusFilter !== 'All') params.set('status', statusFilter);
      if (sourceFilter !== 'All') params.set('source', sourceFilter);
      if (minExp !== '') params.set('minExp', minExp);
      if (maxExp !== '') params.set('maxExp', maxExp);
      params.set('sortBy', sortBy);
      params.set('page', String(page));
      params.set('pageSize', String(pageSize));

      const res = await apiFetch(`/api/company/candidates?${params.toString()}`);
      setCandidates(res.candidates || []);
      setTotal(res.total || 0);
      if (res.stats) setStats(res.stats);
    } catch (e) {
      showToast(e?.message || 'Failed to load candidates', 'error');
    } finally {
      setLoading(false);
    }
  }, [apiFetch, search, statusFilter, sourceFilter, minExp, maxExp, sortBy, page, pageSize]);

  useEffect(() => {
    loadCandidates();
  }, [loadCandidates]);

  const loadMonitoring = async () => {
    try {
      const res = await apiFetch('/api/company/candidates/monitoring');
      setMonitoring(res);
      setMonitoringOpen(true);
    } catch (e) {
      showToast(e?.message || 'Failed to load monitoring data', 'error');
    }
  };

  const handleAddCandidate = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!form.fullName.trim() || !form.email.trim()) {
      setFormError('Full Name and Email are required.');
      return;
    }
    setSaving(true);
    try {
      await apiFetch('/api/company/candidates', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      showToast('Candidate added to database.');
      setAddOpen(false);
      setForm({
        fullName: '', email: '', phone: '', currentDesignation: '', totalExperience: 0,
        currentCompany: '', expectedSalary: '', noticePeriod: '', location: '', skills: '',
        highestQualification: '', appliedJob: '', source: 'Direct Entry', notes: '', linkedinUrl: '', githubUrl: '',
      });
      loadCandidates();
    } catch (err) {
      setFormError(err?.message || 'Failed to add candidate.');
    } finally {
      setSaving(false);
    }
  };

  const handleStatusUpdate = async (id, nextStatus) => {
    try {
      const res = await apiFetch(`/api/company/candidates/${id}/status`, {
        method: 'POST',
        body: JSON.stringify({ status: nextStatus, note: statusNote }),
      });
      showToast(`Status updated to ${nextStatus}.`);
      setProfileCand(res.candidate);
      setStatusNote('');
      loadCandidates();
    } catch (err) {
      showToast(err?.message || 'Status update failed (global read-only candidate).', 'error');
    }
  };

  const handleBulk = async (action, value) => {
    if (selectedIds.length === 0) return;
    if (action === 'delete' && !window.confirm(`Delete ${selectedIds.length} selected candidate(s)?`)) return;
    try {
      const res = await apiFetch('/api/company/candidates/bulk-action', {
        method: 'POST',
        body: JSON.stringify({ ids: selectedIds, action, value }),
      });
      showToast(`Bulk ${action} completed (${res.updated} updated).`);
      setSelectedIds([]);
      loadCandidates();
    } catch (err) {
      showToast(err?.message || 'Bulk action failed.', 'error');
    }
  };

  const handleImportCSV = async () => {
    const lines = csvText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (lines.length < 2) {
      showToast('Paste CSV with header row and at least one candidate row.', 'error');
      return;
    }
    const headers = lines[0].split(',').map((h) => h.trim().toLowerCase());
    const rows = lines.slice(1).map((line) => {
      const cols = line.split(',').map((c) => c.trim());
      const obj = {};
      headers.forEach((h, i) => {
        if (h.includes('name')) obj.fullName = cols[i];
        else if (h.includes('email')) obj.email = cols[i];
        else if (h.includes('phone')) obj.phone = cols[i];
        else if (h.includes('title') || h.includes('designation')) obj.currentDesignation = cols[i];
        else if (h.includes('exp')) obj.totalExperience = cols[i];
        else if (h.includes('loc')) obj.location = cols[i];
        else if (h.includes('skill')) obj.skills = cols[i];
      });
      return obj;
    });

    try {
      const res = await apiFetch('/api/company/candidates/import', {
        method: 'POST',
        body: JSON.stringify({ rows }),
      });
      setImportResult(res);
      loadCandidates();
    } catch (err) {
      showToast(err?.message || 'Import failed', 'error');
    }
  };

  const exportCSV = () => {
    const list = selectedIds.length > 0 ? candidates.filter((c) => selectedIds.includes(c.id)) : candidates;
    const headers = ['Full Name', 'Email', 'Phone', 'Designation', 'Experience', 'Location', 'Skills', 'Applied Job', 'Status'];
    const rows = list.map((c) => [
      `"${(c.fullName || '').replace(/"/g, '""')}"`,
      c.email || '',
      c.phone || '',
      `"${(c.currentDesignation || '').replace(/"/g, '""')}"`,
      c.totalExperience || 0,
      `"${(c.location || '').replace(/"/g, '""')}"`,
      `"${(c.skills || []).join('; ')}"`,
      `"${(c.appliedJob || '').replace(/"/g, '""')}"`,
      c.status || 'New',
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `jobnest-candidates-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  const overviewCards = [
    { label: 'Total Candidates', value: stats.total, filter: 'All', icon: Users, color: 'var(--cp-primary)' },
    { label: 'Active Candidates', value: stats.active, filter: 'All', icon: Activity, color: 'var(--cp-info)' },
    { label: 'New Candidates', value: stats.new, filter: 'New', icon: Plus, color: 'var(--cp-secondary)' },
    { label: 'Shortlisted', value: stats.shortlisted, filter: 'Shortlisted', icon: UserCheck, color: 'var(--cp-primary)' },
    { label: 'Interview Scheduled', value: stats.interview, filter: 'Interview Scheduled', icon: CheckCircle2, color: 'var(--cp-warning)' },
    { label: 'Hired', value: stats.hired, filter: 'Hired', icon: CheckCircle2, color: 'var(--cp-success)' },
    { label: 'Rejected', value: stats.rejected, filter: 'Rejected', icon: XCircle, color: 'var(--cp-error)' },
    { label: 'Archived', value: stats.archived, filter: 'Archived', icon: Archive, color: 'var(--cp-text-muted)' },
  ];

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
          <h1 style={{ fontSize: 22, fontWeight: 800, margin: 0 }}>Candidate Management</h1>
          <p style={{ fontSize: 13.5, color: 'var(--cp-text-muted)', margin: '4px 0 0' }}>
            Manage candidate database, recruitment statuses, bulk operations, and data health.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="cp-btn cp-btn-secondary" onClick={loadMonitoring}>
            <Database size={15} /> Data Monitoring
          </button>
          <button type="button" className="cp-btn cp-btn-secondary" onClick={() => setImportOpen(true)}>
            <Upload size={15} /> Import CSV
          </button>
          <button type="button" className="cp-btn cp-btn-secondary" onClick={exportCSV}>
            <Download size={15} /> Export CSV
          </button>
          <button type="button" className="cp-btn cp-btn-primary" onClick={() => setAddOpen(true)}>
            <Plus size={15} /> Add Candidate
          </button>
        </div>
      </div>

      {/* 8 Overview Cards */}
      <div className="cp-grid-4">
        {overviewCards.map((c) => {
          const Icon = c.icon;
          return (
            <div
              key={c.label}
              className="cp-card"
              onClick={() => { setStatusFilter(c.filter); setPage(1); }}
              style={{ padding: 14, cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
            >
              <div>
                <div style={{ fontSize: 12, color: 'var(--cp-text-muted)', fontWeight: 600 }}>{c.label}</div>
                <div style={{ fontSize: 22, fontWeight: 800, marginTop: 4 }}>{c.value}</div>
              </div>
              <div style={{ width: 36, height: 36, borderRadius: 10, background: 'var(--cp-bg)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: c.color }}>
                <Icon size={18} />
              </div>
            </div>
          );
        })}
      </div>

      {/* Search & Filters */}
      <div className="cp-card">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 14, alignItems: 'center' }}>
          <div style={{ position: 'relative', flex: 1, minWidth: 220 }}>
            <Search size={15} style={{ position: 'absolute', left: 12, top: 11, color: 'var(--cp-text-muted)' }} />
            <input
              className="cp-input"
              style={{ paddingLeft: 34 }}
              placeholder="Search by name, email, phone, skill, designation, location..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            />
          </div>
          <select className="cp-select" style={{ width: 155 }} value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
            <option value="All">All Statuses</option>
            {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <select className="cp-select" style={{ width: 145 }} value={sourceFilter} onChange={(e) => { setSourceFilter(e.target.value); setPage(1); }}>
            {['All', 'JobNest Portal', 'Direct Entry', 'CSV Import', 'LinkedIn', 'Referral'].map((s) => (
              <option key={s} value={s}>{s === 'All' ? 'All Sources' : s}</option>
            ))}
          </select>
          <input type="number" min="0" className="cp-input" style={{ width: 95 }} placeholder="Min Exp" value={minExp} onChange={(e) => { setMinExp(e.target.value); setPage(1); }} />
          <input type="number" min="0" className="cp-input" style={{ width: 95 }} placeholder="Max Exp" value={maxExp} onChange={(e) => { setMaxExp(e.target.value); setPage(1); }} />
          <select className="cp-select" style={{ width: 150 }} value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
            <option value="newest">Newest First</option>
            <option value="alphabetical">Alphabetical (A-Z)</option>
            <option value="experience">Most Experience</option>
            <option value="lastActivity">Last Activity</option>
          </select>
          <div style={{ display: 'flex', gap: 4 }}>
            <button type="button" className={`cp-btn cp-btn-sm ${viewMode === 'table' ? 'cp-btn-primary' : 'cp-btn-secondary'}`} onClick={() => setViewMode('table')} title="Table View">
              <List size={15} />
            </button>
            <button type="button" className={`cp-btn cp-btn-sm ${viewMode === 'cards' ? 'cp-btn-primary' : 'cp-btn-secondary'}`} onClick={() => setViewMode('cards')} title="Card View">
              <LayoutGrid size={15} />
            </button>
          </div>
          <button
            type="button"
            className="cp-btn cp-btn-secondary cp-btn-sm"
            onClick={() => { setSearch(''); setStatusFilter('All'); setSourceFilter('All'); setMinExp(''); setMaxExp(''); setPage(1); }}
          >
            Clear
          </button>
        </div>

        {/* Bulk Action Bar */}
        {selectedIds.length > 0 && (
          <div style={{ padding: '10px 14px', background: 'var(--cp-primary-light)', borderRadius: 8, marginBottom: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--cp-primary)' }}>{selectedIds.length} candidate(s) selected</span>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              <select className="cp-select" style={{ width: 150, height: 32 }} value={bulkStatus} onChange={(e) => setBulkStatus(e.target.value)}>
                {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
              <button type="button" className="cp-btn cp-btn-primary cp-btn-sm" onClick={() => handleBulk('status', bulkStatus)}>Update Status</button>
              <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => handleBulk('archive')}>Archive</button>
              {['Company Owner', 'Company Admin', 'HR Manager'].includes(user?.role) && (
                <button type="button" className="cp-btn cp-btn-danger cp-btn-sm" onClick={() => handleBulk('delete')}>
                  <Trash2 size={14} /> Delete
                </button>
              )}
            </div>
          </div>
        )}

        {/* Table or Card View */}
        {loading ? (
          <div style={{ padding: 32, textAlign: 'center', color: 'var(--cp-text-muted)' }}>Loading candidates...</div>
        ) : candidates.length === 0 ? (
          <div style={{ padding: 40, textAlign: 'center', color: 'var(--cp-text-muted)' }}>No matching candidates found.</div>
        ) : viewMode === 'table' ? (
          <div className="cp-table-wrap">
            <table className="cp-table">
              <thead>
                <tr>
                  <th>
                    <input
                      type="checkbox"
                      checked={candidates.length > 0 && selectedIds.length === candidates.length}
                      onChange={(e) => setSelectedIds(e.target.checked ? candidates.map((c) => c.id) : [])}
                    />
                  </th>
                  <th>Candidate</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Title</th>
                  <th>Exp</th>
                  <th>Location</th>
                  <th>Skills</th>
                  <th>Applied Job</th>
                  <th>Status</th>
                  <th>Last Activity</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {candidates.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(c.id)}
                        onChange={() => setSelectedIds((p) => (p.includes(c.id) ? p.filter((x) => x !== c.id) : [...p, c.id]))}
                      />
                    </td>
                    <td style={{ fontWeight: 700, cursor: 'pointer', color: 'var(--cp-primary)' }} onClick={() => setProfileCand(c)}>{c.fullName}</td>
                    <td>{c.email || '—'}</td>
                    <td>{c.phone || '—'}</td>
                    <td>{c.currentDesignation || 'Candidate'}</td>
                    <td>{c.totalExperience || 0}y</td>
                    <td>{c.location || '—'}</td>
                    <td>
                      <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', maxWidth: 180 }}>
                        {(c.skills || []).slice(0, 3).map((s) => <span key={s} className="cp-badge cp-badge-neutral">{s}</span>)}
                      </div>
                    </td>
                    <td>{c.appliedJob || '—'}</td>
                    <td><span className={`cp-badge ${STATUS_BADGE[c.status] || 'cp-badge-neutral'}`}>{c.status || 'New'}</span></td>
                    <td>{c.lastActivity ? new Date(c.lastActivity).toLocaleDateString() : '—'}</td>
                    <td>
                      <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => setProfileCand(c)}>
                        <Eye size={14} /> View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="cp-grid-2">
            {candidates.map((c) => (
              <div key={c.id} className="cp-card" style={{ padding: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 15.5, cursor: 'pointer', color: 'var(--cp-primary)' }} onClick={() => setProfileCand(c)}>
                      {c.fullName}
                    </div>
                    <div style={{ fontSize: 13, color: 'var(--cp-text-muted)', marginTop: 2 }}>
                      {c.currentDesignation || 'Candidate'} • {c.totalExperience || 0} yrs • {c.location || 'India'}
                    </div>
                  </div>
                  <span className={`cp-badge ${STATUS_BADGE[c.status] || 'cp-badge-neutral'}`}>{c.status || 'New'}</span>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
                  {(c.skills || []).slice(0, 5).map((s) => <span key={s} className="cp-badge cp-badge-neutral">{s}</span>)}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Pagination */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 14, fontSize: 13, color: 'var(--cp-text-muted)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span>Showing {candidates.length} of {total} candidates</span>
            <select className="cp-select" style={{ width: 80, height: 30 }} value={pageSize} onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }}>
              {[10, 20, 50].map((n) => <option key={n} value={n}>{n} / pg</option>)}
            </select>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</button>
            <span style={{ display: 'flex', alignItems: 'center' }}>Page {page} of {totalPages}</span>
            <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>Next</button>
          </div>
        </div>
      </div>

      {/* Add Candidate Modal */}
      {addOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(23,21,43,0.5)', zIndex: 75, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
          <div className="cp-card" style={{ width: '100%', maxWidth: 760, maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h2 style={{ fontSize: 18, fontWeight: 700, margin: 0 }}>Add New Candidate</h2>
              <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => setAddOpen(false)}><X size={15} /></button>
            </div>
            {formError && <div style={{ padding: 10, background: 'var(--cp-error-bg)', color: 'var(--cp-error)', borderRadius: 8, marginBottom: 12, fontSize: 13 }}>{formError}</div>}
            <form onSubmit={handleAddCandidate} className="cp-grid-2">
              <div><label className="cp-label">Full Name *</label><input className="cp-input" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} /></div>
              <div><label className="cp-label">Email *</label><input type="email" className="cp-input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
              <div><label className="cp-label">Phone</label><input className="cp-input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
              <div><label className="cp-label">Current Job Title</label><input className="cp-input" value={form.currentDesignation} onChange={(e) => setForm({ ...form, currentDesignation: e.target.value })} /></div>
              <div><label className="cp-label">Total Experience (Years)</label><input type="number" min="0" className="cp-input" value={form.totalExperience} onChange={(e) => setForm({ ...form, totalExperience: e.target.value })} /></div>
              <div><label className="cp-label">Location</label><input className="cp-input" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} /></div>
              <div><label className="cp-label">Skills (comma-separated)</label><input className="cp-input" placeholder="React, Node.js, SQL" value={form.skills} onChange={(e) => setForm({ ...form, skills: e.target.value })} /></div>
              <div><label className="cp-label">Applied Job</label><input className="cp-input" value={form.appliedJob} onChange={(e) => setForm({ ...form, appliedJob: e.target.value })} /></div>
              <div><label className="cp-label">LinkedIn URL</label><input className="cp-input" value={form.linkedinUrl} onChange={(e) => setForm({ ...form, linkedinUrl: e.target.value })} /></div>
              <div><label className="cp-label">Portfolio / GitHub URL</label><input className="cp-input" value={form.githubUrl} onChange={(e) => setForm({ ...form, githubUrl: e.target.value })} /></div>
              <div style={{ gridColumn: '1 / -1' }}><label className="cp-label">Recruiter Notes</label><textarea className="cp-textarea" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
              <div style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" className="cp-btn cp-btn-secondary" onClick={() => setAddOpen(false)}>Cancel</button>
                <button type="submit" className="cp-btn cp-btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save Candidate'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Candidate Profile Modal */}
      {profileCand && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(23,21,43,0.5)', zIndex: 75, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
          <div className="cp-card" style={{ width: '100%', maxWidth: 760, maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14 }}>
              <div>
                <h2 style={{ fontSize: 20, fontWeight: 800, margin: 0 }}>{profileCand.fullName}</h2>
                <div style={{ fontSize: 13, color: 'var(--cp-text-muted)', marginTop: 4 }}>
                  {profileCand.currentDesignation || 'Candidate'} • {profileCand.totalExperience || 0} yrs • {profileCand.location}
                </div>
              </div>
              <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => setProfileCand(null)}><X size={15} /></button>
            </div>

            <div className="cp-grid-2" style={{ fontSize: 13.5, marginBottom: 16 }}>
              <div><strong>Email:</strong> {profileCand.email || '—'}</div>
              <div><strong>Phone:</strong> {profileCand.phone || '—'}</div>
              <div><strong>Applied Job:</strong> {profileCand.appliedJob || '—'}</div>
              <div><strong>Source:</strong> {profileCand.source || 'JobNest Portal'}</div>
            </div>

            <div style={{ marginBottom: 16 }}>
              <strong style={{ fontSize: 13 }}>Skills:</strong>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
                {(profileCand.skills || []).map((s) => <span key={s} className="cp-badge cp-badge-purple">{s}</span>)}
              </div>
            </div>

            {!profileCand.isGlobal && (
              <div style={{ padding: 14, background: 'var(--cp-bg)', borderRadius: 10, marginBottom: 16 }}>
                <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>Update Status & Notes</div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <select className="cp-select" style={{ width: 180 }} value={profileCand.status || 'New'} onChange={(e) => handleStatusUpdate(profileCand.id, e.target.value)}>
                    {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                  <input className="cp-input" style={{ flex: 1 }} placeholder="Internal note..." value={statusNote} onChange={(e) => setStatusNote(e.target.value)} />
                </div>
              </div>
            )}

            {Array.isArray(profileCand.activityLog) && profileCand.activityLog.length > 0 && (
              <div>
                <h4 style={{ fontSize: 14, fontWeight: 700, marginBottom: 8 }}>Activity Timeline</h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {profileCand.activityLog.map((a) => (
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

      {/* CSV Import Modal */}
      {importOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(23,21,43,0.5)', zIndex: 75, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
          <div className="cp-card" style={{ width: '100%', maxWidth: 620 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h2 style={{ fontSize: 18, fontWeight: 700, margin: 0 }}>Import Candidates (CSV)</h2>
              <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => { setImportOpen(false); setImportResult(null); }}><X size={15} /></button>
            </div>
            <p style={{ fontSize: 12.5, color: 'var(--cp-text-muted)', marginBottom: 10 }}>
              Format: <code>fullName,email,phone,currentDesignation,totalExperience,location,skills</code>
            </p>
            <textarea className="cp-textarea" rows={6} placeholder="fullName,email,phone,currentDesignation,totalExperience,location,skills&#10;Jane Doe,jane@example.com,9876543210,Backend Dev,4,Bengaluru,Node.js;PostgreSQL" value={csvText} onChange={(e) => setCsvText(e.target.value)} />
            {importResult && (
              <div style={{ marginTop: 10, padding: 10, background: 'var(--cp-bg)', borderRadius: 8, fontSize: 13 }}>
                Imported: <strong>{importResult.imported}</strong> • Skipped: <strong>{importResult.skipped}</strong>
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 14 }}>
              <button type="button" className="cp-btn cp-btn-primary" onClick={handleImportCSV}>Run Import</button>
            </div>
          </div>
        </div>
      )}

      {/* Data Monitoring Modal */}
      {monitoringOpen && monitoring && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(23,21,43,0.5)', zIndex: 75, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
          <div className="cp-card" style={{ width: '100%', maxWidth: 780, maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h2 style={{ fontSize: 18, fontWeight: 700, margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
                <ShieldCheck size={18} color="var(--cp-success)" /> Candidate Data Monitoring
              </h2>
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={loadMonitoring}><RefreshCw size={14} /> Refresh</button>
                <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => setMonitoringOpen(false)}><X size={15} /></button>
              </div>
            </div>
            <div className="cp-grid-3" style={{ marginBottom: 16 }}>
              <div style={{ padding: 12, background: 'var(--cp-bg)', borderRadius: 8 }}><div style={{ fontSize: 12, color: 'var(--cp-text-muted)' }}>Total Records</div><div style={{ fontSize: 20, fontWeight: 800 }}>{monitoring.health.totalRecords}</div></div>
              <div style={{ padding: 12, background: 'var(--cp-bg)', borderRadius: 8 }}><div style={{ fontSize: 12, color: 'var(--cp-text-muted)' }}>Duplicate Emails</div><div style={{ fontSize: 20, fontWeight: 800 }}>{monitoring.health.duplicateEmails}</div></div>
              <div style={{ padding: 12, background: 'var(--cp-bg)', borderRadius: 8 }}><div style={{ fontSize: 12, color: 'var(--cp-text-muted)' }}>DB Status / Latency</div><div style={{ fontSize: 16, fontWeight: 800, color: 'var(--cp-success)' }}>{monitoring.system.dbStatus} ({monitoring.system.responseTimeMs}ms)</div></div>
            </div>
            <h4 style={{ fontSize: 14, fontWeight: 700, marginBottom: 8 }}>Recent Candidate Audit Logs</h4>
            {monitoring.auditLogs.length === 0 ? (
              <p style={{ fontSize: 13, color: 'var(--cp-text-muted)' }}>No candidate audit events recorded yet.</p>
            ) : (
              monitoring.auditLogs.map((l) => (
                <div key={l.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 10px', borderBottom: '1px solid var(--cp-border)', fontSize: 12.5 }}>
                  <span><strong>{l.action}</strong> — {l.details}</span>
                  <span style={{ color: 'var(--cp-text-muted)' }}>{new Date(l.timestamp).toLocaleString()}</span>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
