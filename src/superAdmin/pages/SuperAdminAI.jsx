import { useEffect, useState } from 'react';
import { useSuperAdminAuth } from '../context/SuperAdminAuthContext';

export default function SuperAdminAI() {
  const { apiFetch } = useSuperAdminAuth();
  const [config, setConfig] = useState({ atsKeywordMatching: true, humanReviewRequired: true, defaultModel: '' });

  useEffect(() => {
    apiFetch('/api/super-admin/ai').then((d) => setConfig(d.aiConfig || {}));
  }, [apiFetch]);

  const toggle = async (key) => {
    const res = await apiFetch('/api/super-admin/ai', {
      method: 'PUT',
      body: JSON.stringify({ [key]: !config[key] }),
    });
    setConfig(res.aiConfig);
  };

  return (
    <div className="cp-card">
      <h1 style={{ fontSize: 20, fontWeight: 700, marginBottom: 16 }}>AI Management</h1>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <input type="checkbox" checked={Boolean(config.atsKeywordMatching)} onChange={() => toggle('atsKeywordMatching')} />
          Enable ATS Keyword Matching Service
        </label>
        <label style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <input type="checkbox" checked={Boolean(config.humanReviewRequired)} onChange={() => toggle('humanReviewRequired')} />
          Require Human Review for Hiring Decisions
        </label>
      </div>
    </div>
  );
}
