import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Archive,
  BarChart3,
  Briefcase,
  CheckCircle2,
  Clock,
  Copy,
  Edit3,
  Eye,
  PauseCircle,
  PlayCircle,
  Plus,
  Search,
  Trash2,
  Users,
  XCircle,
} from 'lucide-react';
import { useCompanyAuth } from '../context/CompanyAuthContext';
import JobFormWizard from '../components/jobs/JobFormWizard';
import JobDetailsModal from '../components/jobs/JobDetailsModal';

const STATUS_BADGE = {
  Active: 'cp-badge-success',
  Draft: 'cp-badge-neutral',
  Scheduled: 'cp-badge-info',
  Paused: 'cp-badge-warning',
  Closed: 'cp-badge-danger',
  Expired: 'cp-badge-danger',
  Archived: 'cp-badge-neutral',
};

export default function CompanyJobs() {
  const { apiFetch, company } = useCompanyAuth();
  const navigate = useNavigate();

  const [jobs, setJobs] = useState([]);
  const [stats, setStats] = useState({
    totalJobs: 0,
    activeJobs: 0,
    draftJobs: 0,
    closedJobs: 0,
    totalApplications: 0,
    expiringSoon: 0,
  });
  const [teamMembers, setTeamMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  // Filters & Sorting
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [deptFilter, setDeptFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');
  const [modeFilter, setModeFilter] = useState('All');
  const [sortBy, setSortBy] = useState('newest');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Selection & Modals
  const [selectedIds, setSelectedIds] = useState([]);
  const [wizardOpen, setWizardOpen] = useState(false);
  const [editingJob, setEditingJob] = useState(null);
  const [detailsJob, setDetailsJob] = useState(null);

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  const loadJobs = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (statusFilter !== 'All') params.set('status', statusFilter);
      if (deptFilter !== 'All') params.set('department', deptFilter);
      if (typeFilter !== 'All') params.set('employmentType', typeFilter);
      if (modeFilter !== 'All') params.set('workMode', modeFilter);
      params.set('sortBy', sortBy);

      const [jobsRes, teamRes] = await Promise.all([
        apiFetch(`/api/company/jobs?${params.toString()}`),
        apiFetch('/api/company/team').catch(() => ({ members: [] })),
      ]);
      setJobs(jobsRes.jobs || []);
      if (jobsRes.stats) setStats(jobsRes.stats);
      setTeamMembers(teamRes.members || []);
    } catch (e) {
      showToast(e?.message || 'Failed to load jobs', 'error');
    } finally {
      setLoading(false);
    }
  }, [apiFetch, search, statusFilter, deptFilter, typeFilter, modeFilter, sortBy]);

  useEffect(() => {
    loadJobs();
  }, [loadJobs]);

  const handleSaveJob = async (payload, id) => {
    if (id) {
      await apiFetch(`/api/company/jobs/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
      showToast('Job updated successfully.');
    } else {
      await apiFetch('/api/company/jobs', { method: 'POST', body: JSON.stringify(payload) });
      showToast(payload.status === 'Draft' ? 'Job saved as draft.' : 'Job published successfully.');
    }
    setWizardOpen(false);
    setEditingJob(null);
    loadJobs();
  };

  const handleStatusChange = async (id, nextStatus) => {
    const res = await apiFetch(`/api/company/jobs/${id}/status`, {
      method: 'POST',
      body: JSON.stringify({ status: nextStatus }),
    });
    showToast(`Job status updated to ${nextStatus}.`);
    if (detailsJob?.id === id) setDetailsJob(res.job);
    loadJobs();
  };

  const handleDuplicate = async (id) => {
    await apiFetch(`/api/company/jobs/${id}/duplicate`, { method: 'POST' });
    showToast('Job duplicated as Draft.');
    loadJobs();
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this job posting?')) return;
    await apiFetch(`/api/company/jobs/${id}`, { method: 'DELETE' });
    showToast('Job deleted.');
    loadJobs();
  };

  const handleBulkStatus = async (status) => {
    if (selectedIds.length === 0) return;
    if (!window.confirm(`Mark ${selectedIds.length} selected job(s) as ${status}?`)) return;
    await apiFetch('/api/company/jobs/bulk-status', {
      method: 'POST',
      body: JSON.stringify({ ids: selectedIds, status }),
    });
    showToast(`Updated ${selectedIds.length} job(s) to ${status}.`);
    setSelectedIds([]);
    loadJobs();
  };

  const clearFilters = () => {
    setSearch('');
    setStatusFilter('All');
    setDeptFilter('All');
    setTypeFilter('All');
    setModeFilter('All');
    setSortBy('newest');
    setPage(1);
  };

  const departments = useMemo(() => {
    const set = new Set(jobs.map((j) => j.department).filter(Boolean));
    return ['All', ...Array.from(set)];
  }, [jobs]);

  const totalPages = Math.max(1, Math.ceil(jobs.length / pageSize));
  const pagedJobs = jobs.slice((page - 1) * pageSize, page * pageSize);

  const toggleSelect = (id) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {toast && (
        <div
          style={{
            position: 'fixed',
            bottom: 24,
            right: 24,
            zIndex: 80,
            padding: '12px 18px',
            borderRadius: 10,
            background: toast.type === 'error' ? 'var(--cp-error)' : '#17172B',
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
          <div style={{ fontSize: 12, color: 'var(--cp-text-muted)', marginBottom: 4 }}>
            Employer Portal / <span style={{ color: '#7000CC', fontWeight: 600 }}>Job Management</span>
          </div>
          <h1 style={{ fontSize: 22, fontWeight: 800, margin: 0, color: '#17172B' }}>Job Management</h1>
          <p style={{ fontSize: 13.5, color: 'var(--cp-text-muted)', margin: '4px 0 0' }}>
            Create, publish, and manage job postings across your organization ({stats.totalJobs} Total • {stats.activeJobs} Active • {stats.draftJobs} Draft • {stats.closedJobs} Closed).
          </p>
        </div>
        <button
          type="button"
          className="cp-btn cp-btn-primary"
          style={{ background: '#7000CC' }}
          onClick={() => {
            setEditingJob(null);
            setWizardOpen(true);
          }}
        >
          <Plus size={16} /> Create New Job
        </button>
      </div>

      {/* 4 Compact Summary Cards */}
      <div className="cp-grid-4">
        {[
          { label: 'Total Job Postings', value: stats.totalJobs, icon: Briefcase, color: '#7000CC' },
          { label: 'Active Job Postings', value: stats.activeJobs, icon: CheckCircle2, color: '#16A34A' },
          { label: 'Total Applications', value: stats.totalApplications, icon: Users, color: '#2563EB' },
          { label: 'Jobs Expiring Soon', value: stats.expiringSoon, icon: Clock, color: '#D97706' },
        ].map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className="cp-card" style={{ padding: 16, borderRadius: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: 12.5, color: 'var(--cp-text-muted)', fontWeight: 600 }}>{c.label}</div>
                <div style={{ fontSize: 22, fontWeight: 800, marginTop: 4 }}>{c.value}</div>
              </div>
              <div style={{ width: 38, height: 38, borderRadius: 10, background: '#F8F8FC', display: 'flex', alignItems: 'center', justifyContent: 'center', color: c.color }}>
                <Icon size={19} />
              </div>
            </div>
          );
        })}
      </div>

      {/* Create / Edit Wizard */}
      {wizardOpen && (
        <JobFormWizard
          initialData={editingJob}
          companyName={company?.name}
          teamMembers={teamMembers}
          onClose={() => {
            setWizardOpen(false);
            setEditingJob(null);
          }}
          onSave={handleSaveJob}
        />
      )}

      {/* Search, Filters & Bulk Actions */}
      <div className="cp-card" style={{ borderRadius: 16 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 12, alignItems: 'center' }}>
          <div style={{ position: 'relative', flex: 1, minWidth: 220 }}>
            <Search size={15} style={{ position: 'absolute', left: 12, top: 11, color: 'var(--cp-text-muted)' }} />
            <input
              className="cp-input"
              style={{ paddingLeft: 34 }}
              placeholder="Search by Job Title, ID, Department, or Location..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            />
          </div>
          <select className="cp-select" style={{ width: 140 }} value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
            {['All', 'Active', 'Draft', 'Scheduled', 'Paused', 'Closed', 'Archived'].map((s) => (
              <option key={s} value={s}>{s === 'All' ? 'All Statuses' : s}</option>
            ))}
          </select>
          <select className="cp-select" style={{ width: 170 }} value={deptFilter} onChange={(e) => { setDeptFilter(e.target.value); setPage(1); }}>
            {departments.map((d) => <option key={d} value={d}>{d === 'All' ? 'All Departments' : d}</option>)}
          </select>
          <select className="cp-select" style={{ width: 140 }} value={typeFilter} onChange={(e) => { setTypeFilter(e.target.value); setPage(1); }}>
            {['All', 'Full-time', 'Part-time', 'Contract', 'Internship'].map((t) => (
              <option key={t} value={t}>{t === 'All' ? 'All Types' : t}</option>
            ))}
          </select>
          <select className="cp-select" style={{ width: 135 }} value={modeFilter} onChange={(e) => { setModeFilter(e.target.value); setPage(1); }}>
            {['All', 'On-site', 'Hybrid', 'Remote'].map((m) => (
              <option key={m} value={m}>{m === 'All' ? 'All Modes' : m}</option>
            ))}
          </select>
          <select className="cp-select" style={{ width: 165 }} value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="mostApplications">Most Applications</option>
            <option value="leastApplications">Least Applications</option>
            <option value="expiringSoon">Expiring Soon</option>
            <option value="alphabetical">Alphabetical (A-Z)</option>
          </select>
          <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={clearFilters}>
            Clear Filters
          </button>
        </div>

        {/* Bulk Actions Bar */}
        {selectedIds.length > 0 && (
          <div style={{ padding: '10px 14px', background: '#F3E8FF', borderRadius: 10, marginBottom: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <span style={{ fontSize: 13, fontWeight: 700, color: '#7000CC' }}>{selectedIds.length} job(s) selected</span>
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => handleBulkStatus('Closed')}>Bulk Close</button>
              <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => handleBulkStatus('Archived')}>Bulk Archive</button>
              <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => setSelectedIds([])}>Deselect</button>
            </div>
          </div>
        )}

        {/* Job Postings List */}
        {loading ? (
          <div style={{ padding: 32, textAlign: 'center', color: 'var(--cp-text-muted)' }}>Loading job postings...</div>
        ) : pagedJobs.length === 0 ? (
          <div style={{ padding: 40, textAlign: 'center', color: 'var(--cp-text-muted)' }}>
            No job postings match your current filters.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {pagedJobs.map((j) => (
              <div
                key={j.id}
                style={{
                  padding: 16,
                  border: '1px solid var(--cp-border)',
                  borderRadius: 12,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 14,
                  background: '#fff',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, flex: 1, minWidth: 260 }}>
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(j.id)}
                    onChange={() => toggleSelect(j.id)}
                    style={{ marginTop: 4 }}
                  />
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <span
                        style={{ fontWeight: 700, fontSize: 15.5, color: '#17172B', cursor: 'pointer' }}
                        onClick={() => setDetailsJob(j)}
                      >
                        {j.title}
                      </span>
                      <span className="cp-badge cp-badge-neutral">{j.jobCode || j.id.slice(0, 8)}</span>
                      <span className={`cp-badge ${STATUS_BADGE[j.status] || 'cp-badge-neutral'}`}>{j.status || 'Active'}</span>
                      {j.isExpiringSoon && <span className="cp-badge cp-badge-warning">Expiring Soon</span>}
                    </div>
                    <div style={{ fontSize: 13, color: 'var(--cp-text-muted)', marginTop: 4 }}>
                      {j.department || 'General'} • {j.location} • {j.workMode} • {j.employmentType} • {j.salary}
                    </div>
                    <div style={{ fontSize: 12.5, color: 'var(--cp-text-muted)', marginTop: 6, display: 'flex', gap: 14, flexWrap: 'wrap' }}>
                      <span><strong>{j.totalApplications || 0}</strong> Applications</span>
                      <span><strong>{j.shortlistedCount || 0}</strong> Shortlisted</span>
                      <span><strong>{j.interviewCount || 0}</strong> Interviews</span>
                      <span><strong>{j.views || 0}</strong> Views</span>
                      {j.applicationDeadline && <span>Deadline: <strong>{j.applicationDeadline}</strong></span>}
                    </div>
                  </div>
                </div>

                {/* Row Actions */}
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                  <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" title="View Details" onClick={() => setDetailsJob(j)}>
                    <Eye size={14} /> Details
                  </button>
                  <button
                    type="button"
                    className="cp-btn cp-btn-secondary cp-btn-sm"
                    title="Edit Job"
                    onClick={() => {
                      setEditingJob(j);
                      setWizardOpen(true);
                    }}
                  >
                    <Edit3 size={14} />
                  </button>
                  <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" title="Duplicate Job" onClick={() => handleDuplicate(j.id)}>
                    <Copy size={14} />
                  </button>
                  <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" title="Manage Applicants" onClick={() => navigate('/company/applications')}>
                    <Users size={14} />
                  </button>
                  <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" title="View Analytics" onClick={() => navigate('/company/job-analytics')}>
                    <BarChart3 size={14} />
                  </button>
                  {j.status === 'Active' ? (
                    <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" title="Pause Job" onClick={() => handleStatusChange(j.id, 'Paused')}>
                      <PauseCircle size={14} />
                    </button>
                  ) : (
                    <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" title="Activate / Reopen" onClick={() => handleStatusChange(j.id, 'Active')}>
                      <PlayCircle size={14} />
                    </button>
                  )}
                  {j.status !== 'Closed' && (
                    <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" title="Close Job" onClick={() => handleStatusChange(j.id, 'Closed')}>
                      <XCircle size={14} />
                    </button>
                  )}
                  <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" title="Archive Job" onClick={() => handleStatusChange(j.id, 'Archived')}>
                    <Archive size={14} />
                  </button>
                  <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" style={{ color: 'var(--cp-error)' }} title="Delete Job" onClick={() => handleDelete(j.id)}>
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Pagination */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 16, fontSize: 13, color: 'var(--cp-text-muted)', flexWrap: 'wrap', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span>Showing {pagedJobs.length} of {jobs.length} jobs</span>
            <select className="cp-select" style={{ width: 104, height: 30 }} value={pageSize} onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }}>
              {[5, 10, 20, 50].map((n) => <option key={n} value={n}>{n} / pg</option>)}
            </select>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</button>
            <span style={{ display: 'flex', alignItems: 'center', padding: '0 8px' }}>Page {page} of {totalPages}</span>
            <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>Next</button>
          </div>
        </div>
      </div>

      {/* Details Modal */}
      {detailsJob && (
        <JobDetailsModal
          job={detailsJob}
          onClose={() => setDetailsJob(null)}
          onEdit={(j) => {
            setEditingJob(j);
            setWizardOpen(true);
          }}
          onStatusChange={handleStatusChange}
        />
      )}
    </div>
  );
}
