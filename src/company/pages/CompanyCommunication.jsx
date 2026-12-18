import { useEffect, useState } from 'react';
import { useCompanyAuth } from '../context/CompanyAuthContext';

export default function CompanyCommunication() {
  const { apiFetch } = useCompanyAuth();
  const [data, setData] = useState({ messages: [], auditLogs: [] });

  useEffect(() => {
    apiFetch('/api/company/communication').then(setData);
  }, [apiFetch]);

  return (
    <div className="cp-grid-2">
      <div className="cp-card">
        <h1 style={{ fontSize: 18, fontWeight: 700, marginBottom: 12 }}>Candidate &amp; Team Messages</h1>
        {data.messages.length === 0 ? (
          <p style={{ fontSize: 14, color: 'var(--cp-text-muted)' }}>No messages yet.</p>
        ) : (
          data.messages.map((m) => (
            <div key={m.id} style={{ padding: 10, borderBottom: '1px solid var(--cp-border)' }}>{m.text}</div>
          ))
        )}
      </div>

      <div className="cp-card">
        <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 12 }}>Recruitment Audit Reports</h2>
        {data.auditLogs.length === 0 ? (
          <p style={{ fontSize: 14, color: 'var(--cp-text-muted)' }}>No audit logs recorded.</p>
        ) : (
          data.auditLogs.map((l) => (
            <div key={l.id} style={{ padding: 10, borderBottom: '1px solid var(--cp-border)', fontSize: 13 }}>
              <strong>{l.action}</strong> — {l.details}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
