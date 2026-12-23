import { useEffect, useState, useCallback, useRef } from 'react';
import {
  UserPlus,
  Eye,
  EyeOff,
  KeyRound,
  RefreshCw,
  Search,
  Edit3,
  UserX,
  UserCheck,
  Trash2,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  X,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { useSuperAdminAuth } from '../context/SuperAdminAuthContext';

function getPasswordStrength(pw) {
  if (!pw) return { label: '', score: 0, color: '#e2e8f0' };
  let score = 0;
  if (pw.length >= 8) score += 1;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score += 1;
  if (/\d/.test(pw)) score += 1;
  if (/[^A-Za-z0-9]/.test(pw)) score += 1;
  if (score <= 1) return { label: 'Weak', score: 25, color: '#ef4444' };
  if (score === 2) return { label: 'Fair', score: 50, color: '#f59e0b' };
  if (score === 3) return { label: 'Good', score: 75, color: '#3b82f6' };
  return { label: 'Strong', score: 100, color: '#16a34a' };
}

function generateSecurePassword() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%^&*';
  const arr = new Uint32Array(14);
  crypto.getRandomValues(arr);
  return Array.from(arr, (n) => chars[n % chars.length]).join('');
}

function formatDate(val) {
  if (!val) return '—';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export default function SuperAdminAdmins() {
  const { apiFetch, admin: currentAdmin } = useSuperAdminAuth();

  const [admins, setAdmins] = useState([]);
  const [roles, setRoles] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState(null);

  // Create form state
  const [form, setForm] = useState({ fullName: '', email: '', role: 'Company Verification Admin', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  // Directory filters & pagination
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortDir, setSortDir] = useState('desc');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  // Modals
  const [viewAdmin, setViewAdmin] = useState(null);
  const [editAdmin, setEditAdmin] = useState(null);
  const [editForm, setEditForm] = useState({ fullName: '', email: '', role: '' });
  const [confirmModal, setConfirmModal] = useState(null);
  const [modalLoading, setModalLoading] = useState(false);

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

  const loadAdmins = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(limit),
        sortBy,
        sortDir,
        ...(search ? { search } : {}),
        ...(roleFilter !== 'All' ? { role: roleFilter } : {}),
        ...(statusFilter !== 'All' ? { status: statusFilter } : {}),
      });
      const data = await apiFetch(`/api/super-admin/admins?${params.toString()}`);
      setAdmins(data.admins || []);
      setRoles(data.roles || []);
      setTotal(data.total ?? (data.admins || []).length);
      setTotalPages(data.totalPages || 1);
    } catch (err) {
      setError(err.message || 'Failed to load administrators.');
    } finally {
      setLoading(false);
    }
  }, [apiFetch, page, limit, sortBy, sortDir, search, roleFilter, statusFilter]);

  useEffect(() => {
    loadAdmins();
  }, [loadAdmins]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!form.fullName.trim() || !form.email.trim() || !form.password) {
      setFormError('Full name, email, and password are required.');
      return;
    }
    if (form.password.length < 8) {
      setFormError('Password must be at least 8 characters.');
      return;
    }
    setSubmitting(true);
    try {
      await apiFetch('/api/super-admin/admins', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setForm({ fullName: '', email: '', role: roles[1] || 'Company Verification Admin', password: '' });
      setShowPassword(false);
      showToast('Administrator account created successfully.');
      loadAdmins();
    } catch (err) {
      setFormError(err.message || 'Failed to create administrator.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editAdmin) return;
    setModalLoading(true);
    try {
      await apiFetch(`/api/super-admin/admins/${editAdmin.id}`, {
        method: 'PATCH',
        body: JSON.stringify(editForm),
      });
      showToast('Administrator updated successfully.');
      setEditAdmin(null);
      loadAdmins();
    } catch (err) {
      showToast(err.message || 'Failed to update administrator.', 'error');
    } finally {
      setModalLoading(false);
    }
  };

  const handleConfirmAction = async () => {
    if (!confirmModal) return;
    setModalLoading(true);
    try {
      const { type, target } = confirmModal;
      if (type === 'status') {
        const nextStatus = target.status === 'Active' ? 'Suspended' : 'Active';
        await apiFetch(`/api/super-admin/admins/${target.id}/status`, {
          method: 'POST',
          body: JSON.stringify({ status: nextStatus }),
        });
        showToast(`Administrator ${nextStatus.toLowerCase()}.`);
      } else if (type === 'delete') {
        await apiFetch(`/api/super-admin/admins/${target.id}`, { method: 'DELETE' });
        showToast('Administrator deleted.');
      }
      setConfirmModal(null);
      loadAdmins();
    } catch (err) {
      showToast(err.message || 'Action failed.', 'error');
    } finally {
      setModalLoading(false);
    }
  };

  const toggleSort = (col) => {
    if (sortBy === col) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else {
      setSortBy(col);
      setSortDir('asc');
    }
  };

  const strength = getPasswordStrength(form.password);
  const isSuperAdmin = currentAdmin?.role === 'Super Admin';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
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
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            boxShadow: '0 10px 25px rgba(0,0,0,0.1)',
          }}
        >
          {toast.type === 'error' ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}
          {toast.message}
        </div>
      )}

      {/* Create Administrator Card */}
      <div className="cp-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 8 }}>
          <div>
            <h2 style={{ fontSize: 17, fontWeight: 700, margin: 0 }}>Create Administrator Account</h2>
            <p style={{ fontSize: 13, color: 'var(--cp-text-muted)', margin: '4px 0 0' }}>
              Provision role-scoped platform administrators using existing RBAC roles.
            </p>
          </div>
          {!isSuperAdmin && (
            <span className="cp-badge cp-badge-warning">View Only (Super Admin required to create)</span>
          )}
        </div>

        {formError && (
          <div style={{ padding: '10px 12px', borderRadius: 8, background: '#fef2f2', color: '#991b1b', fontSize: 13, marginBottom: 12 }}>
            {formError}
          </div>
        )}

        <form onSubmit={handleCreate} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 14, alignItems: 'start' }}>
          <div>
            <label className="cp-label">Full Name</label>
            <input
              className="cp-input"
              placeholder="e.g. Priya Nair"
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              disabled={!isSuperAdmin || submitting}
              required
            />
          </div>

          <div>
            <label className="cp-label">Email Address</label>
            <input
              type="email"
              className="cp-input"
              placeholder="admin@jobnest.in"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              disabled={!isSuperAdmin || submitting}
              required
            />
          </div>

          <div>
            <label className="cp-label">Role</label>
            <select
              className="cp-select"
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
              disabled={!isSuperAdmin || submitting}
            >
              {roles.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="cp-label" style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Password</span>
              <button
                type="button"
                onClick={() => setForm({ ...form, password: generateSecurePassword() })}
                disabled={!isSuperAdmin || submitting}
                style={{ background: 'none', border: 'none', color: '#7c3aed', fontSize: 12, fontWeight: 600, cursor: 'pointer', padding: 0, display: 'inline-flex', alignItems: 'center', gap: 4 }}
              >
                <KeyRound size={12} /> Generate
              </button>
            </label>
            <div style={{ position: 'relative' }}>
              <input
                type={showPassword ? 'text' : 'password'}
                className="cp-input"
                style={{ paddingRight: 36 }}
                placeholder="Min. 8 characters"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                disabled={!isSuperAdmin || submitting}
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--cp-text-muted)' }}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            {form.password && (
              <div style={{ marginTop: 6 }}>
                <div style={{ height: 4, borderRadius: 4, background: '#e2e8f0', overflow: 'hidden' }}>
                  <div style={{ width: `${strength.score}%`, height: '100%', background: strength.color, transition: 'width 0.2s' }} />
                </div>
                <div style={{ fontSize: 11, color: strength.color, fontWeight: 600, marginTop: 2 }}>{strength.label}</div>
              </div>
            )}
          </div>

          <div style={{ display: 'flex', gap: 8, alignItems: 'center', paddingTop: 24 }}>
            <button type="submit" className="cp-btn cp-btn-primary" disabled={!isSuperAdmin || submitting}>
              <UserPlus size={16} /> {submitting ? 'Creating...' : 'Create Admin'}
            </button>
            <button
              type="button"
              className="cp-btn cp-btn-secondary"
              disabled={submitting}
              onClick={() => {
                setForm({ fullName: '', email: '', role: roles[1] || 'Company Verification Admin', password: '' });
                setFormError('');
              }}
            >
              <RotateCcw size={15} /> Clear
            </button>
          </div>
        </form>
      </div>

      {/* Platform Administrators Directory */}
      <div className="cp-card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--cp-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h1 style={{ fontSize: 18, fontWeight: 700, margin: 0 }}>Platform Administrators</h1>
            <div style={{ fontSize: 12, color: 'var(--cp-text-muted)' }}>{total} administrator account(s)</div>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <div style={{ position: 'relative' }}>
              <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--cp-text-muted)' }} />
              <input
                className="cp-input"
                style={{ paddingLeft: 30, width: 210 }}
                placeholder="Search name or email..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
              />
            </div>

            <select className="cp-input" style={{ width: 'auto' }} value={roleFilter} onChange={(e) => { setRoleFilter(e.target.value); setPage(1); }}>
              <option value="All">All Roles</option>
              {roles.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>

            <select className="cp-input" style={{ width: 'auto' }} value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
              <option value="All">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Suspended">Suspended</option>
            </select>

            <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={loadAdmins} disabled={loading}>
              <RefreshCw size={14} /> Refresh
            </button>
          </div>
        </div>

        {error ? (
          <div style={{ padding: 32, textAlign: 'center', color: 'var(--cp-error)' }}>{error}</div>
        ) : loading ? (
          <div style={{ padding: 36, textAlign: 'center', color: 'var(--cp-text-muted)' }}>Loading administrators...</div>
        ) : admins.length === 0 ? (
          <div style={{ padding: 36, textAlign: 'center', color: 'var(--cp-text-muted)' }}>No administrators match your filters.</div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: '1px solid var(--cp-border)', textAlign: 'left' }}>
                  <th style={{ padding: '12px 16px', cursor: 'pointer' }} onClick={() => toggleSort('fullName')}>
                    Administrator <ArrowUpDown size={12} style={{ verticalAlign: 'middle' }} />
                  </th>
                  <th style={{ padding: '12px 16px', cursor: 'pointer' }} onClick={() => toggleSort('email')}>
                    Email <ArrowUpDown size={12} style={{ verticalAlign: 'middle' }} />
                  </th>
                  <th style={{ padding: '12px 16px', cursor: 'pointer' }} onClick={() => toggleSort('role')}>
                    Role <ArrowUpDown size={12} style={{ verticalAlign: 'middle' }} />
                  </th>
                  <th style={{ padding: '12px 16px' }}>Status</th>
                  <th style={{ padding: '12px 16px', cursor: 'pointer' }} onClick={() => toggleSort('createdAt')}>
                    Created <ArrowUpDown size={12} style={{ verticalAlign: 'middle' }} />
                  </th>
                  <th style={{ padding: '12px 16px' }}>Last Login</th>
                  <th style={{ padding: '12px 16px', textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {admins.map((a) => {
                  const isProtected = a.id === 'sa-root-1' || a.id === currentAdmin?.id;
                  return (
                    <tr key={a.id} style={{ borderBottom: '1px solid var(--cp-border)' }}>
                      <td style={{ padding: '12px 16px', fontWeight: 600 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <ShieldCheck size={16} color="#7c3aed" />
                          <span>{a.fullName}</span>
                        </div>
                      </td>
                      <td style={{ padding: '12px 16px', color: 'var(--cp-text-muted)' }}>{a.email}</td>
                      <td style={{ padding: '12px 16px' }}>
                        <span className="cp-badge cp-badge-primary">{a.role}</span>
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        <span className={`cp-badge ${(a.status || 'Active') === 'Active' ? 'cp-badge-success' : 'cp-badge-error'}`}>
                          {a.status || 'Active'}
                        </span>
                      </td>
                      <td style={{ padding: '12px 16px' }}>{formatDate(a.createdAt)}</td>
                      <td style={{ padding: '12px 16px', color: 'var(--cp-text-muted)' }}>{formatDate(a.lastLoginAt)}</td>
                      <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: 6 }}>
                          <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => setViewAdmin(a)} title="View">
                            <Eye size={14} />
                          </button>
                          {isSuperAdmin && (
                            <>
                              <button
                                type="button"
                                className="cp-btn cp-btn-secondary cp-btn-sm"
                                onClick={() => {
                                  setEditAdmin(a);
                                  setEditForm({ fullName: a.fullName, email: a.email, role: a.role });
                                }}
                                title="Edit"
                              >
                                <Edit3 size={14} />
                              </button>
                              {!isProtected && (
                                <>
                                  <button
                                    type="button"
                                    className="cp-btn cp-btn-secondary cp-btn-sm"
                                    onClick={() => setConfirmModal({ type: 'status', target: a })}
                                    title={(a.status || 'Active') === 'Active' ? 'Suspend' : 'Reactivate'}
                                  >
                                    {(a.status || 'Active') === 'Active' ? <UserX size={14} /> : <UserCheck size={14} />}
                                  </button>
                                  <button
                                    type="button"
                                    className="cp-btn cp-btn-secondary cp-btn-sm"
                                    style={{ color: 'var(--cp-error)' }}
                                    onClick={() => setConfirmModal({ type: 'delete', target: a })}
                                    title="Delete"
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                </>
                              )}
                            </>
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
            Page {page} of {totalPages}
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

      {/* View Modal */}
      {viewAdmin && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1100, background: 'rgba(15,23,42,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
          <div className="cp-card" style={{ width: '100%', maxWidth: 420 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>Administrator Details</h3>
              <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => setViewAdmin(null)}><X size={16} /></button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13 }}>
              <div><strong>ID:</strong> {viewAdmin.id}</div>
              <div><strong>Full Name:</strong> {viewAdmin.fullName}</div>
              <div><strong>Email:</strong> {viewAdmin.email}</div>
              <div><strong>Role:</strong> {viewAdmin.role}</div>
              <div><strong>Status:</strong> {viewAdmin.status || 'Active'}</div>
              <div><strong>Created:</strong> {formatDate(viewAdmin.createdAt)}</div>
              <div><strong>Last Login:</strong> {formatDate(viewAdmin.lastLoginAt)}</div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {editAdmin && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1100, background: 'rgba(15,23,42,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
          <form className="cp-card" style={{ width: '100%', maxWidth: 420, display: 'flex', flexDirection: 'column', gap: 12 }} onSubmit={handleEditSubmit}>
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>Edit Administrator</h3>
            <input className="cp-input" value={editForm.fullName} onChange={(e) => setEditForm({ ...editForm, fullName: e.target.value })} required />
            <input type="email" className="cp-input" value={editForm.email} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} required />
            <select className="cp-select" value={editForm.role} onChange={(e) => setEditForm({ ...editForm, role: e.target.value })} disabled={editAdmin.id === 'sa-root-1'}>
              {roles.map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => setEditAdmin(null)}>Cancel</button>
              <button type="submit" className="cp-btn cp-btn-primary cp-btn-sm" disabled={modalLoading}>
                {modalLoading ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Confirm Modal */}
      {confirmModal && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1100, background: 'rgba(15,23,42,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
          <div className="cp-card" style={{ width: '100%', maxWidth: 400 }}>
            <h3 style={{ margin: '0 0 8px', fontSize: 16, fontWeight: 700 }}>
              {confirmModal.type === 'delete'
                ? 'Delete Administrator'
                : confirmModal.target.status === 'Active'
                ? 'Suspend Administrator'
                : 'Reactivate Administrator'}
            </h3>
            <p style={{ fontSize: 13, color: 'var(--cp-text-muted)', marginBottom: 16 }}>
              Are you sure you want to {confirmModal.type === 'delete' ? 'permanently delete' : confirmModal.target.status === 'Active' ? 'suspend' : 'reactivate'}{' '}
              <strong>{confirmModal.target.fullName}</strong> ({confirmModal.target.email})?
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => setConfirmModal(null)}>Cancel</button>
              <button type="button" className="cp-btn cp-btn-primary cp-btn-sm" onClick={handleConfirmAction} disabled={modalLoading}>
                {modalLoading ? 'Processing...' : 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
