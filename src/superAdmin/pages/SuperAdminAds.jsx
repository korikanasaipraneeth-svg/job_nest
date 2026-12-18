import { useEffect, useState } from 'react';
import { useSuperAdminAuth } from '../context/SuperAdminAuthContext';

export default function SuperAdminAds() {
  const { apiFetch } = useSuperAdminAuth();
  const [ads, setAds] = useState([]);

  useEffect(() => {
    apiFetch('/api/super-admin/advertisements').then((d) => setAds(d.advertisements || []));
  }, [apiFetch]);

  return (
    <div className="cp-card">
      <h1 style={{ fontSize: 20, fontWeight: 700, marginBottom: 16 }}>Advertisement Management</h1>
      {ads.map((a) => (
        <div key={a.id} style={{ padding: 12, border: '1px solid var(--cp-border)', borderRadius: 8, marginBottom: 8, display: 'flex', justifyContent: 'space-between' }}>
          <div><strong>{a.title}</strong> ({a.advertiser}) • {a.placement}</div>
          <span className="cp-badge cp-badge-success">{a.status} ({a.impressions} views)</span>
        </div>
      ))}
    </div>
  );
}
