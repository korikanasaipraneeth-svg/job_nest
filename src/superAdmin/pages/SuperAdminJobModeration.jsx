import { useEffect, useState, useCallback, useRef } from 'react';
import {
  Briefcase,
  Clock,
  CheckCircle2,
  XCircle,
  Ban,
  Search,
  Filter,
  RefreshCw,
  Eye,
  ChevronLeft,
  ChevronRight,
  X,
  MapPin,
  Building2,
  Users,
} from 'lucide-react';
import { useSuperAdminAuth } from '../context/SuperAdminAuthContext';

const STATUS_STYLE = {
  Active: { bg: '#dcfce7', color: '#166534' },
  Approved: { bg: '#dcfce7', color: '#166534' },
  'Pending Review': { bg: '#ffedd5', color: '#9a3412' },
  Pending: { bg: '#ffedd5', color: '#9a3412' },
  Rejected: { bg: '#fee2e2', color: '#991b1b' },
  Suspended: { bg: '#f1f5f9', color: '#475569' },
  Draft: { bg: '#f8fafc', color: '#64748b' },
};

function formatDate(val) {
  if (!val) return '—';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export default function SuperAdminJobModeration() {
  const { apiFetch } = useSuperAdminAuth();

  const [jobs, setJobs] = useState([]);
  const [kpis, setKpis] = useState(null);
  const [companies, setCompanies] = useState([]);
  const [jobTypes, setJobTypes] = useState([]);
  const [workModes, setWorkModes] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState(null);

  // Filters & Pagination
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('All');
  const [company, setCompany] = useState('All');
  const [jobType, setJobType] = useState('All');
  const [workMode, setWorkMode] = useState('All');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  // Drawer & Modals
  const [drawerJob, setDrawerJob] = useState(null);
  const [drawerData, setDrawerData] = useState(null);
  const [drawerLoading, setDrawerLoading] = useState(false);

  const [actionModal, setActionModal] = useState(null);
  const [actionReason, setActionReason] = useState('');
  const [actionSubmitting, setActionSubmitting] = useState(false);

  const debounceRef = useRef(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setSearch(searchInput);
      setPage(1);
    }, 300);
    return () => clearTimeout(debounceRef.current);
  }, [searchInput]);

  const loadJobs = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(limit),
        sortBy,
        ...(search ? { search } : {}),
        ...(status !== 'All' ? { status } : {}),
        ...(company !== 'All' ? { company } : {}),
        ...(jobType !== 'All' ? { jobType } : {}),
        ...(workMode !== 'All' ? { workMode } : {}),
        ...(dateFrom ? { dateFrom } : {}),
        ...(dateTo ? { dateTo } : {}),
      });
      const data = await apiFetch(`/api/super-admin/jobs?${params.toString()}`);
      setJobs(data.jobs || []);
      setKpis(data.kpis || null);
      setCompanies(data.companies || []);
      setJobTypes(data.jobTypes || []);
      setWorkModes(data.workModes || []);
      setTotal(data.total || 0);
      setTotalPages(data.totalPages || 1);
    } catch (err) {
      setError(err.message || 'Failed to load jobs.');
    } finally {
      setLoading(false);
    }
  }, [apiFetch, page, limit, sortBy, search, status, company, jobType, workMode, dateFrom, dateTo]);

  useEffect(() => {
    loadJobs();
  }, [loadJobs]);

  const clearFilters = () => {
    setSearchInput('');
    setSearch('');
    setStatus('All');
    setCompany('All');
    setJobType('All');
    setWorkMode('All');
    setDateFrom('');
    setDateTo('');
    setSortBy('newest');
    setPage(1);
  };

  const openJobDrawer = async (job) => {
    setDrawerJob(job);
    setDrawerLoading(true);
    try {
      const data = await apiFetch(`/api/super-admin/jobs/${job.id}`);
      setDrawerData(data);
    } catch (err) {
      showToast(err.message || 'Failed to load job details.', 'error');
    } finally {
      setDrawerLoading(false);
    }
  };

  const handleConfirmModeration = async (e) => {
    e.preventDefault();
    if (!actionModal) return;
    setActionSubmitting(true);
    try {
      await apiFetch(`/api/super-admin/jobs/${actionModal.job.id}/moderate`, {
        method: 'POST',
        body: JSON.stringify({ status: actionModal.targetStatus, reason: actionReason }),
      });
      showToast(`Job "${actionModal.job.title}" updated to ${actionModal.targetStatus}.`);
      setActionModal(null);
      setActionReason('');
      loadJobs();
      if (drawerJob?.id === actionModal.job.id) {
        openJobDrawer(actionModal.job);
      }
    } catch (err) {
      showToast(err.message || 'Moderation failed.', 'error');
    } finally {
      setActionSubmitting(false);
    }
  };

  const kpiCards = [
    { label: 'Total Jobs', value: kpis?.totalJobs ?? '—', filter: 'All', icon: Briefcase, color: '#6d28d9' },
    { label: 'Pending Approval', value: kpis?.pendingApproval ?? '—', filter: 'Pending Review', icon: Clock, color: '#d97706' },
    { label: 'Active Jobs', value: kpis?.activeJobs ?? '—', filter: 'Active', icon: CheckCircle2, color: '#16a34a' },
    { label: 'Rejected Jobs', value: kpis?.rejectedJobs ?? '—', filter: 'Rejected', icon: XCircle, color: '#dc2626' },
    { label: 'Suspended Jobs', value: kpis?.suspendedJobs ?? '—', filter: 'Suspended', icon: Ban, color: '#64748b' },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {toast && (
        <div
          style={{
            position: 'fixed',
            bottom: 24,
            right: 24,
            zIndex: 1200,
            padding: '12px 18px',
            borderRadius: 10,
            background: toast.type === 'error' ? '#fef2f2' : '#f0fdf4',
            border: `1px solid ${toast.type === 'error' ? '#fecaca' : '#bbf7d0'}`,
            color: toast.type === 'error' ? '#991b1b' : '#166534',
            fontWeight: 600,
            fontSize: 13,
            boxShadow: '0 10px 25px rgba(0,0,0,0.1)',
          }}
        >
          {toast.message}
        </div>
      )}

      {/* Header */}
      <div className="cp-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 20, fontWeight: 700, margin: 0 }}>Job Moderation</h1>
          <p style={{ fontSize: 13, color: 'var(--cp-text-muted)', margin: '4px 0 0' }}>
            Review, approve, reject, or suspend job postings across JobNest.
          </p>
        </div>
        <button type="button" className="cp-btn cp-btn-primary cp-btn-sm" onClick={loadJobs} disabled={loading}>
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      {/* KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: 12 }}>
        {kpiCards.map((k) => {
          const Icon = k.icon;
          const active = status === k.filter;
          return (
            <button
              key={k.label}
              type="button"
              onClick={() => { setStatus(k.filter); setPage(1); }}
              className="cp-card"
              style={{
                padding: 14,
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                textAlign: 'left',
                cursor: 'pointer',
                border: active ? `1.5px solid ${k.color}` : '1px solid var(--cp-border)',
              }}
            >
              <div style={{ width: 38, height: 38, borderRadius: 10, background: `${k.color}15`, color: k.color, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <Icon size={18} />
              </div>
              <div>
                <div style={{ fontSize: 12, color: 'var(--cp-text-muted)', fontWeight: 500 }}>{k.label}</div>
                <div style={{ fontSize: 20, fontWeight: 700, color: 'var(--cp-text)' }}>{k.value}</div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Filters */}
      <div className="cp-card" style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: '1 1 220px' }}>
          <Search size={15} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--cp-text-muted)' }} />
          <input
            className="cp-input"
            style={{ paddingLeft: 32, width: '100%' }}
            placeholder="Search title, company, location, or ID..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
        </div>

        <select className="cp-input" style={{ width: 'auto' }} value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
          <option value="All">All Jobs</option>
          <option value="Pending Review">Pending Review</option>
          <option value="Active">Active</option>
          <option value="Rejected">Rejected</option>
          <option value="Suspended">Suspended</option>
          <option value="Draft">Draft</option>
        </select>

        <select className="cp-input" style={{ width: 'auto' }} value={company} onChange={(e) => { setCompany(e.target.value); setPage(1); }}>
          <option value="All">All Companies</option>
          {companies.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>

        <select className="cp-input" style={{ width: 'auto' }} value={jobType} onChange={(e) => { setJobType(e.target.value); setPage(1); }}>
          <option value="All">All Job Types</option>
          {jobTypes.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>

        <select className="cp-input" style={{ width: 'auto' }} value={workMode} onChange={(e) => { setWorkMode(e.target.value); setPage(1); }}>
          <option value="All">All Work Modes</option>
          {workModes.map((m) => <option key={m} value={m}>{m}</option>)}
        </select>

        <select className="cp-input" style={{ width: 'auto' }} value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
          <option value="newest">Newest First</option>
          <option value="oldest">Oldest First</option>
          <option value="title">Title (A-Z)</option>
        </select>

        <input type="date" className="cp-input" style={{ width: 'auto' }} value={dateFrom} onChange={(e) => { setDateFrom(e.target.value); setPage(1); }} />
        <input type="date" className="cp-input" style={{ width: 'auto' }} value={dateTo} onChange={(e) => { setDateTo(e.target.value); setPage(1); }} />

        <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={clearFilters}>
          <Filter size={14} /> Clear
        </button>
      </div>

      {/* Jobs Directory */}
      <div className="cp-card" style={{ padding: 0, overflow: 'hidden' }}>
        {error ? (
          <div style={{ padding: 32, textAlign: 'center', color: 'var(--cp-error)' }}>{error}</div>
        ) : loading ? (
          <div style={{ padding: 36, textAlign: 'center', color: 'var(--cp-text-muted)' }}>Loading job postings...</div>
        ) : jobs.length === 0 ? (
          <div style={{ padding: 36, textAlign: 'center', color: 'var(--cp-text-muted)' }}>No jobs match your current filters.</div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: '1px solid var(--cp-border)', textAlign: 'left' }}>
                  <th style={{ padding: '12px 14px' }}>Job Title</th>
                  <th style={{ padding: '12px 14px' }}>Company</th>
                  <th style={{ padding: '12px 14px' }}>Location & Mode</th>
                  <th style={{ padding: '12px 14px' }}>Applicants</th>
                  <th style={{ padding: '12px 14px' }}>Status</th>
                  <th style={{ padding: '12px 14px' }}>Submitted</th>
                  <th style={{ padding: '12px 14px', textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {jobs.map((j) => {
                  const st = j.status || 'Active';
                  const badgeStyle = STATUS_STYLE[st] || STATUS_STYLE.Active;
                  const isActive = st === 'Active' || st === 'Approved';
                  return (
                    <tr key={j.id} style={{ borderBottom: '1px solid var(--cp-border)' }}>
                      <td style={{ padding: '12px 14px' }}>
                        <div style={{ fontWeight: 700 }}>{j.title}</div>
                        <div style={{ fontSize: 11, color: 'var(--cp-text-muted)', fontFamily: 'monospace' }}>{j.id}</div>
                      </td>
                      <td style={{ padding: '12px 14px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <Building2 size={14} color="var(--cp-text-muted)" />
                          <span>{j.company}</span>
                        </div>
                      </td>
                      <td style={{ padding: '12px 14px', color: 'var(--cp-text-muted)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                          <MapPin size={13} /> {j.location || '—'} {j.workMode ? `• ${j.workMode}` : ''}
                        </div>
                      </td>
                      <td style={{ padding: '12px 14px' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontWeight: 600 }}>
                          <Users size={13} color="var(--cp-text-muted)" /> {j.applicantsCount ?? 0}
                        </div>
                      </td>
                      <td style={{ padding: '12px 14px' }}>
                        <span style={{ padding: '4px 10px', borderRadius: 999, fontSize: 12, fontWeight: 600, background: badgeStyle.bg, color: badgeStyle.color }}>
                          {st}
                        </span>
                      </td>
                      <td style={{ padding: '12px 14px' }}>{formatDate(j.createdAt)}</td>
                      <td style={{ padding: '12px 14px', textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                          <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => openJobDrawer(j)}>
                            <Eye size={14} /> Details
                          </button>
                          {!isActive && (
                            <button
                              type="button"
                              className="cp-btn cp-btn-primary cp-btn-sm"
                              onClick={() => setActionModal({ job: j, targetStatus: 'Active', title: 'Approve Job Posting' })}
                            >
                              Approve
                            </button>
                          )}
                          {st !== 'Rejected' && !isActive && (
                            <button
                              type="button"
                              className="cp-btn cp-btn-secondary cp-btn-sm"
                              onClick={() => setActionModal({ job: j, targetStatus: 'Rejected', title: 'Reject Job Posting', requireReason: true })}
                            >
                              Reject
                            </button>
                          )}
                          {st !== 'Suspended' && (
                            <button
                              type="button"
                              className="cp-btn cp-btn-secondary cp-btn-sm"
                              onClick={() => setActionModal({ job: j, targetStatus: 'Suspended', title: 'Suspend Job Posting', requireReason: true })}
                            >
                              Suspend
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', borderTop: '1px solid var(--cp-border)', flexWrap: 'wrap', gap: 10 }}>
          <div style={{ fontSize: 13, color: 'var(--cp-text-muted)' }}>
            Showing {jobs.length} of {total} jobs • Page {page} of {totalPages}
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <select className="cp-input" style={{ width: 'auto', padding: '4px 8px' }} value={limit} onChange={(e) => { setLimit(Number(e.target.value)); setPage(1); }}>
              <option value={10}>10 / page</option>
              <option value={25}>25 / page</option>
              <option value={50}>50 / page</option>
            </select>
            <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
              <ChevronLeft size={14} /> Prev
            </button>
            <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
              Next <ChevronRight size={14} />
            </button>
          </div>
        </div>
      </div>

      {/* Job Details Drawer */}
      {drawerJob && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(15,23,42,0.45)', display: 'flex', justifyContent: 'flex-end' }} onClick={() => setDrawerJob(null)}>
          <div style={{ width: '100%', maxWidth: 560, background: '#fff', height: '100%', overflowY: 'auto', padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h2 style={{ fontSize: 18, fontWeight: 700, margin: 0 }}>{drawerJob.title}</h2>
                <div style={{ fontSize: 12, color: 'var(--cp-text-muted)' }}>{drawerJob.company} • {drawerJob.location}</div>
              </div>
              <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => setDrawerJob(null)}><X size={16} /></button>
            </div>

            {drawerLoading ? (
              <div style={{ padding: 24, textAlign: 'center', color: 'var(--cp-text-muted)' }}>Loading job details...</div>
            ) : (
              <>
                <div className="cp-card" style={{ padding: 14, fontSize: 13, display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div><strong>Moderation Status:</strong> {drawerData?.job?.status}</div>
                  <div><strong>Company Verification:</strong> {drawerData?.job?.companyVerificationStatus}</div>
                  <div><strong>Employment Type:</strong> {drawerData?.job?.type || drawerData?.job?.employmentType || '—'}</div>
                  <div><strong>Work Mode:</strong> {drawerData?.job?.workMode || '—'}</div>
                  <div><strong>Salary Range:</strong> {drawerData?.job?.salary || '—'}</div>
                  <div><strong>Experience:</strong> {drawerData?.job?.experience || '—'}</div>
                  <div><strong>Applicants:</strong> {drawerData?.job?.applicantsCount ?? 0}</div>
                  <div><strong>Deadline:</strong> {formatDate(drawerData?.job?.deadline)}</div>
                  <div><strong>Submitted:</strong> {formatDate(drawerData?.job?.createdAt)}</div>
                </div>

                <div className="cp-card" style={{ padding: 14, fontSize: 13 }}>
                  <div style={{ fontWeight: 700, marginBottom: 6 }}>Description</div>
                  <p style={{ margin: 0, color: 'var(--cp-text-muted)', lineHeight: 1.5 }}>{drawerData?.job?.description || 'No description provided.'}</p>
                  {Array.isArray(drawerData?.job?.skills) && drawerData.job.skills.length > 0 && (
                    <div style={{ marginTop: 10, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      {drawerData.job.skills.map((s) => (
                        <span key={s} className="cp-badge cp-badge-primary">{s}</span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="cp-card" style={{ padding: 14, fontSize: 12 }}>
                  <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 8 }}>Moderation Audit History</div>
                  {(drawerData?.moderationHistory || []).length === 0 ? (
                    <div style={{ color: 'var(--cp-text-muted)' }}>No moderation history recorded yet.</div>
                  ) : (
                    drawerData.moderationHistory.map((h, i) => (
                      <div key={i} style={{ padding: '8px 0', borderBottom: '1px solid var(--cp-border)' }}>
                        <div style={{ fontWeight: 600 }}>{h.previousStatus} → {h.newStatus}</div>
                        <div style={{ color: 'var(--cp-text-muted)' }}>Reason: {h.reason} • By: {h.adminId}</div>
                        <div style={{ fontSize: 11, color: 'var(--cp-text-muted)' }}>{formatDate(h.timestamp)}</div>
                      </div>
                    ))
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Moderation Confirmation Modal */}
      {actionModal && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1100, background: 'rgba(15,23,42,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
          <form className="cp-card" style={{ width: '100%', maxWidth: 420, display: 'flex', flexDirection: 'column', gap: 12 }} onSubmit={handleConfirmModeration}>
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>{actionModal.title}</h3>
            <div style={{ fontSize: 13, color: 'var(--cp-text-muted)' }}>
              Job: <strong>{actionModal.job.title}</strong> → <strong>{actionModal.targetStatus}</strong>
            </div>
            <textarea
              className="cp-input"
              rows={3}
              placeholder={actionModal.requireReason ? 'Enter moderation reason (required)...' : 'Optional moderation remarks...'}
              value={actionReason}
              onChange={(e) => setActionReason(e.target.value)}
              required={Boolean(actionModal.requireReason)}
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => setActionModal(null)}>Cancel</button>
              <button type="submit" className="cp-btn cp-btn-primary cp-btn-sm" disabled={actionSubmitting}>
                {actionSubmitting ? 'Updating...' : 'Confirm'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
