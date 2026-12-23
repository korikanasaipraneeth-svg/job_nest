import { useEffect, useState, useCallback } from 'react';
import {
  Shield,
  LogIn,
  Monitor,
  FileText,
  AlertTriangle,
  Settings,
  RefreshCw,
  Search,
  LogOut,
  CheckCircle2,
} from 'lucide-react';
import { useSuperAdminAuth } from '../context/SuperAdminAuthContext';

const TABS = [
  { id: 'overview', label: 'Security Overview', icon: Shield },
  { id: 'audit', label: 'Audit Logs', icon: FileText },
  { id: 'logins', label: 'Login Activity', icon: LogIn },
  { id: 'sessions', label: 'Active Sessions', icon: Monitor },
  { id: 'alerts', label: 'Security Alerts', icon: AlertTriangle },
  { id: 'settings', label: 'Security Settings', icon: Settings },
];

export default function SuperAdminSecurity() {
  const { apiFetch } = useSuperAdminAuth();
  const [tab, setTab] = useState('overview');
  const [data, setData] = useState({
    auditLogs: [],
    companyAuditLogs: [],
    loginHistory: [],
    activeSessions: [],
    securityAlerts: [],
    securitySettings: {},
    kpis: {},
  });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [settingsForm, setSettingsForm] = useState({});
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const loadSecurity = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch('/api/super-admin/security');
      setData(res);
      setSettingsForm(res.securitySettings || {});
    } catch (err) {
      showToast(err.message || 'Failed to load security data.', 'error');
    } finally {
      setLoading(false);
    }
  }, [apiFetch]);

  useEffect(() => {
    loadSecurity();
  }, [loadSecurity]);

  const handleRevokeSession = async (id) => {
    try {
      await apiFetch(`/api/super-admin/security/sessions/${id}/revoke`, { method: 'POST' });
      showToast('Session revoked.');
      loadSecurity();
    } catch (err) {
      showToast(err.message || 'Failed to revoke session.', 'error');
    }
  };

  const handleResolveAlert = async (id) => {
    try {
      await apiFetch(`/api/super-admin/security/alerts/${id}/resolve`, { method: 'POST', body: JSON.stringify({ status: 'Resolved' }) });
      showToast('Alert marked as resolved.');
      loadSecurity();
    } catch (err) {
      showToast(err.message || 'Failed to resolve alert.', 'error');
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/api/super-admin/security/settings', { method: 'PUT', body: JSON.stringify(settingsForm) });
      showToast('Security settings updated.');
      loadSecurity();
    } catch (err) {
      showToast(err.message || 'Failed to update settings.', 'error');
    }
  };

  const kpis = data.kpis || {};
  const kpiCards = [
    { label: 'Login Attempts', value: kpis.totalLoginAttempts ?? 0 },
    { label: 'Successful Logins', value: kpis.successfulLogins ?? 0 },
    { label: 'Failed Logins', value: kpis.failedLogins ?? 0 },
    { label: 'Active Sessions', value: kpis.activeSessions ?? 0 },
    { label: 'Admin Accounts', value: kpis.adminAccounts ?? 0 },
    { label: 'Unresolved Alerts', value: kpis.unresolvedAlerts ?? 0 },
  ];

  const filteredLogs = (data.auditLogs || []).filter((l) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (l.action || '').toLowerCase().includes(q) || (l.details || '').toLowerCase().includes(q);
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {toast && (
        <div style={{ position: 'fixed', bottom: 24, right: 24, zIndex: 1200, padding: '12px 18px', borderRadius: 10, background: toast.type === 'error' ? '#fef2f2' : '#f0fdf4', border: `1px solid ${toast.type === 'error' ? '#fecaca' : '#bbf7d0'}`, color: toast.type === 'error' ? '#991b1b' : '#166534', fontWeight: 600, fontSize: 13 }}>
          {toast.message}
        </div>
      )}

      <div className="cp-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 20, fontWeight: 700, margin: 0 }}>Security & Audit Center</h1>
          <p style={{ fontSize: 13, color: 'var(--cp-text-muted)', margin: '4px 0 0' }}>Monitor authentication, active sessions, security alerts, and immutable audit logs.</p>
        </div>
        <button type="button" className="cp-btn cp-btn-primary cp-btn-sm" onClick={loadSecurity} disabled={loading}>
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      <div className="cp-card" style={{ padding: 10, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        {TABS.map((t) => {
          const Icon = t.icon;
          return (
            <button key={t.id} type="button" className={`cp-btn cp-btn-sm ${tab === t.id ? 'cp-btn-primary' : 'cp-btn-secondary'}`} onClick={() => setTab(t.id)}>
              <Icon size={14} /> {t.label}
            </button>
          );
        })}
      </div>

      {tab === 'overview' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 12 }}>
          {kpiCards.map((k) => (
            <div key={k.label} className="cp-card" style={{ padding: 14 }}>
              <div style={{ fontSize: 12, color: 'var(--cp-text-muted)' }}>{k.label}</div>
              <div style={{ fontSize: 22, fontWeight: 700, color: 'var(--cp-primary)' }}>{k.value}</div>
            </div>
          ))}
        </div>
      )}

      {(tab === 'overview' || tab === 'audit') && (
        <div className="cp-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 10 }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, margin: 0 }}>Administrative Audit Logs</h2>
            <div style={{ position: 'relative' }}>
              <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--cp-text-muted)' }} />
              <input className="cp-input" style={{ paddingLeft: 30, width: 240 }} placeholder="Search action or details..." value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
          </div>
          {filteredLogs.map((l) => (
            <div key={l.id} style={{ padding: 10, borderBottom: '1px solid var(--cp-border)', fontSize: 13 }}>
              <strong>{l.action}</strong> — {l.details} <span style={{ color: 'var(--cp-text-muted)' }}>({new Date(l.createdAt).toLocaleString()})</span>
            </div>
          ))}
        </div>
      )}

      {tab === 'logins' && (
        <div className="cp-card">
          <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 12 }}>Login Activity</h2>
          {data.loginHistory.length === 0 ? (
            <div style={{ fontSize: 13, color: 'var(--cp-text-muted)' }}>No login events recorded yet.</div>
          ) : (
            data.loginHistory.map((l, i) => (
              <div key={l.id || i} style={{ padding: 10, borderBottom: '1px solid var(--cp-border)', fontSize: 13 }}>
                <strong>{l.email || l.userId}</strong> • {l.status} • {new Date(l.createdAt).toLocaleString()}
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'sessions' && (
        <div className="cp-card">
          <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 12 }}>Active Sessions</h2>
          {data.activeSessions.length === 0 ? (
            <div style={{ fontSize: 13, color: 'var(--cp-text-muted)' }}>No active sessions tracked.</div>
          ) : (
            data.activeSessions.map((s) => (
              <div key={s.id} style={{ padding: 10, borderBottom: '1px solid var(--cp-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13 }}>
                <div><strong>{s.userId}</strong> • {s.ipAddress || 'Unknown IP'}</div>
                <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => handleRevokeSession(s.id)}><LogOut size={13} /> Revoke</button>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'alerts' && (
        <div className="cp-card">
          <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 12 }}>Security Alerts</h2>
          {data.securityAlerts.length === 0 ? (
            <div style={{ fontSize: 13, color: 'var(--cp-text-muted)' }}>No security alerts flagged.</div>
          ) : (
            data.securityAlerts.map((a) => (
              <div key={a.id} style={{ padding: 10, borderBottom: '1px solid var(--cp-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13 }}>
                <div><strong>{a.severity || 'Medium'}:</strong> {a.description}</div>
                {a.status !== 'Resolved' && (
                  <button type="button" className="cp-btn cp-btn-primary cp-btn-sm" onClick={() => handleResolveAlert(a.id)}><CheckCircle2 size={13} /> Resolve</button>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'settings' && (
        <form className="cp-card" style={{ display: 'flex', flexDirection: 'column', gap: 12, maxWidth: 460 }} onSubmit={handleSaveSettings}>
          <h2 style={{ fontSize: 16, fontWeight: 700, margin: 0 }}>Authentication & Security Policies</h2>
          <label style={{ fontSize: 13, display: 'flex', alignItems: 'center', gap: 8 }}>
            <input type="checkbox" checked={Boolean(settingsForm.mfaRequiredForAdmins)} onChange={(e) => setSettingsForm({ ...settingsForm, mfaRequiredForAdmins: e.target.checked })} />
            Require MFA for Admin Accounts
          </label>
          <label className="cp-label">Max Failed Login Attempts</label>
          <input type="number" className="cp-input" value={settingsForm.maxFailedLogins ?? 5} onChange={(e) => setSettingsForm({ ...settingsForm, maxFailedLogins: Number(e.target.value) })} />
          <label className="cp-label">Session Timeout (Minutes)</label>
          <input type="number" className="cp-input" value={settingsForm.sessionTimeoutMinutes ?? 60} onChange={(e) => setSettingsForm({ ...settingsForm, sessionTimeoutMinutes: Number(e.target.value) })} />
          <button type="submit" className="cp-btn cp-btn-primary cp-btn-sm">Save Security Settings</button>
        </form>
      )}
    </div>
  );
}
