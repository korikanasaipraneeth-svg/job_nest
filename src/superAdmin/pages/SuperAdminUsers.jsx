import { useEffect, useState, useCallback, useRef } from 'react';
import {
  Users,
  UserCheck,
  UserX,
  Clock,
  Briefcase,
  Building2,
  UserPlus,
  Search,
  Filter,
  Download,
  RefreshCw,
  Shield,
  Mail,
  Phone,
  CheckCircle2,
  AlertCircle,
  XCircle,
  MoreVertical,
  Eye,
  Edit3,
  KeyRound,
  LogOut,
  Trash2,
  ChevronLeft,
  ChevronRight,
  X,
  History,
  ArrowUpDown,
} from 'lucide-react';
import { useSuperAdminAuth } from '../context/SuperAdminAuthContext';

const STATUS_BADGE = {
  Active: 'cp-badge-success',
  Suspended: 'cp-badge-error',
  Deactivated: 'cp-badge-secondary',
  Pending: 'cp-badge-warning',
};

const VERIFY_BADGE = {
  Verified: { cls: 'cp-badge-success', icon: CheckCircle2 },
  Pending: { cls: 'cp-badge-warning', icon: Clock },
  Rejected: { cls: 'cp-badge-error', icon: XCircle },
  Expired: { cls: 'cp-badge-secondary', icon: AlertCircle },
};

