import { useEffect, useState } from 'react';
import { UserPlus } from 'lucide-react';
import { useSuperAdminAuth } from '../context/SuperAdminAuthContext';

export default function SuperAdminAdmins() {
  const { apiFetch } = useSuperAdminAuth();
  const [admins, setAdmins] = useState([]);
  const [roles, setRoles] = useState([]);
  const [form, setForm] = useState({ fullName: '', email: '', role: 'Company Verification Admin', password: '' });

  const load = () => {
    apiFetch('/api/super-admin/admins').then((d) => {
      setAdmins(d.admins || []);
      setRoles(d.roles || []);
    });
  };

  useEffect(() => {
    load();
  }, [apiFetch]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.fullName || !form.email || !form.password) return;
    await apiFetch('/api/super-admin/admins', { method: 'POST', body: JSON.stringify(form) });
    setForm({ fullName: '', email: '', role: 'Company Verification Admin', password: '' });
    load();
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="cp-card">
        <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 12 }}>Create Administrator Account</h2>
        <form onSubmit={handleCreate} className="cp-grid-4" style={{ alignItems: 'end' }}>
          <div><label className="cp-label">Full Name</label><input className="cp-input" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} /></div>
          <div><label className="cp-label">Email</label><input type="email" className="cp-input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
          <div>
            <label className="cp-label">Role</label>
            <select className="cp-select" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
              {roles.map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
          </div>
          <div><label className="cp-label">Password</label><input type="password" className="cp-input" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></div>
          <button type="submit" className="cp-btn cp-btn-primary"><UserPlus size={16} /> Create Admin</button>
        </form>
      </div>

      <div className="cp-card">
        <h1 style={{ fontSize: 18, fontWeight: 700, marginBottom: 12 }}>Platform Administrators</h1>
        {admins.map((a) => (
          <div key={a.id} style={{ padding: 12, borderBottom: '1px solid var(--cp-border)', display: 'flex', justifyContent: 'space-between' }}>
            <div><strong>{a.fullName}</strong> ({a.email})</div>
            <span className="cp-badge cp-badge-primary">{a.role}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
