import { useEffect, useState } from 'react';
import { Building2, MapPin, Users } from 'lucide-react';
import { useCandidateAuth } from '../context/CandidateAuthContext';

export default function CompaniesRecruiters() {
  const { apiFetch } = useCandidateAuth();
  const [companies, setCompanies] = useState([]);

  const load = () => {
    apiFetch('/api/candidate/companies').then((d) => setCompanies(d.companies || []));
  };

  useEffect(() => {
    load();
  }, [apiFetch]);

  const toggleFollow = async (id) => {
    await apiFetch(`/api/candidate/companies/${id}/toggle-follow`, { method: 'POST' });
    load();
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <h1 style={{ fontSize: 20, fontWeight: 700 }}>Companies &amp; Recruiters</h1>
      <div className="cp-grid-2">
        {companies.map((c) => (
          <div key={c.id} className="cp-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
              <div>
                <h2 style={{ fontSize: 17, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Building2 size={18} color="var(--cp-primary)" /> {c.name}
                </h2>
                <div style={{ fontSize: 13, color: 'var(--cp-text-muted)', marginTop: 4 }}>
                  {c.industry} • <MapPin size={12} style={{ display: 'inline' }} /> {c.location}
                </div>
              </div>
              <button type="button" className={`cp-btn cp-btn-sm ${c.isFollowed ? 'cp-btn-primary' : 'cp-btn-secondary'}`} onClick={() => toggleFollow(c.id)}>
                {c.isFollowed ? 'Following' : 'Follow'}
              </button>
            </div>
            <p style={{ fontSize: 13, color: 'var(--cp-text-muted)', margin: '12px 0' }}>{c.description}</p>
            <div style={{ fontSize: 12, color: 'var(--cp-text-muted)', display: 'flex', justifyContent: 'space-between', paddingTop: 10, borderTop: '1px solid var(--cp-border)' }}>
              <span><Users size={12} style={{ display: 'inline' }} /> {c.size}</span>
              <span><strong>{c.openJobsCount}</strong> Open Jobs</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
