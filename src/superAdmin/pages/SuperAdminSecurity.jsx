import { useEffect, useState } from 'react';
import { useSuperAdminAuth } from '../context/SuperAdminAuthContext';

export default function SuperAdminSecurity() {
  const { apiFetch } = useSuperAdminAuth();
  const [data, setData] = useState({ auditLogs: [], companyAuditLogs: [] });

  useEffect(() => {
    apiFetch('/api/super-admin/security').then(setData);
  }, [apiFetch]);

  return (
    <div className="cp-card">
      <h1 style={{ fontSize: 20, fontWeight: 700, marginBottom: 16 }}>Security &amp; Audit Logs</h1>
      {data.auditLogs.map((l) => (
        <div key={l.id} style={{ padding: 10, borderBottom: '1px solid var(--cp-border)', fontSize: 13 }}>
          <strong>{l.action}</strong> — {l.details} ({new Date(l.createdAt).toLocaleString()})
        </div>
      ))}
    </div>
  );
}
