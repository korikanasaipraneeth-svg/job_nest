import { useEffect, useState } from 'react';
import { useSuperAdminAuth } from '../context/SuperAdminAuthContext';

export default function SuperAdminCompanies() {
  const { apiFetch } = useSuperAdminAuth();
  const [companies, setCompanies] = useState([]);

  const load = () => {
    apiFetch('/api/super-admin/companies').then((d) => setCompanies(d.companies || []));
  };

  useEffect(() => {
    load();
  }, [apiFetch]);

  const updateVerification = async (id, status) => {
    await apiFetch(`/api/super-admin/companies/${id}/verify`, {
      method: 'POST',
      body: JSON.stringify({ status }),
    });
    load();
  };

  return (
    <div className="cp-card">
      <h1 style={{ fontSize: 20, fontWeight: 700, marginBottom: 16 }}>Company Management &amp; Verification</h1>
      {companies.map((c) => (
        <div key={c.id} style={{ padding: 14, border: '1px solid var(--cp-border)', borderRadius: 8, marginBottom: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <div>
            <div style={{ fontWeight: 700 }}>{c.name}</div>
            <div style={{ fontSize: 12, color: 'var(--cp-text-muted)' }}>{c.industry} • {c.location}</div>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <span className="cp-badge cp-badge-primary">{c.verificationStatus || 'Approved'}</span>
            <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => updateVerification(c.id, 'Approved')}>Approve</button>
            <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => updateVerification(c.id, 'Suspended')}>Suspend</button>
          </div>
        </div>
      ))}
    </div>
  );
}
