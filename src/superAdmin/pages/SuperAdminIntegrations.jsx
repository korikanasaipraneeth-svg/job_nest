import { useEffect, useState } from 'react';
import { useSuperAdminAuth } from '../context/SuperAdminAuthContext';

export default function SuperAdminIntegrations() {
  const { apiFetch } = useSuperAdminAuth();
  const [config, setConfig] = useState({});

  useEffect(() => {
    apiFetch('/api/super-admin/integrations').then((d) => setConfig(d.integrationConfig || {}));
  }, [apiFetch]);

  return (
    <div className="cp-card">
      <h1 style={{ fontSize: 20, fontWeight: 700, marginBottom: 16 }}>Communication &amp; Integrations</h1>
      <p style={{ fontSize: 14, marginBottom: 8 }}><strong>Email Provider:</strong> {config.emailProvider || 'Configured SMTP'}</p>
      <p style={{ fontSize: 14, marginBottom: 8 }}><strong>Webhooks:</strong> {config.webhooksEnabled ? 'Enabled' : 'Disabled'}</p>
      <p style={{ fontSize: 14 }}><strong>Auth Rate Limiting:</strong> {config.rateLimitEnabled ? 'Active' : 'Inactive'}</p>
    </div>
  );
}
