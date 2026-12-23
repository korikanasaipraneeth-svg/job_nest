import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Shield, Eye, ChevronLeft, ChevronRight, ArrowUpRight } from 'lucide-react';
import { useSuperAdminAuth } from '../../context/SuperAdminAuthContext';

const CATEGORIES = [
  { value: 'all', label: 'All Categories' },
  { value: 'auth', label: 'Admin Login / Auth' },
  { value: 'user', label: 'Candidate & User' },
  { value: 'company', label: 'Company & Verification' },
  { value: 'job', label: 'Job Moderation' },
  { value: 'security', label: 'Security & Permissions' },
  { value: 'exam', label: 'Examinations' },
];

export default function DashboardAuditSection({ dateRange, customStart, customEnd }) {
  const { apiFetch } = useSuperAdminAuth();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ items: [], total: 0, page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(false);
  const [selectedLog, setSelectedLog] = useState(null);

  const loadLogs = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        search,
        category,
        range: dateRange || 'all',
        page: String(page),
        limit: '8',
      });
      if (dateRange === 'custom' && customStart) params.set('startDate', customStart);
      if (dateRange === 'custom' && customEnd) params.set('endDate', customEnd);
      const res = await apiFetch(`/api/super-admin/dashboard/audit-logs?${params.toString()}`);
      setData(res);
    } catch {
      setData({ items: [], total: 0, page: 1, totalPages: 1 });
    } finally {
      setLoading(false);
    }
  }, [apiFetch, search, category, dateRange, customStart, customEnd, page]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  return (
    <div className="cp-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Shield size={18} color="var(--cp-primary)" />
          <h2 style={{ fontSize: 17, fontWeight: 700, margin: 0 }}>Recent Platform Audit Activity</h2>
          <span className="cp-badge cp-badge-primary">{data.total} events</span>
        </div>
        <Link to="/super-admin/security" className="cp-btn cp-btn-secondary cp-btn-sm" style={{ display: 'inline-flex', alignItems: 'center', gap: 5, textDecoration: 'none' }}>
          <span>Full Security & Audit</span>
          <ArrowUpRight size={14} />
        </Link>
      </div>

      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <div style={{ position: 'relative', flex: '1 1 220px' }}>
          <Search size={15} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--cp-text-muted)' }} />
          <input
            type="text"
            className="cp-input"
            placeholder="Search action, details, or actor..."
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            style={{ paddingLeft: 32, width: '100%' }}
          />
        </div>
        <select
          className="cp-input"
          value={category}
          onChange={(e) => {
            setPage(1);
            setCategory(e.target.value);
          }}
          style={{ minWidth: 180 }}
        >
          {CATEGORIES.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div style={{ padding: 20, textAlign: 'center', fontSize: 13, color: 'var(--cp-text-muted)' }}>Loading audit logs...</div>
      ) : data.items.length === 0 ? (
        <div style={{ padding: 20, textAlign: 'center', fontSize: 13, color: 'var(--cp-text-muted)' }}>No matching audit events found.</div>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--cp-border)', textAlign: 'left', color: 'var(--cp-text-muted)' }}>
                <th style={{ padding: '8px 10px' }}>Action</th>
                <th style={{ padding: '8px 10px' }}>Details</th>
                <th style={{ padding: '8px 10px' }}>Timestamp</th>
                <th style={{ padding: '8px 10px', textAlign: 'right' }}>Inspect</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((l) => (
                <tr key={l.id} style={{ borderBottom: '1px solid var(--cp-border)' }}>
                  <td style={{ padding: '10px', fontWeight: 600, color: 'var(--cp-primary)' }}>{l.action}</td>
                  <td style={{ padding: '10px' }}>{l.details || '—'}</td>
                  <td style={{ padding: '10px', color: 'var(--cp-text-muted)', whiteSpace: 'nowrap' }}>
                    {l.createdAt ? new Date(l.createdAt).toLocaleString() : '—'}
                  </td>
                  <td style={{ padding: '10px', textAlign: 'right' }}>
                    <button
                      type="button"
                      className="cp-btn cp-btn-secondary cp-btn-sm"
                      onClick={() => setSelectedLog(l)}
                      aria-label="View audit details"
                    >
                      <Eye size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {data.totalPages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12, color: 'var(--cp-text-muted)' }}>
          <span>
            Page {data.page} of {data.totalPages}
          </span>
          <div style={{ display: 'flex', gap: 6 }}>
            <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" disabled={data.page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
              <ChevronLeft size={14} />
            </button>
            <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" disabled={data.page >= data.totalPages} onClick={() => setPage((p) => Math.min(data.totalPages, p + 1))}>
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      )}

      {selectedLog && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.45)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 100,
            padding: 16,
          }}
          onClick={() => setSelectedLog(null)}
        >
          <div className="cp-card" style={{ maxWidth: 480, width: '100%' }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 10 }}>Audit Event Details</h3>
            <div style={{ fontSize: 13, display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div><strong>Action:</strong> {selectedLog.action}</div>
              <div><strong>Details:</strong> {selectedLog.details || '—'}</div>
              <div><strong>Actor:</strong> {selectedLog.actorName || selectedLog.actorEmail || selectedLog.adminId || 'System'}</div>
              <div><strong>Timestamp:</strong> {selectedLog.createdAt ? new Date(selectedLog.createdAt).toLocaleString() : '—'}</div>
            </div>
            <div style={{ marginTop: 14, display: 'flex', justifyContent: 'flex-end' }}>
              <button type="button" className="cp-btn cp-btn-primary cp-btn-sm" onClick={() => setSelectedLog(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