function formatDate(val) {
  if (!val) return '—';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function formatDateTime(val) {
  if (!val) return 'Never';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getInitials(name) {
  return String(name || 'U')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');
}

export default function SuperAdminUsers() {
  const { apiFetch, token } = useSuperAdminAuth();

  const [users, setUsers] = useState([]);
  const [kpis, setKpis] = useState(null);
  const [companies, setCompanies] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState(null);

  // Filters & Pagination
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('All');
  const [status, setStatus] = useState('All');
  const [verification, setVerification] = useState('All');
  const [companyId, setCompanyId] = useState('All');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortDir, setSortDir] = useState('desc');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  // Selection & Menus
  const [selectedIds, setSelectedIds] = useState([]);
  const [openMenuId, setOpenMenuId] = useState(null);

  // Drawer & Modals
  const [drawerUser, setDrawerUser] = useState(null);
  const [drawerData, setDrawerData] = useState(null);
  const [drawerTab, setDrawerTab] = useState('overview');
  const [drawerLoading, setDrawerLoading] = useState(false);

  const [auditModalOpen, setAuditModalOpen] = useState(false);
  const [auditLogs, setAuditLogs] = useState([]);

  const [actionModal, setActionModal] = useState(null);
  const [actionReason, setActionReason] = useState('');
  const [actionConfirmEmail, setActionConfirmEmail] = useState('');
  const [editForm, setEditForm] = useState({ fullName: '', phone: '', role: '' });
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

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(limit),
        sortBy,
        sortDir,
        ...(search ? { search } : {}),
        ...(role !== 'All' ? { role } : {}),
        ...(status !== 'All' ? { status } : {}),
        ...(verification !== 'All' ? { verification } : {}),
        ...(companyId !== 'All' ? { companyId } : {}),
        ...(dateFrom ? { dateFrom } : {}),
        ...(dateTo ? { dateTo } : {}),
      });
      const data = await apiFetch(`/api/super-admin/users?${params.toString()}`);
      setUsers(data.users || []);
      setTotal(data.total || 0);
      setTotalPages(data.totalPages || 1);
      setKpis(data.kpis || null);
      setCompanies(data.companies || []);
    } catch (err) {
      setError(err.message || 'Failed to load users.');
    } finally {
      setLoading(false);
    }
  }, [apiFetch, page, limit, sortBy, sortDir, search, role, status, verification, companyId, dateFrom, dateTo]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const clearFilters = () => {
    setSearchInput('');
    setSearch('');
    setRole('All');
    setStatus('All');
    setVerification('All');
    setCompanyId('All');
    setDateFrom('');
    setDateTo('');
    setPage(1);
  };

  const toggleSort = (col) => {
    if (sortBy === col) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(col);
      setSortDir('asc');
    }
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === users.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(users.filter((u) => !u.isProtected).map((u) => u.id));
    }
  };

  const toggleSelectRow = (id) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const openUserDrawer = async (user) => {
    setOpenMenuId(null);
    setDrawerUser(user);
    setDrawerTab('overview');
    setDrawerLoading(true);
    try {
      const data = await apiFetch(`/api/super-admin/users/${user.id}`);
      setDrawerData(data);
    } catch (err) {
      showToast(err.message || 'Failed to load user details', 'error');
    } finally {
      setDrawerLoading(false);
    }
  };

  const openActionModal = (type, user = null, extra = {}) => {
    setOpenMenuId(null);
    setActionReason('');
    setActionConfirmEmail('');
    if (type === 'edit' && user) {
      setEditForm({ fullName: user.name, phone: user.phone || '', role: user.role });
    }
    setActionModal({ type, user, ...extra });
  };

  const handleConfirmAction = async (e) => {
    e.preventDefault();
    if (!actionModal) return;
    setActionSubmitting(true);
    try {
      const { type, user } = actionModal;
      if (type === 'status') {
        await apiFetch(`/api/super-admin/users/${user.id}/status`, {
          method: 'POST',
          body: JSON.stringify({ status: actionModal.targetStatus, reason: actionReason }),
        });
        showToast(`Account ${actionModal.targetStatus.toLowerCase()} successfully.`);
      } else if (type === 'edit') {
        await apiFetch(`/api/super-admin/users/${user.id}`, {
          method: 'PATCH',
          body: JSON.stringify({ ...editForm, reason: actionReason }),
        });
        showToast('User profile updated.');
      } else if (type === 'verify') {
        await apiFetch(`/api/super-admin/users/${user.id}/verify`, {
          method: 'POST',
          body: JSON.stringify({
            emailVerified: true,
            verificationStatus: 'Verified',
            reason: actionReason,
          }),
        });
        showToast('User verification updated.');
      } else if (type === 'resetPassword') {
        const res = await apiFetch(`/api/super-admin/users/${user.id}/reset-password`, {
          method: 'POST',
          body: JSON.stringify({ reason: actionReason }),
        });
        showToast(res.message || 'Password reset initiated.');
      } else if (type === 'revokeSessions') {
        const res = await apiFetch(`/api/super-admin/users/${user.id}/revoke-sessions`, {
          method: 'POST',
          body: JSON.stringify({ reason: actionReason }),
        });
        showToast(`Revoked ${res.revokedCount || 0} active session(s).`);
      } else if (type === 'delete') {
        await apiFetch(`/api/super-admin/users/${user.id}`, {
          method: 'DELETE',
          body: JSON.stringify({ reason: actionReason, confirmEmail: actionConfirmEmail }),
        });
        showToast('User account deleted.');
        if (drawerUser?.id === user.id) setDrawerUser(null);
      } else if (type === 'bulk') {
        const res = await apiFetch('/api/super-admin/users/bulk', {
          method: 'POST',
          body: JSON.stringify({
            userIds: selectedIds,
            action: actionModal.bulkAction,
            reason: actionReason,
          }),
        });
        showToast(`Bulk action complete: ${res.updatedCount} updated, ${res.skippedCount} skipped.`);
        setSelectedIds([]);
      }
      setActionModal(null);
      loadUsers();
      if (drawerUser && user && drawerUser.id === user.id && type !== 'delete') {
        openUserDrawer(user);
      }
    } catch (err) {
      showToast(err.message || 'Action failed.', 'error');
    } finally {
      setActionSubmitting(false);
    }
  };

  const handleExportCsv = async (onlySelected = false) => {
    try {
      const params = new URLSearchParams();
      if (onlySelected && selectedIds.length > 0) {
        params.set('ids', selectedIds.join(','));
      } else {
        if (search) params.set('search', search);
        if (role !== 'All') params.set('role', role);
        if (status !== 'All') params.set('status', status);
      }
      const res = await fetch(`/api/super-admin/users/export?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Export failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `jobnest-users-${Date.now()}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('CSV export downloaded and logged.');
    } catch (err) {
      showToast(err.message || 'Failed to export users.', 'error');
    }
  };

  const openAuditModal = async () => {
    setAuditModalOpen(true);
    try {
      const data = await apiFetch('/api/super-admin/users/audit-logs');
      setAuditLogs(data.logs || []);
    } catch (err) {
      showToast(err.message || 'Failed to load audit logs.', 'error');
    }
  };

  const kpiCards = [
    { label: 'Total Users', value: kpis?.totalUsers ?? '—', icon: Users, color: '#6d28d9' },
    { label: 'Active Users', value: kpis?.activeUsers ?? '—', icon: UserCheck, color: '#16a34a' },
    { label: 'Suspended', value: kpis?.suspendedUsers ?? '—', icon: UserX, color: '#dc2626' },
    { label: 'Pending Verify', value: kpis?.pendingVerification ?? '—', icon: Clock, color: '#d97706' },
    { label: 'Candidates', value: kpis?.candidates ?? '—', icon: Briefcase, color: '#2563eb' },
    { label: 'Recruiters', value: kpis?.recruiters ?? '—', icon: Shield, color: '#7c3aed' },
    { label: 'Company Owners', value: kpis?.companyOwners ?? '—', icon: Building2, color: '#0891b2' },
    { label: 'New (7 Days)', value: kpis?.recentlyRegistered ?? '—', icon: UserPlus, color: '#059669' },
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
          <h1 style={{ fontSize: 20, fontWeight: 700, margin: 0 }}>User Management & Account Governance</h1>
          <p style={{ fontSize: 13, color: 'var(--cp-text-muted)', margin: '4px 0 0' }}>
            Monitor accounts, enforce RBAC, verify identities, and audit security events across JobNest.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={openAuditModal}>
            <History size={15} /> Audit Logs
          </button>
          <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => handleExportCsv(false)}>
            <Download size={15} /> Export CSV
          </button>
          <button type="button" className="cp-btn cp-btn-primary cp-btn-sm" onClick={loadUsers} disabled={loading}>
            <RefreshCw size={15} /> Refresh
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 12 }}>
        {kpiCards.map((k) => {
          const Icon = k.icon;
          return (
            <div key={k.label} className="cp-card" style={{ padding: 14, display: 'flex', alignItems: 'center', gap: 12 }}>
              <div
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 10,
                  background: `${k.color}15`,
                  color: k.color,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <Icon size={18} />
              </div>
              <div>
                <div style={{ fontSize: 12, color: 'var(--cp-text-muted)', fontWeight: 500 }}>{k.label}</div>
                <div style={{ fontSize: 20, fontWeight: 700, color: 'var(--cp-text)' }}>{k.value}</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Filter Bar */}
      <div className="cp-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ position: 'relative', flex: '1 1 240px' }}>
            <Search size={15} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--cp-text-muted)' }} />
            <input
              type="text"
              className="cp-input"
              style={{ paddingLeft: 32, width: '100%' }}
              placeholder="Search name, email, ID, phone, or company..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
          </div>

          <select className="cp-input" style={{ width: 'auto' }} value={role} onChange={(e) => { setRole(e.target.value); setPage(1); }}>
            <option value="All">All Roles</option>
            <option value="Candidate">Candidate</option>
            <option value="Recruiter">Recruiter</option>
            <option value="Company Owner">Company Owner</option>
            <option value="Admin">Admin</option>
          </select>

          <select className="cp-input" style={{ width: 'auto' }} value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
            <option value="All">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Suspended">Suspended</option>
            <option value="Deactivated">Deactivated</option>
            <option value="Pending">Pending</option>
          </select>

          <select className="cp-input" style={{ width: 'auto' }} value={verification} onChange={(e) => { setVerification(e.target.value); setPage(1); }}>
            <option value="All">All Verification</option>
            <option value="Verified">Verified</option>
            <option value="Pending">Pending</option>
            <option value="Rejected">Rejected</option>
            <option value="Expired">Expired</option>
          </select>

          <select className="cp-input" style={{ width: 'auto' }} value={companyId} onChange={(e) => { setCompanyId(e.target.value); setPage(1); }}>
            <option value="All">All Companies</option>
            {companies.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>

          <input type="date" className="cp-input" style={{ width: 'auto' }} value={dateFrom} onChange={(e) => { setDateFrom(e.target.value); setPage(1); }} title="Registered from" />
          <input type="date" className="cp-input" style={{ width: 'auto' }} value={dateTo} onChange={(e) => { setDateTo(e.target.value); setPage(1); }} title="Registered to" />

          <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={clearFilters}>
            <Filter size={14} /> Clear
          </button>
        </div>

        {/* Bulk Action Bar */}
        {selectedIds.length > 0 && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 10,
              padding: '10px 14px',
              borderRadius: 8,
              background: '#f5f3ff',
              border: '1px solid #ddd6fe',
            }}
          >
            <span style={{ fontSize: 13, fontWeight: 600, color: '#5b21b6' }}>
              {selectedIds.length} user(s) selected
            </span>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => openActionModal('bulk', null, { bulkAction: 'activate', title: 'Reactivate Selected Users' })}>
                Reactivate
              </button>
              <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => openActionModal('bulk', null, { bulkAction: 'suspend', title: 'Suspend Selected Users' })}>
                Suspend
              </button>
              <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => openActionModal('bulk', null, { bulkAction: 'verify_email', title: 'Verify Email for Selected Users' })}>
                Verify Email
              </button>
              <button type="button" className="cp-btn cp-btn-primary cp-btn-sm" onClick={() => handleExportCsv(true)}>
                <Download size={14} /> Export Selected
              </button>
              <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => setSelectedIds([])}>
                Clear
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Directory Table */}
      <div className="cp-card" style={{ padding: 0, overflow: 'hidden' }}>
        {error ? (
          <div style={{ padding: 32, textAlign: 'center', color: 'var(--cp-error)' }}>
            <AlertCircle size={24} style={{ marginBottom: 8 }} />
            <div style={{ fontWeight: 600 }}>{error}</div>
          </div>
        ) : loading ? (
          <div style={{ padding: 40, textAlign: 'center', color: 'var(--cp-text-muted)' }}>
            Loading user directory...
          </div>
        ) : users.length === 0 ? (
          <div style={{ padding: 40, textAlign: 'center', color: 'var(--cp-text-muted)' }}>
            No users match your current filters.
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: '1px solid var(--cp-border)', textAlign: 'left' }}>
                  <th style={{ padding: '12px 14px', width: 36 }}>
                    <input
                      type="checkbox"
                      checked={users.length > 0 && selectedIds.length === users.filter((u) => !u.isProtected).length}
                      onChange={toggleSelectAll}
                      aria-label="Select all users"
                    />
                  </th>
                  <th style={{ padding: '12px 14px', cursor: 'pointer' }} onClick={() => toggleSort('name')}>
                    User <ArrowUpDown size={12} style={{ verticalAlign: 'middle' }} />
                  </th>
                  <th style={{ padding: '12px 14px' }}>Contact</th>
                  <th style={{ padding: '12px 14px', cursor: 'pointer' }} onClick={() => toggleSort('role')}>
                    Role <ArrowUpDown size={12} style={{ verticalAlign: 'middle' }} />
                  </th>
                  <th style={{ padding: '12px 14px' }}>Company</th>
                  <th style={{ padding: '12px 14px' }}>Verification</th>
                  <th style={{ padding: '12px 14px', cursor: 'pointer' }} onClick={() => toggleSort('status')}>
                    Status <ArrowUpDown size={12} style={{ verticalAlign: 'middle' }} />
                  </th>
                  <th style={{ padding: '12px 14px', cursor: 'pointer' }} onClick={() => toggleSort('createdAt')}>
                    Registered <ArrowUpDown size={12} style={{ verticalAlign: 'middle' }} />
                  </th>
                  <th style={{ padding: '12px 14px' }}>Profile</th>
                  <th style={{ padding: '12px 14px', textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => {
                  const vInfo = VERIFY_BADGE[u.verificationStatus] || VERIFY_BADGE.Pending;
                  const VIcon = vInfo.icon;
                  return (
                    <tr key={u.id} style={{ borderBottom: '1px solid var(--cp-border)' }}>
                      <td style={{ padding: '12px 14px' }}>
                        <input
                          type="checkbox"
                          disabled={u.isProtected}
                          checked={selectedIds.includes(u.id)}
                          onChange={() => toggleSelectRow(u.id)}
                          aria-label={`Select ${u.name}`}
                        />
                      </td>
                      <td style={{ padding: '12px 14px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <div
                            style={{
                              width: 34,
                              height: 34,
                              borderRadius: '50%',
                              background: '#ede9fe',
                              color: '#5b21b6',
                              fontWeight: 700,
                              fontSize: 12,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0,
                            }}
                          >
                            {getInitials(u.name)}
                          </div>
                          <div>
                            <div style={{ fontWeight: 600, color: 'var(--cp-text)' }}>{u.name}</div>
                            <div style={{ fontSize: 11, color: 'var(--cp-text-muted)', fontFamily: 'monospace' }}>{u.id}</div>
                          </div>
                        </div>
                      </td>
                      <td style={{ padding: '12px 14px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                          <Mail size={12} color="var(--cp-text-muted)" /> {u.email}
                        </div>
                        <div style={{ fontSize: 11, color: 'var(--cp-text-muted)', display: 'flex', alignItems: 'center', gap: 5, marginTop: 2 }}>
                          <Phone size={11} /> {u.phone || '—'}
                        </div>
                      </td>
                      <td style={{ padding: '12px 14px' }}>
                        <span className="cp-badge cp-badge-primary">{u.role}</span>
                      </td>
                      <td style={{ padding: '12px 14px', color: 'var(--cp-text-muted)' }}>{u.companyName}</td>
                      <td style={{ padding: '12px 14px' }}>
                        <span className={`cp-badge ${vInfo.cls}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <VIcon size={12} /> {u.verificationStatus}
                        </span>
                      </td>
                      <td style={{ padding: '12px 14px' }}>
                        <span className={`cp-badge ${STATUS_BADGE[u.status] || 'cp-badge-secondary'}`}>{u.status}</span>
                      </td>
                      <td style={{ padding: '12px 14px' }}>
                        <div>{formatDate(u.createdAt)}</div>
                        <div style={{ fontSize: 11, color: 'var(--cp-text-muted)' }}>Last: {formatDate(u.lastLoginAt)}</div>
                      </td>
                      <td style={{ padding: '12px 14px', minWidth: 90 }}>
                        <div style={{ fontSize: 11, fontWeight: 600, marginBottom: 4 }}>{u.profileCompletion}%</div>
                        <div style={{ height: 5, borderRadius: 4, background: '#e2e8f0', overflow: 'hidden' }}>
                          <div style={{ width: `${u.profileCompletion}%`, height: '100%', background: '#7c3aed' }} />
                        </div>
                      </td>
                      <td style={{ padding: '12px 14px', textAlign: 'right', position: 'relative' }}>
                        <div style={{ display: 'inline-flex', gap: 6 }}>
                          <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => openUserDrawer(u)} title="View Details">
                            <Eye size={14} />
                          </button>
                          <button
                            type="button"
                            className="cp-btn cp-btn-secondary cp-btn-sm"
                            onClick={() => setOpenMenuId(openMenuId === u.id ? null : u.id)}
                            title="More actions"
                          >
                            <MoreVertical size={14} />
                          </button>
                        </div>
                        {openMenuId === u.id && (
                          <div
                            style={{
                              position: 'absolute',
                              right: 14,
                              top: 44,
                              zIndex: 50,
                              background: '#fff',
                              border: '1px solid var(--cp-border)',
                              borderRadius: 8,
                              boxShadow: '0 10px 25px rgba(0,0,0,0.12)',
                              minWidth: 185,
                              padding: 6,
                              textAlign: 'left',
                            }}
                          >
                            <button type="button" className="cp-nav-item" style={{ width: '100%', border: 'none', background: 'none', fontSize: 13 }} onClick={() => openUserDrawer(u)}>
                              <Eye size={14} /> View Profile
                            </button>
                            {!u.isProtected && (
                              <>
                                <button type="button" className="cp-nav-item" style={{ width: '100%', border: 'none', background: 'none', fontSize: 13 }} onClick={() => openActionModal('edit', u)}>
                                  <Edit3 size={14} /> Edit Profile
                                </button>
                                <button
                                  type="button"
                                  className="cp-nav-item"
                                  style={{ width: '100%', border: 'none', background: 'none', fontSize: 13 }}
                                  onClick={() => openActionModal('status', u, { targetStatus: u.status === 'Active' ? 'Suspended' : 'Active' })}
                                >
                                  {u.status === 'Active' ? <UserX size={14} /> : <UserCheck size={14} />}
                                  {u.status === 'Active' ? 'Suspend Account' : 'Reactivate Account'}
                                </button>
                                <button type="button" className="cp-nav-item" style={{ width: '100%', border: 'none', background: 'none', fontSize: 13 }} onClick={() => openActionModal('verify', u)}>
                                  <CheckCircle2 size={14} /> Mark Verified
                                </button>
                                <button type="button" className="cp-nav-item" style={{ width: '100%', border: 'none', background: 'none', fontSize: 13 }} onClick={() => openActionModal('resetPassword', u)}>
                                  <KeyRound size={14} /> Reset Password
                                </button>
                                <button type="button" className="cp-nav-item" style={{ width: '100%', border: 'none', background: 'none', fontSize: 13 }} onClick={() => openActionModal('revokeSessions', u)}>
                                  <LogOut size={14} /> Revoke Sessions
                                </button>
                                <button
                                  type="button"
                                  className="cp-nav-item"
                                  style={{ width: '100%', border: 'none', background: 'none', fontSize: 13, color: 'var(--cp-error)' }}
                                  onClick={() => openActionModal('delete', u)}
                                >
                                  <Trash2 size={14} /> Delete Account
                                </button>
                              </>
                            )}
                          </div>
                        )}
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
            Showing {users.length} of {total} users • Page {page} of {totalPages}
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

      {/* User Details Drawer */}
      {drawerUser && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(15,23,42,0.45)', display: 'flex', justifyContent: 'flex-end' }} onClick={() => setDrawerUser(null)}>
          <div
            style={{ width: '100%', maxWidth: 540, background: '#fff', height: '100%', overflowY: 'auto', padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h2 style={{ fontSize: 18, fontWeight: 700, margin: 0 }}>{drawerUser.name}</h2>
                <div style={{ fontSize: 12, color: 'var(--cp-text-muted)' }}>{drawerUser.email} • {drawerUser.role}</div>
              </div>
              <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => setDrawerUser(null)}>
                <X size={16} />
              </button>
            </div>

            <div style={{ display: 'flex', gap: 8, borderBottom: '1px solid var(--cp-border)', paddingBottom: 8 }}>
              {['overview', 'security', 'audit'].map((t) => (
                <button
                  key={t}
                  type="button"
                  className={`cp-btn cp-btn-sm ${drawerTab === t ? 'cp-btn-primary' : 'cp-btn-secondary'}`}
                  onClick={() => setDrawerTab(t)}
                  style={{ textTransform: 'capitalize' }}
                >
                  {t}
                </button>
              ))}
            </div>

            {drawerLoading ? (
              <div style={{ padding: 24, textAlign: 'center', color: 'var(--cp-text-muted)' }}>Loading user profile...</div>
            ) : (
              <>
                {drawerTab === 'overview' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: 13 }}>
                    <div className="cp-card" style={{ padding: 14 }}>
                      <div style={{ fontWeight: 700, marginBottom: 8 }}>Account & Identity</div>
                      <div><strong>User ID:</strong> {drawerUser.id}</div>
                      <div><strong>Status:</strong> {drawerUser.status}</div>
                      <div><strong>Role:</strong> {drawerUser.role}</div>
                      <div><strong>Company:</strong> {drawerUser.companyName}</div>
                      <div><strong>Registered:</strong> {formatDateTime(drawerUser.createdAt)}</div>
                      <div><strong>Profile Completion:</strong> {drawerUser.profileCompletion}%</div>
                    </div>
                    <div className="cp-card" style={{ padding: 14 }}>
                      <div style={{ fontWeight: 700, marginBottom: 8 }}>Verification Status</div>
                      <div><strong>Email Verified:</strong> {drawerUser.emailVerified ? 'Yes' : 'No'}</div>
                      <div><strong>Phone Verified:</strong> {drawerUser.phoneVerified ? 'Yes' : 'No'}</div>
                      <div><strong>Overall Status:</strong> {drawerUser.verificationStatus}</div>
                    </div>
                    {drawerData?.extraProfile && (
                      <div className="cp-card" style={{ padding: 14 }}>
                        <div style={{ fontWeight: 700, marginBottom: 8 }}>Role Profile</div>
                        {Object.entries(drawerData.extraProfile).map(([k, v]) => (
                          <div key={k}><strong>{k}:</strong> {Array.isArray(v) ? v.join(', ') || '—' : String(v)}</div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {drawerTab === 'security' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: 13 }}>
                    <div className="cp-card" style={{ padding: 14 }}>
                      <div style={{ fontWeight: 700, marginBottom: 8 }}>Session & Login Monitoring</div>
                      <div><strong>Last Login:</strong> {formatDateTime(drawerUser.lastLoginAt)}</div>
                      <div><strong>Active Sessions:</strong> {drawerData?.sessions?.length || 0}</div>
                      <div><strong>Failed Login Attempts:</strong> {drawerUser.failedLoginAttempts || 0}</div>
                      {!drawerUser.isProtected && (
                        <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                          <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => openActionModal('revokeSessions', drawerUser)}>
                            Revoke All Sessions
                          </button>
                          <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => openActionModal('resetPassword', drawerUser)}>
                            Initiate Password Reset
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {drawerTab === 'audit' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 12 }}>
                    {(drawerData?.auditLogs || []).length === 0 ? (
                      <div style={{ color: 'var(--cp-text-muted)' }}>No audit events recorded for this user.</div>
                    ) : (
                      drawerData.auditLogs.map((l) => (
                        <div key={l.id} style={{ padding: 10, border: '1px solid var(--cp-border)', borderRadius: 8 }}>
                          <div style={{ fontWeight: 600 }}>{l.action}</div>
                          <div style={{ color: 'var(--cp-text-muted)' }}>{l.details}</div>
                          <div style={{ fontSize: 11, color: 'var(--cp-text-muted)', marginTop: 4 }}>{formatDateTime(l.createdAt)}</div>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* Confirmation / Action Modal */}
      {actionModal && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1100, background: 'rgba(15,23,42,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
          <form className="cp-card" style={{ width: '100%', maxWidth: 440, display: 'flex', flexDirection: 'column', gap: 12 }} onSubmit={handleConfirmAction}>
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>
              {actionModal.title || `Confirm ${actionModal.type}`}
            </h3>
            {actionModal.user && (
              <div style={{ fontSize: 13, color: 'var(--cp-text-muted)' }}>
                Target: <strong>{actionModal.user.name}</strong> ({actionModal.user.email})
              </div>
            )}
            {actionModal.type === 'edit' && (
              <>
                <input className="cp-input" placeholder="Full Name" value={editForm.fullName} onChange={(e) => setEditForm({ ...editForm, fullName: e.target.value })} required />
                <input className="cp-input" placeholder="Phone" value={editForm.phone} onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })} />
              </>
            )}
            {actionModal.type === 'delete' && (
              <input
                className="cp-input"
                placeholder={`Type ${actionModal.user.email} to confirm`}
                value={actionConfirmEmail}
                onChange={(e) => setActionConfirmEmail(e.target.value)}
                required
              />
            )}
            <textarea
              className="cp-input"
              rows={3}
              placeholder="Enter administrative reason (required for audit log)..."
              value={actionReason}
              onChange={(e) => setActionReason(e.target.value)}
              required
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => setActionModal(null)}>
                Cancel
              </button>
              <button type="submit" className="cp-btn cp-btn-primary cp-btn-sm" disabled={actionSubmitting}>
                {actionSubmitting ? 'Processing...' : 'Confirm'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Audit Log Modal */}
      {auditModalOpen && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1100, background: 'rgba(15,23,42,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
          <div className="cp-card" style={{ width: '100%', maxWidth: 680, maxHeight: '80vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>User Management Audit Logs</h3>
              <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => setAuditModalOpen(false)}>
                <X size={16} />
              </button>
            </div>
            {auditLogs.length === 0 ? (
              <p style={{ fontSize: 13, color: 'var(--cp-text-muted)' }}>No user management audit logs recorded yet.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {auditLogs.map((l) => (
                  <div key={l.id} style={{ padding: 10, border: '1px solid var(--cp-border)', borderRadius: 8, fontSize: 12 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600 }}>
                      <span>{l.action}</span>
                      <span style={{ color: 'var(--cp-text-muted)' }}>{formatDateTime(l.createdAt)}</span>
                    </div>
                    <div style={{ color: 'var(--cp-text-muted)', marginTop: 4 }}>{l.details}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
