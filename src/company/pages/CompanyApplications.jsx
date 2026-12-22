import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Award,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Download,
  Eye,
  FileText,
  RefreshCw,
  Search,
  UserCheck,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { useCompanyAuth } from '../context/CompanyAuthContext';

const STAGES = [
  'Applied',
  'New',
  'Screening',
  'Under Review',
  'Shortlisted',
  'Assessment Pending',
  'Interview Scheduled',
  'Interview',
  'Selected',
  'Offer Released',
  'Hired',
  'Rejected',
];

const STATUS_BADGE = {
  Applied: 'cp-badge-info',
  New: 'cp-badge-info',
  Screening: 'cp-badge-warning',
  'Under Review': 'cp-badge-warning',
  Shortlisted: 'cp-badge-purple',
  'Interview Scheduled': 'cp-badge-warning',
  Interview: 'cp-badge-warning',
  Selected: 'cp-badge-success',
  'Offer Released': 'cp-badge-purple',
  Hired: 'cp-badge-success',
  Rejected: 'cp-badge-danger',
};

export default function CompanyApplications() {
  const { apiFetch } = useCompanyAuth();
  const navigate = useNavigate();

  const [applications, setApplications] = useState([]);
  const [stats, setStats] = useState({ total: 0, new: 0, screening: 0, underReview: 0, shortlisted: 0, interview: 0, offers: 0, hired: 0, rejected: 0 });
  const [teamMembers, setTeamMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  // Filters
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [deptFilter, setDeptFilter] = useState('All');
  const [recruiterFilter, setRecruiterFilter] = useState('All');
  const [sortBy, setSortBy] = useState('newest');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Selection & Detail Modal
  const [selectedIds, setSelectedIds] = useState([]);
  const [activeApp, setActiveApp] = useState(null);
  const [screenForm, setScreenForm] = useState({ rating: 4, score: '', strengths: '', improvements: '', decision: 'Shortlisted', notes: '' });
  const [savingScreen, setSavingScreen] = useState(false);

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (statusFilter !== 'All') params.set('status', statusFilter);
      if (deptFilter !== 'All') params.set('department', deptFilter);
      if (recruiterFilter !== 'All') params.set('recruiter', recruiterFilter);
      params.set('sortBy', sortBy);

      const [appRes, teamRes] = await Promise.all([
        apiFetch(`/api/company/applications?${params.toString()}`),
        apiFetch('/api/company/team').catch(() => ({ members: [] })),
      ]);
      setApplications(appRes.applications || []);
      if (appRes.stats) setStats(appRes.stats);
      setTeamMembers(teamRes.members || []);
    } catch (e) {
      showToast(e?.message || 'Failed to load applications', 'error');
    } finally {
      setLoading(false);
    }
  }, [apiFetch, search, statusFilter, deptFilter, recruiterFilter, sortBy]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const updateStage = async (id, status) => {
    try {
      const res = await apiFetch(`/api/company/applications/${id}/stage`, {
        method: 'POST',
        body: JSON.stringify({ status }),
      });
      showToast(`Application moved to ${status}.`);
      if (activeApp?.id === id) setActiveApp({ ...activeApp, ...res.application });
      loadData();
    } catch (e) {
      showToast(e?.message || 'Failed to update status', 'error');
    }
  };

  const handleAssignRecruiter = async (id, recruiter) => {
    try {
      const res = await apiFetch(`/api/company/applications/${id}/assign`, {
        method: 'POST',
        body: JSON.stringify({ recruiter }),
      });
      showToast(`Assigned to ${recruiter || 'Unassigned'}.`);
      if (activeApp?.id === id) setActiveApp({ ...activeApp, ...res.application });
      loadData();
    } catch (e) {
      showToast(e?.message || 'Assignment failed', 'error');
    }
  };

  const handleSaveScreening = async (e) => {
    e.preventDefault();
    if (!activeApp) return;
    setSavingScreen(true);
    try {
      const res = await apiFetch(`/api/company/applications/${activeApp.id}/screen`, {
        method: 'POST',
        body: JSON.stringify(screenForm),
      });
      showToast('Screening evaluation saved.');
      setActiveApp({ ...activeApp, ...res.application, screeningScore: res.application.screening?.score });
      loadData();
    } catch (err) {
      showToast(err?.message || 'Failed to save screening', 'error');
    } finally {
      setSavingScreen(false);
    }
  };

  const handleBulkStage = async (status) => {
    if (selectedIds.length === 0) return;
    if (status === 'Rejected' && !window.confirm(`Reject ${selectedIds.length} selected application(s)?`)) return;
    try {
      const res = await apiFetch('/api/company/applications/bulk-stage', {
        method: 'POST',
        body: JSON.stringify({ ids: selectedIds, status }),
      });
      showToast(`Updated ${res.updated} application(s) to ${status}.`);
      setSelectedIds([]);
      loadData();
    } catch (e) {
      showToast(e?.message || 'Bulk update failed', 'error');
    }
  };

  const exportCSV = () => {
    const headers = ['Candidate', 'Email', 'Phone', 'Job Title', 'Department', 'Experience', 'Applied Date', 'Score', 'Status', 'Recruiter'];
    const rows = applications.map((a) => [
      `"${(a.candidateName || '').replace(/"/g, '""')}"`,
      a.candidateEmail || '',
      a.candidatePhone || '',
      `"${(a.jobTitle || '').replace(/"/g, '""')}"`,
      a.department || '',
      a.experience || 0,
      a.appliedAt ? new Date(a.appliedAt).toLocaleDateString() : '',
      a.screeningScore ?? '',
      a.status || '',
      a.assignedRecruiter || '',
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `jobnest-applications-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const departments = useMemo(() => ['All', ...Array.from(new Set(applications.map((a) => a.department).filter(Boolean)))], [applications]);
  const totalPages = Math.max(1, Math.ceil(applications.length / pageSize));
  const pagedApps = applications.slice((page - 1) * pageSize, page * pageSize);

  const kpiCards = [
    { label: 'Total Applications', value: stats.total, filter: 'All', icon: Users, color: 'var(--cp-primary)' },
    { label: 'New Applications', value: stats.new, filter: 'Applied', icon: Clock, color: 'var(--cp-info)' },
    { label: 'Screening', value: stats.screening, filter: 'Screening', icon: ClipboardCheck, color: 'var(--cp-warning)' },
    { label: 'Under Review', value: stats.underReview, filter: 'Under Review', icon: Eye, color: 'var(--cp-secondary)' },
    { label: 'Shortlisted', value: stats.shortlisted, filter: 'Shortlisted', icon: UserCheck, color: 'var(--cp-primary)' },
    { label: 'Interview Scheduled', value: stats.interview, filter: 'Interview', icon: CalendarClock, color: 'var(--cp-warning)' },
    { label: 'Offers Released', value: stats.offers, filter: 'Offer Released', icon: Award, color: 'var(--cp-primary)' },
    { label: 'Hired', value: stats.hired, filter: 'Hired', icon: CheckCircle2, color: 'var(--cp-success)' },
    { label: 'Rejected', value: stats.rejected, filter: 'Rejected', icon: XCircle, color: 'var(--cp-error)' },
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
          <h1 style={{ fontSize: 22, fontWeight: 800, margin: 0 }}>Applications &amp; Screening</h1>
          <p style={{ fontSize: 13.5, color: 'var(--cp-text-muted)', margin: '4px 0 0' }}>
            Review candidate applications, conduct structured screening, and manage hiring stages.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" className="cp-btn cp-btn-secondary" onClick={loadData}>
            <RefreshCw size={15} /> Refresh
          </button>
          <button type="button" className="cp-btn cp-btn-primary" onClick={exportCSV} disabled={applications.length === 0}>
            <Download size={15} /> Export CSV
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(175px, 1fr))', gap: 12 }}>
        {kpiCards.map((c) => {
          const Icon = c.icon;
          return (
            <div
              key={c.label}
              className="cp-card"
              onClick={() => { setStatusFilter(c.filter); setPage(1); }}
              style={{ padding: 14, cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
            >
              <div>
                <div style={{ fontSize: 11.5, color: 'var(--cp-text-muted)', fontWeight: 600 }}>{c.label}</div>
                <div style={{ fontSize: 22, fontWeight: 800, marginTop: 4 }}>{c.value}</div>
              </div>
              <div style={{ width: 34, height: 34, borderRadius: 8, background: 'var(--cp-bg)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: c.color }}>
                <Icon size={17} />
              </div>
            </div>
          );
        })}
      </div>

      {/* Filters & Table */}
      <div className="cp-card">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 14, alignItems: 'center' }}>
          <div style={{ position: 'relative', flex: 1, minWidth: 220 }}>
            <Search size={15} style={{ position: 'absolute', left: 12, top: 11, color: 'var(--cp-text-muted)' }} />
            <input
              className="cp-input"
              style={{ paddingLeft: 34 }}
              placeholder="Search by candidate name, email, or job title..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            />
          </div>
          <select className="cp-select" style={{ width: 155 }} value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
            <option value="All">All Statuses</option>
            {STAGES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <select className="cp-select" style={{ width: 145 }} value={deptFilter} onChange={(e) => { setDeptFilter(e.target.value); setPage(1); }}>
            {departments.map((d) => <option key={d} value={d}>{d === 'All' ? 'All Departments' : d}</option>)}
          </select>
          <select className="cp-select" style={{ width: 155 }} value={recruiterFilter} onChange={(e) => { setRecruiterFilter(e.target.value); setPage(1); }}>
            <option value="All">All Recruiters</option>
            {teamMembers.map((m) => (
              <option key={m.id || m.email} value={m.name || m.email}>{m.name || m.email}</option>
            ))}
          </select>
          <select className="cp-select" style={{ width: 145 }} value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="name">Candidate (A-Z)</option>
            <option value="score">Highest Score</option>
          </select>
          <button
            type="button"
            className="cp-btn cp-btn-secondary cp-btn-sm"
            onClick={() => { setSearch(''); setStatusFilter('All'); setDeptFilter('All'); setRecruiterFilter('All'); setPage(1); }}
          >
            Clear
          </button>
        </div>

        {/* Bulk Bar */}
        {selectedIds.length > 0 && (
          <div style={{ padding: '10px 14px', background: 'var(--cp-primary-light)', borderRadius: 8, marginBottom: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--cp-primary)' }}>{selectedIds.length} application(s) selected</span>
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" className="cp-btn cp-btn-primary cp-btn-sm" onClick={() => handleBulkStage('Shortlisted')}>Bulk Shortlist</button>
              <button type="button" className="cp-btn cp-btn-danger cp-btn-sm" onClick={() => handleBulkStage('Rejected')}>Bulk Reject</button>
              <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => setSelectedIds([])}>Deselect</button>
            </div>
          </div>
        )}

        <div className="cp-table-wrap">
          <table className="cp-table">
            <thead>
              <tr>
                <th>
                  <input
                    type="checkbox"
                    checked={pagedApps.length > 0 && selectedIds.length === pagedApps.length}
                    onChange={(e) => setSelectedIds(e.target.checked ? pagedApps.map((a) => a.id) : [])}
                  />
                </th>
                <th>Candidate</th>
                <th>Email</th>
                <th>Job Title</th>
                <th>Department</th>
                <th>Exp</th>
                <th>Applied Date</th>
                <th>Resume</th>
                <th>Score</th>
                <th>Status</th>
                <th>Recruiter</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={12} style={{ textAlign: 'center', padding: 32, color: 'var(--cp-text-muted)' }}>Loading applications...</td></tr>
              ) : pagedApps.length === 0 ? (
                <tr><td colSpan={12} style={{ textAlign: 'center', padding: 36, color: 'var(--cp-text-muted)' }}>No applications match your filters.</td></tr>
              ) : (
                pagedApps.map((a) => (
                  <tr key={a.id}>
                    <td>
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(a.id)}
                        onChange={() => setSelectedIds((p) => (p.includes(a.id) ? p.filter((x) => x !== a.id) : [...p, a.id]))}
                      />
                    </td>
                    <td style={{ fontWeight: 700, cursor: 'pointer', color: 'var(--cp-primary)' }} onClick={() => { setActiveApp(a); setScreenForm(a.screening || { rating: 4, score: '', strengths: '', improvements: '', decision: 'Shortlisted', notes: '' }); }}>
                      {a.candidateName}
                    </td>
                    <td>{a.candidateEmail || '—'}</td>
                    <td style={{ fontWeight: 600 }}>{a.jobTitle}</td>
                    <td>{a.department}</td>
                    <td>{a.experience}y</td>
                    <td>{a.appliedAt ? new Date(a.appliedAt).toLocaleDateString() : '—'}</td>
                    <td>
                      {a.resumeUrl ? (
                        <a href={a.resumeUrl} target="_blank" rel="noreferrer" className="cp-badge cp-badge-info" style={{ textDecoration: 'none' }}>
                          <FileText size={12} /> View
                        </a>
                      ) : (
                        <span style={{ color: 'var(--cp-text-muted)', fontSize: 12 }}>None</span>
                      )}
                    </td>
                    <td>{a.screeningScore !== null && a.screeningScore !== undefined ? <strong>{a.screeningScore}%</strong> : '—'}</td>
                    <td>
                      <select
                        className="cp-select"
                        style={{ width: 145, height: 30, fontSize: 12 }}
                        value={a.status}
                        onChange={(e) => updateStage(a.id, e.target.value)}
                      >
                        {STAGES.map((s) => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </td>
                    <td>{a.assignedRecruiter || '—'}</td>
                    <td>
                      <button
                        type="button"
                        className="cp-btn cp-btn-secondary cp-btn-sm"
                        onClick={() => {
                          setActiveApp(a);
                          setScreenForm(a.screening || { rating: 4, score: '', strengths: '', improvements: '', decision: 'Shortlisted', notes: '' });
                        }}
                      >
                        <Eye size={14} /> Screen
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 14, fontSize: 13, color: 'var(--cp-text-muted)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span>Showing {pagedApps.length} of {applications.length} applications</span>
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

      {/* Candidate & Screening Modal */}
      {activeApp && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(23,21,43,0.5)', zIndex: 80, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
          <div className="cp-card" style={{ width: '100%', maxWidth: 860, maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14 }}>
              <div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <h2 style={{ fontSize: 20, fontWeight: 800, margin: 0 }}>{activeApp.candidateName}</h2>
                  <span className={`cp-badge ${STATUS_BADGE[activeApp.status] || 'cp-badge-neutral'}`}>{activeApp.status}</span>
                </div>
                <div style={{ fontSize: 13, color: 'var(--cp-text-muted)', marginTop: 4 }}>
                  Applied for <strong>{activeApp.jobTitle}</strong> ({activeApp.department}) • {activeApp.candidateEmail}
                </div>
              </div>
              <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => setActiveApp(null)}><X size={15} /></button>
            </div>

            <div className="cp-grid-3" style={{ fontSize: 13, marginBottom: 16, padding: 12, background: 'var(--cp-bg)', borderRadius: 10 }}>
              <div><strong>Phone:</strong> {activeApp.candidatePhone || '—'}</div>
              <div><strong>Experience:</strong> {activeApp.experience} yrs</div>
              <div><strong>Location:</strong> {activeApp.candidateLocation || '—'}</div>
              <div>
                <strong>Assigned Recruiter:</strong>
                <select
                  className="cp-select"
                  style={{ height: 30, marginTop: 4 }}
                  value={activeApp.assignedRecruiter || ''}
                  onChange={(e) => handleAssignRecruiter(activeApp.id, e.target.value)}
                >
                  <option value="">Unassigned</option>
                  {teamMembers.map((m) => (
                    <option key={m.id || m.email} value={m.name || m.email}>{m.name || m.email}</option>
                  ))}
                </select>
              </div>
              <div style={{ gridColumn: 'span 2' }}>
                <strong>Quick Actions:</strong>
                <div style={{ display: 'flex', gap: 8, marginTop: 4, flexWrap: 'wrap' }}>
                  <button type="button" className="cp-btn cp-btn-primary cp-btn-sm" onClick={() => updateStage(activeApp.id, 'Shortlisted')}>Shortlist</button>
                  <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => { setActiveApp(null); navigate('/company/interviews'); }}>Schedule Interview</button>
                  <button type="button" className="cp-btn cp-btn-danger cp-btn-sm" onClick={() => updateStage(activeApp.id, 'Rejected')}>Reject</button>
                </div>
              </div>
            </div>

            {/* Structured Screening Form */}
            <form onSubmit={handleSaveScreening} style={{ border: '1px solid var(--cp-border)', borderRadius: 10, padding: 16, marginBottom: 16 }}>
              <h3 style={{ fontSize: 15, fontWeight: 700, margin: '0 0 12px' }}>Candidate Screening Evaluation</h3>
              <div className="cp-grid-3" style={{ marginBottom: 12 }}>
                <div>
                  <label className="cp-label">Rating (1-5)</label>
                  <input type="number" min="1" max="5" className="cp-input" value={screenForm.rating} onChange={(e) => setScreenForm({ ...screenForm, rating: e.target.value })} />
                </div>
                <div>
                  <label className="cp-label">Screening Score (%)</label>
                  <input type="number" min="0" max="100" className="cp-input" placeholder="e.g. 85" value={screenForm.score} onChange={(e) => setScreenForm({ ...screenForm, score: e.target.value })} />
                </div>
                <div>
                  <label className="cp-label">Screening Decision</label>
                  <select className="cp-select" value={screenForm.decision} onChange={(e) => setScreenForm({ ...screenForm, decision: e.target.value })}>
                    <option value="Shortlisted">Shortlisted</option>
                    <option value="Under Review">Under Review</option>
                    <option value="On Hold">On Hold</option>
                    <option value="Rejected">Rejected</option>
                  </select>
                </div>
              </div>
              <div className="cp-grid-2" style={{ marginBottom: 12 }}>
                <div>
                  <label className="cp-label">Strengths</label>
                  <textarea className="cp-textarea" rows={2} value={screenForm.strengths} onChange={(e) => setScreenForm({ ...screenForm, strengths: e.target.value })} />
                </div>
                <div>
                  <label className="cp-label">Areas for Improvement</label>
                  <textarea className="cp-textarea" rows={2} value={screenForm.improvements} onChange={(e) => setScreenForm({ ...screenForm, improvements: e.target.value })} />
                </div>
              </div>
              <div style={{ marginBottom: 12 }}>
                <label className="cp-label">Recruiter Evaluation Notes</label>
                <textarea className="cp-textarea" rows={2} value={screenForm.notes} onChange={(e) => setScreenForm({ ...screenForm, notes: e.target.value })} />
              </div>
              <button type="submit" className="cp-btn cp-btn-primary cp-btn-sm" disabled={savingScreen}>
                {savingScreen ? 'Saving...' : 'Save Screening Evaluation'}
              </button>
            </form>

            {/* Activity Timeline */}
            {Array.isArray(activeApp.timeline) && activeApp.timeline.length > 0 && (
              <div>
                <h4 style={{ fontSize: 14, fontWeight: 700, marginBottom: 8 }}>Activity Timeline</h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {activeApp.timeline.map((t, idx) => (
                    <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 10px', background: 'var(--cp-bg)', borderRadius: 8, fontSize: 12.5 }}>
                      <span><strong>{t.stage}</strong>{t.actor ? ` by ${t.actor}` : ''}</span>
                      <span style={{ color: 'var(--cp-text-muted)' }}>{new Date(t.date).toLocaleString()}</span>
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
