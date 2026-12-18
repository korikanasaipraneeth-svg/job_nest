import { useEffect, useState } from 'react';
import { useSuperAdminAuth } from '../context/SuperAdminAuthContext';

export default function SuperAdminSystem() {
  const { apiFetch } = useSuperAdminAuth();
  const [sys, setSys] = useState({});

  useEffect(() => {
    apiFetch('/api/super-admin/system').then(setSys);
  }, [apiFetch]);

  return (
    <div className="cp-card">
      <h1 style={{ fontSize: 20, fontWeight: 700, marginBottom: 16 }}>System Monitoring</h1>
      <div className="cp-grid-4">
        <div className="cp-card"><strong>Status</strong><div style={{ fontSize: 20, fontWeight: 700, color: 'var(--cp-success)' }}>{sys.status || 'Healthy'}</div></div>
        <div className="cp-card"><strong>Uptime</strong><div style={{ fontSize: 20, fontWeight: 700 }}>{sys.uptimeSeconds ?? 0}s</div></div>
        <div className="cp-card"><strong>RSS Memory</strong><div style={{ fontSize: 20, fontWeight: 700 }}>{sys.memoryRssMb ?? 0} MB</div></div>
        <div className="cp-card"><strong>Node.js</strong><div style={{ fontSize: 20, fontWeight: 700 }}>{sys.nodeVersion || 'N/A'}</div></div>
      </div>
    </div>
  );
}
