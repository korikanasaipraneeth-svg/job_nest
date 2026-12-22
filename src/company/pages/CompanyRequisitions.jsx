import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Briefcase,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Edit3,
  Eye,
  FileText,
  Filter,
  Plus,
  Search,
  Trash2,
  Users,
  XCircle,
} from 'lucide-react';
import { useCompanyAuth } from '../context/CompanyAuthContext';
import RequisitionWizard from '../components/requisitions/RequisitionWizard';
import RequisitionDetailsModal from '../components/requisitions/RequisitionDetailsModal';

const STATUS_BADGE = {
  Draft: 'cp-badge-neutral',
  Submitted: 'cp-badge-info',
  'Pending Approval': 'cp-badge-warning',
  'Under Review': 'cp-badge-info',
  'Changes Requested': 'cp-badge-warning',
  Approved: 'cp-badge-success',
  Rejected: 'cp-badge-danger',
  Cancelled: 'cp-badge-neutral',
  'Job Created': 'cp-badge-purple',
  Published: 'cp-badge-success',
  Closed: 'cp-badge-neutral',
};

const PRIORITY_BADGE = {
  Low: 'cp-badge-neutral',
  Medium: 'cp-badge-info',
  High: 'cp-badge-warning',
  Urgent: 'cp-badge-danger',
};

