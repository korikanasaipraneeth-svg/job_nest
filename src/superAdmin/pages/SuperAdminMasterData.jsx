import { useEffect, useState, useCallback, useRef } from 'react';
import {
  Database,
  Layers,
  CheckCircle2,
  XCircle,
  Plus,
  Search,
  Filter,
  Download,
  Upload,
  History,
  Edit3,
  Trash2,
  Power,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  X,
} from 'lucide-react';
import { useSuperAdminAuth } from '../context/SuperAdminAuthContext';

function formatDate(val) {
  if (!val) return '—';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export default function SuperAdminMasterData() {
  const { apiFetch, token } = useSuperAdminAuth();

  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [distribution, setDistribution] = useState([]);
  const [kpis, setKpis] = useState(null);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState(null);

  // Add form
  const [form, setForm] = useState({ category: 'Skill', name: '' });
  const [adding, setAdding] = useState(false);

  // Filters & Pagination
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [sortBy, setSortBy] = useState('name');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);

  // Modals
  const [editItem, setEditItem] = useState(null);
  const [editForm, setEditForm] = useState({ category: '', name: '' });
  const [deleteItem, setDeleteItem] = useState(null);
  const [importModal, setImportModal] = useState(false);
  const [importSummary, setImportSummary] = useState(null);
  const [auditModal, setAuditModal] = useState(false);
  const [auditLogs, setAuditLogs] = useState([]);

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

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(limit),
        sortBy,
        ...(search ? { search } : {}),
        ...(categoryFilter !== 'All' ? { category: categoryFilter } : {}),
        ...(statusFilter !== 'All' ? { status: statusFilter } : {}),
      });
      const d = await apiFetch(`/api/super-admin/master-data?${params.toString()}`);
      setItems(d.items || []);
      setCategories(d.categories || []);
      setDistribution(d.categoryDistribution || []);
      setKpis(d.kpis || null);
      setTotal(d.total || 0);
      setTotalPages(d.totalPages || 1);
    } catch (err) {
      setError(err.message || 'Failed to load master data.');
    } finally {
      setLoading(false);
    }
  }, [apiFetch, page, limit, sortBy, search, categoryFilter, statusFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    setAdding(true);
    try {
      await apiFetch('/api/super-admin/master-data', { method: 'POST', body: JSON.stringify(form) });
      setForm({ ...form, name: '' });
      showToast('Master data value added.');
      loadData();
    } catch (err) {
      showToast(err.message || 'Failed to add value.', 'error');
    } finally {
      setAdding(false);
    }
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editItem) return;
    try {
      await apiFetch(`/api/super-admin/master-data/${editItem.id}`, {
        method: 'PATCH',
        body: JSON.stringify(editForm),
      });
      showToast('Master data updated.');
      setEditItem(null);
      loadData();
    } catch (err) {
      showToast(err.message || 'Failed to update.', 'error');
    }
  };

  const handleToggleStatus = async (item) => {
    try {
      await apiFetch(`/api/super-admin/master-data/${item.id}/status`, {
        method: 'POST',
        body: JSON.stringify({ active: item.active === false }),
      });
      showToast(`${item.name} ${item.active === false ? 'activated' : 'deactivated'}.`);
      loadData();
    } catch (err) {
      showToast(err.message || 'Status update failed.', 'error');
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteItem) return;
    try {
      await apiFetch(`/api/super-admin/master-data/${deleteItem.id}`, { method: 'DELETE' });
      showToast(`${deleteItem.name} deleted.`);
      setDeleteItem(null);
      loadData();
    } catch (err) {
      showToast(err.message || 'Cannot delete referenced record.', 'error');
      setDeleteItem(null);
    }
  };

  const handleExportCsv = async () => {
    try {
      const res = await fetch('/api/super-admin/master-data/export', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Export failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `jobnest-master-data-${Date.now()}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('Master data CSV exported.');
    } catch (err) {
      showToast(err.message || 'Export failed.', 'error');
    }
  };

  const handleDownloadTemplate = () => {
    const csv = 'category,name,active\nSkill,GraphQL,true\nIndustry,CleanTech,true\n';
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'master-data-template.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFileImport = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const lines = text.split(/\r?\n/).filter((l) => l.trim());
    if (lines.length < 2) {
      showToast('CSV file must include a header and at least one row.', 'error');
      return;
    }
    const rows = lines.slice(1).map((line) => {
      const [category = '', name = '', active = 'true'] = line.split(',').map((s) => s.replace(/^"|"$/g, '').trim());
      return { category, name, active: active.toLowerCase() !== 'false' };
    });
    try {
      const summary = await apiFetch('/api/super-admin/master-data/import', {
        method: 'POST',
        body: JSON.stringify({ rows }),
      });
      setImportSummary(summary);
      loadData();
    } catch (err) {
      showToast(err.message || 'Import failed.', 'error');
    }
  };

  const openAuditModal = async () => {
    setAuditModal(true);
    try {
      const d = await apiFetch('/api/super-admin/master-data/audit-logs');
      setAuditLogs(d.logs || []);
    } catch (err) {
      showToast(err.message || 'Failed to load audit logs.', 'error');
    }
  };

  const kpiCards = [
    { label: 'Total Records', value: kpis?.totalRecords ?? '—', icon: Database, color: '#6d28d9' },
    { label: 'Total Categories', value: kpis?.totalCategories ?? '—', icon: Layers, color: '#2563eb' },
    { label: 'Active Values', value: kpis?.activeValues ?? '—', icon: CheckCircle2, color: '#16a34a' },
    { label: 'Inactive Values', value: kpis?.inactiveValues ?? '—', icon: XCircle, color: '#dc2626' },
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
          <h1 style={{ fontSize: 20, fontWeight: 700, margin: 0 }}>Master Data Management</h1>
          <p style={{ fontSize: 13, color: 'var(--cp-text-muted)', margin: '4px 0 0' }}>
            Centralized taxonomy for skills, industries, roles, locations, and recruitment attributes.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={openAuditModal}>
            <History size={14} /> Audit History
          </button>
          <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => { setImportSummary(null); setImportModal(true); }}>
            <Upload size={14} /> Bulk Import
          </button>
          <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={handleExportCsv}>
            <Download size={14} /> Export CSV
          </button>
          <button type="button" className="cp-btn cp-btn-primary cp-btn-sm" onClick={loadData} disabled={loading}>
            <RefreshCw size={14} /> Refresh
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 12 }}>
        {kpiCards.map((k) => {
          const Icon = k.icon;
          return (
            <div key={k.label} className="cp-card" style={{ padding: 14, display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ width: 38, height: 38, borderRadius: 10, background: `${k.color}15`, color: k.color, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <Icon size={18} />
              </div>
              <div>
                <div style={{ fontSize: 12, color: 'var(--cp-text-muted)', fontWeight: 500 }}>{k.label}</div>
                <div style={{ fontSize: 20, fontWeight: 700 }}>{k.value}</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Category Distribution */}
      <div className="cp-card" style={{ padding: 14 }}>
        <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 10 }}>Category Distribution</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <button
            type="button"
            className={`cp-btn cp-btn-sm ${categoryFilter === 'All' ? 'cp-btn-primary' : 'cp-btn-secondary'}`}
            onClick={() => { setCategoryFilter('All'); setPage(1); }}
          >
            All ({kpis?.totalRecords ?? 0})
          </button>
          {distribution.map((d) => (
            <button
              key={d.category}
              type="button"
              className={`cp-btn cp-btn-sm ${categoryFilter === d.category ? 'cp-btn-primary' : 'cp-btn-secondary'}`}
              onClick={() => { setCategoryFilter(d.category); setPage(1); }}
            >
              {d.category} ({d.count})
            </button>
          ))}
        </div>
      </div>

      {/* Add New Value + Filters */}
      <div className="cp-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <form onSubmit={handleAdd} style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <select className="cp-select" style={{ width: 210 }} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
            {categories.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <input
            className="cp-input"
            style={{ flex: '1 1 220px' }}
            placeholder="Enter new value name..."
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            required
          />
          <button type="submit" className="cp-btn cp-btn-primary" disabled={adding}>
            <Plus size={16} /> {adding ? 'Adding...' : 'Add Value'}
          </button>
        </form>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', borderTop: '1px solid var(--cp-border)', paddingTop: 12 }}>
          <div style={{ position: 'relative', flex: '1 1 220px' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--cp-text-muted)' }} />
            <input
              className="cp-input"
              style={{ paddingLeft: 30, width: '100%' }}
              placeholder="Search master data..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
          </div>
          <select className="cp-input" style={{ width: 'auto' }} value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
            <option value="All">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>
          <select className="cp-input" style={{ width: 'auto' }} value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
            <option value="name">Alphabetical (A-Z)</option>
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
          </select>
          <button
            type="button"
            className="cp-btn cp-btn-secondary cp-btn-sm"
            onClick={() => {
              setSearchInput('');
              setSearch('');
              setCategoryFilter('All');
              setStatusFilter('All');
              setSortBy('name');
              setPage(1);
            }}
          >
            <Filter size={14} /> Clear
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="cp-card" style={{ padding: 0, overflow: 'hidden' }}>
        {error ? (
          <div style={{ padding: 32, textAlign: 'center', color: 'var(--cp-error)' }}>{error}</div>
        ) : loading ? (
          <div style={{ padding: 36, textAlign: 'center', color: 'var(--cp-text-muted)' }}>Loading master data...</div>
        ) : items.length === 0 ? (
          <div style={{ padding: 36, textAlign: 'center', color: 'var(--cp-text-muted)' }}>No master data records found.</div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: '1px solid var(--cp-border)', textAlign: 'left' }}>
                  <th style={{ padding: '12px 14px' }}>Category</th>
                  <th style={{ padding: '12px 14px' }}>Value</th>
                  <th style={{ padding: '12px 14px' }}>Status</th>
                  <th style={{ padding: '12px 14px' }}>Updated</th>
                  <th style={{ padding: '12px 14px', textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => {
                  const isActive = item.active !== false;
                  return (
                    <tr key={item.id} style={{ borderBottom: '1px solid var(--cp-border)' }}>
                      <td style={{ padding: '12px 14px' }}><span className="cp-badge cp-badge-primary">{item.category}</span></td>
                      <td style={{ padding: '12px 14px', fontWeight: 600 }}>{item.name}</td>
                      <td style={{ padding: '12px 14px' }}>
                        <span className={`cp-badge ${isActive ? 'cp-badge-success' : 'cp-badge-error'}`}>
                          {isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td style={{ padding: '12px 14px', color: 'var(--cp-text-muted)' }}>{formatDate(item.updatedAt || item.createdAt)}</td>
                      <td style={{ padding: '12px 14px', textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: 6 }}>
                          <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => { setEditItem(item); setEditForm({ category: item.category, name: item.name }); }} title="Edit">
                            <Edit3 size={14} />
                          </button>
                          <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => handleToggleStatus(item)} title={isActive ? 'Deactivate' : 'Activate'}>
                            <Power size={14} />
                          </button>
                          <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" style={{ color: 'var(--cp-error)' }} onClick={() => setDeleteItem(item)} title="Delete">
                            <Trash2 size={14} />
                          </button>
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
            Showing {items.length} of {total} records • Page {page} of {totalPages}
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <select className="cp-input" style={{ width: 'auto', padding: '4px 8px' }} value={limit} onChange={(e) => { setLimit(Number(e.target.value)); setPage(1); }}>
              <option value={10}>10 / page</option>
              <option value={20}>20 / page</option>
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

      {/* Edit Modal */}
      {editItem && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1100, background: 'rgba(15,23,42,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
          <form className="cp-card" style={{ width: '100%', maxWidth: 400, display: 'flex', flexDirection: 'column', gap: 12 }} onSubmit={handleEditSubmit}>
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>Edit Master Data</h3>
            <select className="cp-select" value={editForm.category} onChange={(e) => setEditForm({ ...editForm, category: e.target.value })}>
              {categories.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <input className="cp-input" value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} required />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => setEditItem(null)}>Cancel</button>
              <button type="submit" className="cp-btn cp-btn-primary cp-btn-sm">Save</button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Confirm Modal */}
      {deleteItem && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1100, background: 'rgba(15,23,42,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
          <div className="cp-card" style={{ width: '100%', maxWidth: 400 }}>
            <h3 style={{ margin: '0 0 8px', fontSize: 16, fontWeight: 700 }}>Delete Master Data Value</h3>
            <p style={{ fontSize: 13, color: 'var(--cp-text-muted)', marginBottom: 16 }}>
              Are you sure you want to delete <strong>{deleteItem.name}</strong> ({deleteItem.category})? Referenced values will be protected.
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => setDeleteItem(null)}>Cancel</button>
              <button type="button" className="cp-btn cp-btn-primary cp-btn-sm" onClick={handleDeleteConfirm}>Delete</button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Import Modal */}
      {importModal && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1100, background: 'rgba(15,23,42,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
          <div className="cp-card" style={{ width: '100%', maxWidth: 460, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>Bulk Import Master Data (CSV)</h3>
              <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => setImportModal(false)}><X size={16} /></button>
            </div>
            <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={handleDownloadTemplate}>
              <Download size={14} /> Download CSV Template
            </button>
            <input type="file" accept=".csv" onChange={handleFileImport} />
            {importSummary && (
              <div style={{ padding: 12, borderRadius: 8, background: '#f8fafc', fontSize: 13 }}>
                <div><strong>Imported:</strong> {importSummary.importedCount}</div>
                <div><strong>Skipped (Duplicates):</strong> {importSummary.skippedCount}</div>
                <div><strong>Failed:</strong> {importSummary.failedCount}</div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Audit Modal */}
      {auditModal && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1100, background: 'rgba(15,23,42,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
          <div className="cp-card" style={{ width: '100%', maxWidth: 620, maxHeight: '80vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>Master Data Audit History</h3>
              <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => setAuditModal(false)}><X size={16} /></button>
            </div>
            {auditLogs.length === 0 ? (
              <p style={{ fontSize: 13, color: 'var(--cp-text-muted)' }}>No master data audit logs recorded yet.</p>
            ) : (
              auditLogs.map((l) => (
                <div key={l.id} style={{ padding: 10, borderBottom: '1px solid var(--cp-border)', fontSize: 12 }}>
                  <div style={{ fontWeight: 600 }}>{l.action}</div>
                  <div style={{ color: 'var(--cp-text-muted)' }}>{l.details}</div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
