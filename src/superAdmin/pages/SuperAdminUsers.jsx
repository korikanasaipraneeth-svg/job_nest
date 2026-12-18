import { useEffect, useState } from 'react';
import { useSuperAdminAuth } from '../context/SuperAdminAuthContext';

export default function SuperAdminUsers() {
  const { apiFetch } = useSuperAdminAuth();
  const [users, setUsers] = useState([]);

  const load = () => {
    apiFetch('/api/super-admin/users').then((d) => setUsers(d.users || []));
  };

  useEffect(() => {
    load();
  }, [apiFetch]);

  const toggleStatus = async (id, current) => {
    await apiFetch(`/api/super-admin/users/${id}/status`, {
      method: 'POST',
      body: JSON.stringify({ status: current === 'Active' ? 'Suspended' : 'Active' }),
    });
    load();
  };

  return (
    <div className="cp-card">
      <h1 style={{ fontSize: 20, fontWeight: 700, marginBottom: 16 }}>User Management</h1>
      {users.length === 0 ? (
        <p style={{ fontSize: 14, color: 'var(--cp-text-muted)' }}>No users registered yet.</p>
      ) : (
        users.map((u) => (
          <div key={u.id} style={{ padding: 12, border: '1px solid var(--cp-border)', borderRadius: 8, marginBottom: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <div>
              <div style={{ fontWeight: 600 }}>{u.name}</div>
              <div style={{ fontSize: 12, color: 'var(--cp-text-muted)' }}>{u.email} • {u.type}</div>
            </div>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <span className={`cp-badge ${u.status === 'Active' ? 'cp-badge-success' : 'cp-badge-error'}`}>{u.status}</span>
              <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => toggleStatus(u.id, u.status)}>
                {u.status === 'Active' ? 'Suspend' : 'Activate'}
              </button>
            </div>
          </div>
        ))
      )}
    </div>
  );
}
