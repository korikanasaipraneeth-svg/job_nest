import { useEffect, useState } from 'react';
import { useSuperAdminAuth } from '../context/SuperAdminAuthContext';

export default function SuperAdminFinance() {
  const { apiFetch } = useSuperAdminAuth();
  const [data, setData] = useState({ plans: [] });

  useEffect(() => {
    apiFetch('/api/super-admin/finance').then(setData);
  }, [apiFetch]);

  return (
    <div className="cp-card">
      <h1 style={{ fontSize: 20, fontWeight: 700, marginBottom: 16 }}>Subscription &amp; Finance</h1>
      <div className="cp-grid-3">
        {data.plans.map((p) => (
          <div key={p.name} className="cp-card">
            <h3 style={{ fontWeight: 700 }}>{p.name}</h3>
            <div style={{ fontSize: 22, fontWeight: 700, color: 'var(--cp-primary)', margin: '6px 0' }}>{p.price}</div>
            <div style={{ fontSize: 13, color: 'var(--cp-text-muted)' }}>Active Companies: {p.activeCompanies}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
