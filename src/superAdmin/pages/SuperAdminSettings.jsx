import { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { useSuperAdminAuth } from '../context/SuperAdminAuthContext';

export default function SuperAdminSettings() {
  const { apiFetch } = useSuperAdminAuth();
  const [settings, setSettings] = useState({ platformName: 'JobNest', timezone: 'Asia/Kolkata', currency: 'INR' });
  const [backups, setBackups] = useState([]);

  useEffect(() => {
    apiFetch('/api/super-admin/settings').then((d) => {
      setSettings(d.settings || {});
      setBackups(d.backups || []);
    });
  }, [apiFetch]);

  const handleSave = async (e) => {
    e.preventDefault();
    const res = await apiFetch('/api/super-admin/settings', { method: 'PUT', body: JSON.stringify(settings) });
    setSettings(res.settings);
  };

  const triggerBackup = async () => {
    const res = await apiFetch('/api/super-admin/backups', { method: 'POST' });
    setBackups([res.backup, ...backups]);
  };

  return (
    <div className="cp-grid-2">
      <form className="cp-card" onSubmit={handleSave}>
        <h1 style={{ fontSize: 18, fontWeight: 700, marginBottom: 12 }}>Platform Settings</h1>
        <div className="cp-form-group"><label className="cp-label">Platform Name</label><input className="cp-input" value={settings.platformName || ''} onChange={(e) => setSettings({ ...settings, platformName: e.target.value })} /></div>
        <div className="cp-form-group"><label className="cp-label">Time Zone</label><input className="cp-input" value={settings.timezone || ''} onChange={(e) => setSettings({ ...settings, timezone: e.target.value })} /></div>
        <div className="cp-form-group"><label className="cp-label">Currency</label><input className="cp-input" value={settings.currency || ''} onChange={(e) => setSettings({ ...settings, currency: e.target.value })} /></div>
        <button type="submit" className="cp-btn cp-btn-primary"><Save size={16} /> Save Settings</button>
      </form>

      <div className="cp-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <h2 style={{ fontSize: 18, fontWeight: 700 }}>Backup &amp; Recovery</h2>
          <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={triggerBackup}>Create Backup</button>
        </div>
        {backups.map((b) => (
          <div key={b.id} style={{ padding: 10, borderBottom: '1px solid var(--cp-border)', fontSize: 13 }}>
            <strong>{b.id}</strong> • {b.status} ({new Date(b.createdAt).toLocaleString()})
          </div>
        ))}
      </div>
    </div>
  );
}