export default function CompanyRequisitions() {
  const { apiFetch, user } = useCompanyAuth();
  const [requisitions, setRequisitions] = useState([]);
  const [stats, setStats] = useState({
    total: 0,
    draft: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
    activeHiring: 0,
    totalHeadcount: 0,
    remainingPositions: 0,
  });
  const [analytics, setAnalytics] = useState(null);
  const [showAnalytics, setShowAnalytics] = useState(false);
  const [teamMembers, setTeamMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  // Filters & Pagination
  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState('All');
  const [priority, setPriority] = useState('All');
  const [status, setStatus] = useState('All');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortDir, setSortDir] = useState('desc');
  const [page, setPage] = useState(1);
  const pageSize = 10;

  // Modals / Wizard
  const [wizardOpen, setWizardOpen] = useState(false);
  const [editingReq, setEditingReq] = useState(null);
  const [selectedReq, setSelectedReq] = useState(null);

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (department !== 'All') params.set('department', department);
      if (priority !== 'All') params.set('priority', priority);
      if (status !== 'All') params.set('status', status);
      if (fromDate) params.set('fromDate', fromDate);
      if (toDate) params.set('toDate', toDate);
      params.set('sortBy', sortBy);
      params.set('sortDir', sortDir);

      const [reqRes, teamRes] = await Promise.all([
        apiFetch(`/api/company/requisitions?${params.toString()}`),
        apiFetch('/api/company/team').catch(() => ({ members: [] })),
      ]);

      setRequisitions(reqRes.requisitions || []);
      if (reqRes.stats) setStats(reqRes.stats);
      setTeamMembers(teamRes.members || []);
    } catch (e) {
      showToast(e?.message || 'Failed to load requisitions', 'error');
    } finally {
      setLoading(false);
    }
  }, [apiFetch, search, department, priority, status, fromDate, toDate, sortBy, sortDir]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const loadAnalytics = async () => {
    if (showAnalytics) {
      setShowAnalytics(false);
      return;
    }
    try {
      const res = await apiFetch('/api/company/requisitions/analytics');
      setAnalytics(res.analytics);
      setShowAnalytics(true);
    } catch (e) {
      showToast(e?.message || 'Failed to load analytics', 'error');
    }
  };

  const handleSaveRequisition = async (payload, id) => {
    if (id) {
      await apiFetch(`/api/company/requisitions/${id}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      showToast('Requisition updated successfully.');
    } else {
      await apiFetch('/api/company/requisitions', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      showToast(payload.action === 'draft' ? 'Requisition saved as draft.' : 'Requisition submitted for approval.');
    }
    setWizardOpen(false);
    setEditingReq(null);
    loadData();
  };

  const handleStatusChange = async (id, newStatus, comment = '') => {
    const res = await apiFetch(`/api/company/requisitions/${id}/status`, {
      method: 'POST',
      body: JSON.stringify({ status: newStatus, comment }),
    });
    showToast(`Requisition marked as ${newStatus}.`);
    setSelectedReq(res.requisition);
    loadData();
  };

  const handleConvertToJob = async (id) => {
    const res = await apiFetch(`/api/company/requisitions/${id}/convert-to-job`, {
      method: 'POST',
    });
    showToast('Converted to Job Posting in Job Management.');
    setSelectedReq(res.requisition);
    loadData();
  };

  const handleDuplicate = async (id) => {
    await apiFetch(`/api/company/requisitions/${id}/duplicate`, { method: 'POST' });
    showToast('Requisition duplicated as Draft.');
    loadData();
  };

  const handleDeleteDraft = async (id) => {
    await apiFetch(`/api/company/requisitions/${id}`, { method: 'DELETE' });
    showToast('Draft requisition deleted.');
    loadData();
  };

  const exportCSV = () => {
    const headers = ['Requisition ID', 'Job Title', 'Department', 'Headcount', 'Hiring Manager', 'Recruiter', 'Priority', 'Requested Date', 'Expected Joining', 'Status'];
    const rows = requisitions.map((r) => [
      r.reqCode || r.id,
      `"${(r.title || '').replace(/"/g, '""')}"`,
      r.department,
      r.headcount,
      r.hiringManager || '',
      r.assignedRecruiter || '',
      r.priority,
      new Date(r.createdAt).toLocaleDateString(),
      r.expectedJoiningDate || '',
      r.status,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `jobnest-requisitions-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const departments = useMemo(() => {
    const set = new Set(requisitions.map((r) => r.department).filter(Boolean));
    return ['All', ...Array.from(set)];
  }, [requisitions]);

  const totalPages = Math.max(1, Math.ceil(requisitions.length / pageSize));
  const pagedRequisitions = requisitions.slice((page - 1) * pageSize, page * pageSize);

  const summaryCards = [
    { label: 'Total Requisitions', value: stats.total, filter: 'All', icon: FileText, color: 'var(--cp-primary)' },
    { label: 'Draft Requisitions', value: stats.draft, filter: 'Draft', icon: Edit3, color: 'var(--cp-text-muted)' },
    { label: 'Pending Approval', value: stats.pending, filter: 'Pending Group', icon: Clock, color: 'var(--cp-warning)' },
    { label: 'Approved Requisitions', value: stats.approved, filter: 'Approved Group', icon: CheckCircle2, color: 'var(--cp-success)' },
    { label: 'Rejected Requisitions', value: stats.rejected, filter: 'Rejected', icon: XCircle, color: 'var(--cp-error)' },
    { label: 'Active Hiring Requests', value: stats.activeHiring, filter: 'Approved Group', icon: Briefcase, color: 'var(--cp-info)' },
    { label: 'Total Headcount', value: stats.totalHeadcount, filter: 'All', icon: Users, color: 'var(--cp-secondary)' },
    { label: 'Remaining Open Positions', value: stats.remainingPositions, filter: 'All', icon: Users, color: 'var(--cp-primary)' },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {toast && (
        <div
          style={{
            position: 'fixed',
            bottom: 24,
            right: 24,
            zIndex: 80,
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

      {/* Top Action Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 800, margin: 0, letterSpacing: '-0.02em' }}>Job Requisitions</h1>
          <p style={{ fontSize: 13.5, color: 'var(--cp-text-muted)', margin: '4px 0 0' }}>
            Manage hiring requests, multi-level approvals, and job posting conversions.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button type="button" className="cp-btn cp-btn-secondary" onClick={loadAnalytics}>
            <BarChart3 size={16} /> {showAnalytics ? 'Hide Analytics' : 'Analytics'}
          </button>
          <button type="button" className="cp-btn cp-btn-secondary" onClick={exportCSV}>
            <Download size={16} /> Export CSV
          </button>
          <button
            type="button"
            className="cp-btn cp-btn-primary"
            onClick={() => {
              setEditingReq(null);
              setWizardOpen(true);
            }}
          >
            <Plus size={16} /> New Requisition
          </button>
        </div>
      </div>

      {/* 8 Summary Cards */}
      <div className="cp-grid-4">
        {summaryCards.map((c) => {
          const Icon = c.icon;
          const isActive = status === c.filter && c.filter !== 'All';
          return (
            <div
              key={c.label}
              className="cp-card"
              onClick={() => {
                setStatus(c.filter);
                setPage(1);
              }}
              style={{
                cursor: 'pointer',
                borderColor: isActive ? 'var(--cp-primary)' : 'var(--cp-border)',
                padding: 16,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <div>
                <div style={{ fontSize: 12.5, color: 'var(--cp-text-muted)', fontWeight: 600 }}>{c.label}</div>
                <div style={{ fontSize: 24, fontWeight: 800, marginTop: 4, color: 'var(--cp-text)' }}>{c.value}</div>
              </div>
              <div style={{ width: 40, height: 40, borderRadius: 10, background: 'var(--cp-bg)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: c.color }}>
                <Icon size={20} />
              </div>
            </div>
          );
        })}
      </div>

      {/* Analytics Panel */}
      {showAnalytics && analytics && (
        <div className="cp-card">
          <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 14 }}>Requisition Analytics</h3>
          <div className="cp-grid-4" style={{ marginBottom: 16 }}>
            <div style={{ padding: 12, background: 'var(--cp-bg)', borderRadius: 8 }}>
              <div style={{ fontSize: 12, color: 'var(--cp-text-muted)' }}>Approval Rate</div>
              <div style={{ fontSize: 20, fontWeight: 800 }}>{analytics.approvalRate}%</div>
            </div>
            <div style={{ padding: 12, background: 'var(--cp-bg)', borderRadius: 8 }}>
              <div style={{ fontSize: 12, color: 'var(--cp-text-muted)' }}>Avg Approval Time</div>
              <div style={{ fontSize: 20, fontWeight: 800 }}>{analytics.avgApprovalHours} hrs</div>
            </div>
            <div style={{ padding: 12, background: 'var(--cp-bg)', borderRadius: 8 }}>
              <div style={{ fontSize: 12, color: 'var(--cp-text-muted)' }}>Approved Headcount</div>
              <div style={{ fontSize: 20, fontWeight: 800 }}>{analytics.approvedHeadcount}</div>
            </div>
            <div style={{ padding: 12, background: 'var(--cp-bg)', borderRadius: 8 }}>
              <div style={{ fontSize: 12, color: 'var(--cp-text-muted)' }}>Total Recruitment Budget</div>
              <div style={{ fontSize: 20, fontWeight: 800 }}>${(analytics.totalBudget || 0).toLocaleString()}</div>
            </div>
          </div>
          <div className="cp-grid-2">
            <div>
              <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>By Department</div>
              {analytics.byDepartment.map((d) => (
                <div key={d.name} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid var(--cp-border)', fontSize: 13 }}>
                  <span>{d.name}</span>
                  <strong>{d.count}</strong>
                </div>
              ))}
            </div>
            <div>
              <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>By Priority</div>
              {analytics.byPriority.map((p) => (
                <div key={p.name} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid var(--cp-border)', fontSize: 13 }}>
                  <span>{p.name}</span>
                  <strong>{p.count}</strong>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Create / Edit Wizard */}
      {wizardOpen && (
        <RequisitionWizard
          initialData={editingReq}
          teamMembers={teamMembers}
          onClose={() => {
            setWizardOpen(false);
            setEditingReq(null);
          }}
          onSaved={handleSaveRequisition}
        />
      )}

      {/* Filters & Table */}
      <div className="cp-card">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 16, alignItems: 'center' }}>
          <div style={{ position: 'relative', flex: 1, minWidth: 220 }}>
            <Search size={15} style={{ position: 'absolute', left: 12, top: 11, color: 'var(--cp-text-muted)' }} />
            <input
              className="cp-input"
              style={{ paddingLeft: 34 }}
              placeholder="Search by Requisition ID or Job Title..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>
          <select className="cp-select" style={{ width: 150 }} value={department} onChange={(e) => { setDepartment(e.target.value); setPage(1); }}>
            {departments.map((d) => <option key={d} value={d}>{d === 'All' ? 'All Departments' : d}</option>)}
          </select>
          <select className="cp-select" style={{ width: 140 }} value={priority} onChange={(e) => { setPriority(e.target.value); setPage(1); }}>
            {['All', 'Low', 'Medium', 'High', 'Urgent'].map((p) => <option key={p} value={p}>{p === 'All' ? 'All Priorities' : p}</option>)}
          </select>
          <select className="cp-select" style={{ width: 160 }} value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
            {['All', 'Draft', 'Pending Approval', 'Changes Requested', 'Approved', 'Rejected', 'Job Created', 'Cancelled'].map((s) => (
              <option key={s} value={s}>{s === 'All' ? 'All Statuses' : s}</option>
            ))}
          </select>
          <input type="date" className="cp-input" style={{ width: 145 }} value={fromDate} onChange={(e) => setFromDate(e.target.value)} title="From Date" />
          <input type="date" className="cp-input" style={{ width: 145 }} value={toDate} onChange={(e) => setToDate(e.target.value)} title="To Date" />
        </div>

        <div className="cp-table-wrap">
          <table className="cp-table">
            <thead>
              <tr>
                <th onClick={() => { setSortBy('reqCode'); setSortDir((d) => (d === 'asc' ? 'desc' : 'asc')); }} style={{ cursor: 'pointer' }}>Req ID</th>
                <th onClick={() => { setSortBy('title'); setSortDir((d) => (d === 'asc' ? 'desc' : 'asc')); }} style={{ cursor: 'pointer' }}>Job Designation</th>
                <th>Department</th>
                <th>Headcount</th>
                <th>Hiring Manager</th>
                <th>Recruiter</th>
                <th>Priority</th>
                <th>Requested</th>
                <th>Expected Joining</th>
                <th>Approval Status</th>
                <th>Hiring Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={12} style={{ textAlign: 'center', padding: 32, color: 'var(--cp-text-muted)' }}>Loading requisitions...</td></tr>
              ) : pagedRequisitions.length === 0 ? (
                <tr>
                  <td colSpan={12} style={{ textAlign: 'center', padding: 40, color: 'var(--cp-text-muted)' }}>
                    <Filter size={28} style={{ opacity: 0.4, marginBottom: 8 }} />
                    <div>No requisitions match your current filters.</div>
                  </td>
                </tr>
              ) : (
                pagedRequisitions.map((r) => (
                  <tr key={r.id}>
                    <td style={{ fontWeight: 700, color: 'var(--cp-primary)' }}>{r.reqCode || r.id.slice(0, 8)}</td>
                    <td style={{ fontWeight: 600 }}>{r.title}</td>
                    <td>{r.department}</td>
                    <td>{r.headcount}</td>
                    <td>{r.hiringManager || '—'}</td>
                    <td>{r.assignedRecruiter || '—'}</td>
                    <td><span className={`cp-badge ${PRIORITY_BADGE[r.priority] || 'cp-badge-neutral'}`}>{r.priority}</span></td>
                    <td>{new Date(r.createdAt).toLocaleDateString()}</td>
                    <td>{r.expectedJoiningDate || '—'}</td>
                    <td><span className={`cp-badge ${STATUS_BADGE[r.status] || 'cp-badge-neutral'}`}>{r.status}</span></td>
                    <td>{r.jobId ? <span className="cp-badge cp-badge-purple">Job Linked</span> : `${r.filledCount || 0}/${r.headcount} Filled`}</td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" title="View Details" onClick={() => setSelectedReq(r)}>
                          <Eye size={14} />
                        </button>
                        {['Draft', 'Changes Requested'].includes(r.status) && (
                          <button
                            type="button"
                            className="cp-btn cp-btn-secondary cp-btn-sm"
                            title="Edit"
                            onClick={() => {
                              setEditingReq(r);
                              setWizardOpen(true);
                            }}
                          >
                            <Edit3 size={14} />
                          </button>
                        )}
                        <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" title="Duplicate" onClick={() => handleDuplicate(r.id)}>
                          <Copy size={14} />
                        </button>
                        {r.status === 'Draft' && (
                          <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" style={{ color: 'var(--cp-error)' }} title="Delete Draft" onClick={() => handleDeleteDraft(r.id)}>
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 14, fontSize: 13, color: 'var(--cp-text-muted)' }}>
          <span>Showing {pagedRequisitions.length} of {requisitions.length} requisitions</span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</button>
            <span style={{ display: 'flex', alignItems: 'center', padding: '0 8px' }}>Page {page} of {totalPages}</span>
            <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>Next</button>
          </div>
        </div>
      </div>

      {/* Details Modal */}
      {selectedReq && (
        <RequisitionDetailsModal
          requisition={selectedReq}
          userRole={user?.role}
          onClose={() => setSelectedReq(null)}
          onStatusChange={handleStatusChange}
          onConvertToJob={handleConvertToJob}
        />
      )}
    </div>
  );
}
