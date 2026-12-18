import { useEffect, useState } from 'react';
import { useSuperAdminAuth } from '../context/SuperAdminAuthContext';

export default function SuperAdminSupport() {
  const { apiFetch } = useSuperAdminAuth();
  const [tickets, setTickets] = useState([]);

  useEffect(() => {
    apiFetch('/api/super-admin/support').then((d) => setTickets(d.tickets || []));
  }, [apiFetch]);

  return (
    <div className="cp-card">
      <h1 style={{ fontSize: 20, fontWeight: 700, marginBottom: 16 }}>Support Management</h1>
      {tickets.length === 0 ? (
        <p style={{ fontSize: 14, color: 'var(--cp-text-muted)' }}>No support tickets open.</p>
      ) : (
        tickets.map((t) => (
          <div key={t.id} style={{ padding: 12, border: '1px solid var(--cp-border)', borderRadius: 8, marginBottom: 8, display: 'flex', justifyContent: 'space-between' }}>
            <div><strong>{t.subject}</strong> • {t.source} ({t.id})</div>
            <span className="cp-badge cp-badge-warning">{t.status}</span>
          </div>
        ))
      )}
    </div>
  );
}
