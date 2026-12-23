import { useEffect, useState, useCallback } from 'react';
import {
  Settings,
  Palette,
  Globe,
  Bell,
  Mail,
  Shield,
  Database,
  Wrench,
  History,
  Save,
  Download,
  RefreshCw,
} from 'lucide-react';
import { useSuperAdminAuth } from '../context/SuperAdminAuthContext';

const TABS = [
  { id: 'general', label: 'General', icon: Settings },
  { id: 'branding', label: 'Branding', icon: Palette },
  { id: 'localization', label: 'Localization', icon: Globe },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'smtp', label: 'Email & SMTP', icon: Mail },
  { id: 'security', label: 'Security', icon: Shield },
  { id: 'backups', label: 'Backup & Recovery', icon: Database },
  { id: 'maintenance', label: 'Maintenance', icon: Wrench },
  { id: 'history', label: 'Audit History', icon: History },
];

export default function SuperAdminSettings() {
  const { apiFetch, token } = useSuperAdminAuth();
  const [tab, setTab] = useState('general');
  const [settings, setSettings] = useState({ platformName: 'JobNest', timezone: 'Asia/Kolkata', currency: 'INR' });
  const [backups, setBackups] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const loadSettings = useCallback(async () => {
    try {
      const d = await apiFetch('/api/super-admin/settings');
      setSettings(d.settings || {});
      setBackups(d.backups || []);
      setAuditLogs(d.auditLogs || []);
    } catch (err) {
      showToast(err.message || 'Failed to load settings.', 'error');
    }
  }, [apiFetch]);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await apiFetch('/api/super-admin/settings', { method: 'PUT', body: JSON.stringify(settings) });
      setSettings(res.settings);
      showToast('Platform settings saved.');
      loadSettings();
    } catch (err) {
      showToast(err.message || 'Failed to save settings.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const triggerBackup = async () => {
    try {
      const res = await apiFetch('/api/super-admin/backups', { method: 'POST' });
      setBackups([res.backup, ...backups]);
      showToast(`Backup ${res.backup.id} created.`);
      loadSettings();
    } catch (err) {
      showToast(err.message || 'Backup failed.', 'error');
    }
  };

  const downloadBackup = async (id) => {
    try {
      const res = await fetch(`/api/super-admin/backups/${id}/download`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Download failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `jobnest-${id}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast(`Backup ${id} downloaded.`);
    } catch (err) {
      showToast(err.message || 'Download failed.', 'error');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {toast && (
        <div style={{ position: 'fixed', bottom: 24, right: 24, zIndex: 1200, padding: '12px 18px', borderRadius: 10, background: toast.type === 'error' ? '#fef2f2' : '#f0fdf4', border: `1px solid ${toast.type === 'error' ? '#fecaca' : '#bbf7d0'}`, color: toast.type === 'error' ? '#991b1b' : '#166534', fontWeight: 600, fontSize: 13 }}>
          {toast.message}
        </div>
      )}

      <div className="cp-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 20, fontWeight: 700, margin: 0 }}>Platform Settings &amp; Administration</h1>
          <p style={{ fontSize: 13, color: 'var(--cp-text-muted)', margin: '4px 0 0' }}>Configure global branding, localization, SMTP, security, backups, and maintenance.</p>
        </div>
        <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={loadSettings}><RefreshCw size={14} /> Refresh</button>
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

      {['general', 'branding', 'localization', 'notifications', 'smtp', 'security', 'maintenance'].includes(tab) && (
        <form className="cp-card" style={{ maxWidth: 620, display: 'flex', flexDirection: 'column', gap: 12 }} onSubmit={handleSave}>
          {tab === 'general' && (
            <>
              <h2 style={{ fontSize: 16, fontWeight: 700, margin: 0 }}>General Settings</h2>
              <label className="cp-label">Platform Name</label>
              <input className="cp-input" value={settings.platformName || ''} onChange={(e) => setSettings({ ...settings, platformName: e.target.value })} />
              <label className="cp-label">Tagline</label>
              <input className="cp-input" value={settings.tagline || ''} onChange={(e) => setSettings({ ...settings, tagline: e.target.value })} />
              <label className="cp-label">Contact Email</label>
              <input type="email" className="cp-input" value={settings.contactEmail || ''} onChange={(e) => setSettings({ ...settings, contactEmail: e.target.value })} />
            </>
          )}

          {tab === 'branding' && (
            <>
              <h2 style={{ fontSize: 16, fontWeight: 700, margin: 0 }}>Branding &amp; Appearance</h2>
              <label className="cp-label">Primary Brand Color</label>
              <input type="color" value={settings.primaryColor || '#7c3aed'} onChange={(e) => setSettings({ ...settings, primaryColor: e.target.value })} />
              <label className="cp-label">Secondary Brand Color</label>
              <input type="color" value={settings.secondaryColor || '#4f46e5'} onChange={(e) => setSettings({ ...settings, secondaryColor: e.target.value })} />
            </>
          )}

          {tab === 'localization' && (
            <>
              <h2 style={{ fontSize: 16, fontWeight: 700, margin: 0 }}>Localization &amp; Regional</h2>
              <label className="cp-label">Default Language</label>
              <input className="cp-input" value={settings.defaultLanguage || 'English'} onChange={(e) => setSettings({ ...settings, defaultLanguage: e.target.value })} />
              <label className="cp-label">Time Zone</label>
              <input className="cp-input" value={settings.timezone || 'Asia/Kolkata'} onChange={(e) => setSettings({ ...settings, timezone: e.target.value })} />
              <label className="cp-label">Currency</label>
              <input className="cp-input" value={settings.currency || 'INR'} onChange={(e) => setSettings({ ...settings, currency: e.target.value })} />
            </>
          )}

          {tab === 'notifications' && (
            <>
              <h2 style={{ fontSize: 16, fontWeight: 700, margin: 0 }}>Notification Channels</h2>
              <label style={{ fontSize: 13, display: 'flex', gap: 8 }}><input type="checkbox" checked={settings.emailNotifications !== false} onChange={(e) => setSettings({ ...settings, emailNotifications: e.target.checked })} /> Enable Email Notifications</label>
              <label style={{ fontSize: 13, display: 'flex', gap: 8 }}><input type="checkbox" checked={Boolean(settings.smsNotifications)} onChange={(e) => setSettings({ ...settings, smsNotifications: e.target.checked })} /> Enable SMS Notifications</label>
              <label style={{ fontSize: 13, display: 'flex', gap: 8 }}><input type="checkbox" checked={settings.inAppNotifications !== false} onChange={(e) => setSettings({ ...settings, inAppNotifications: e.target.checked })} /> Enable In-App Notifications</label>
            </>
          )}

          {tab === 'smtp' && (
            <>
              <h2 style={{ fontSize: 16, fontWeight: 700, margin: 0 }}>Email &amp; SMTP Configuration</h2>
              <input className="cp-input" placeholder="SMTP Host" value={settings.smtpHost || ''} onChange={(e) => setSettings({ ...settings, smtpHost: e.target.value })} />
              <input type="number" className="cp-input" placeholder="SMTP Port" value={settings.smtpPort || 587} onChange={(e) => setSettings({ ...settings, smtpPort: Number(e.target.value) })} />
              <input className="cp-input" placeholder="SMTP Username" value={settings.smtpUser || ''} onChange={(e) => setSettings({ ...settings, smtpUser: e.target.value })} />
              <input type="password" className="cp-input" placeholder="SMTP Password (hashed at rest)" onChange={(e) => setSettings({ ...settings, smtpPass: e.target.value })} />
            </>
          )}

          {tab === 'security' && (
            <>
              <h2 style={{ fontSize: 16, fontWeight: 700, margin: 0 }}>Security Policies</h2>
              <label style={{ fontSize: 13, display: 'flex', gap: 8 }}><input type="checkbox" checked={Boolean(settings.mfaRequired)} onChange={(e) => setSettings({ ...settings, mfaRequired: e.target.checked })} /> Require MFA for Admins</label>
              <label className="cp-label">Session Timeout (Minutes)</label>
              <input type="number" className="cp-input" value={settings.sessionTimeoutMins || 60} onChange={(e) => setSettings({ ...settings, sessionTimeoutMins: Number(e.target.value) })} />
            </>
          )}

          {tab === 'maintenance' && (
            <>
              <h2 style={{ fontSize: 16, fontWeight: 700, margin: 0 }}>Maintenance &amp; Platform Control</h2>
              <label style={{ fontSize: 13, display: 'flex', gap: 8 }}><input type="checkbox" checked={Boolean(settings.maintenanceMode)} onChange={(e) => setSettings({ ...settings, maintenanceMode: e.target.checked })} /> Enable Maintenance Mode</label>
              <textarea className="cp-input" rows={3} placeholder="Maintenance announcement..." value={settings.maintenanceMessage || ''} onChange={(e) => setSettings({ ...settings, maintenanceMessage: e.target.value })} />
            </>
          )}

          <button type="submit" className="cp-btn cp-btn-primary" style={{ alignSelf: 'flex-start' }} disabled={saving}>
            <Save size={16} /> {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </form>
      )}

      {tab === 'backups' && (
        <div className="cp-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <h2 style={{ fontSize: 18, fontWeight: 700, margin: 0 }}>Backup &amp; Recovery</h2>
            <button type="button" className="cp-btn cp-btn-primary cp-btn-sm" onClick={triggerBackup}>Create Backup</button>
          </div>
          {backups.length === 0 ? (
            <div style={{ fontSize: 13, color: 'var(--cp-text-muted)' }}>No backups created yet.</div>
          ) : (
            backups.map((b) => (
              <div key={b.id} style={{ padding: 10, borderBottom: '1px solid var(--cp-border)', fontSize: 13, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <strong>{b.id}</strong> • {b.status} • {b.sizeBytes ? `${(b.sizeBytes / 1024).toFixed(1)} KB` : ''} ({new Date(b.createdAt).toLocaleString()})
                </div>
                <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => downloadBackup(b.id)}><Download size={13} /> Download</button>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'history' && (
        <div className="cp-card">
          <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 12 }}>Configuration Audit History</h2>
          {auditLogs.length === 0 ? (
            <div style={{ fontSize: 13, color: 'var(--cp-text-muted)' }}>No configuration changes recorded yet.</div>
          ) : (
            auditLogs.map((l) => (
              <div key={l.id} style={{ padding: 10, borderBottom: '1px solid var(--cp-border)', fontSize: 12 }}>
                <strong>{l.action}</strong> — {l.details} ({new Date(l.createdAt).toLocaleString()})
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
