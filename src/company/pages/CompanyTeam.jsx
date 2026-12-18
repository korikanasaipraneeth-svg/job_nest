import { useEffect, useState } from 'react';
import { UserPlus } from 'lucide-react';
import { useCompanyAuth } from '../context/CompanyAuthContext';

export default function CompanyTeam() {
  const { apiFetch } = useCompanyAuth();
  const [team, setTeam] = useState([]);
  const [roles, setRoles] = useState([]);
  const [invite, setInvite] = useState({ fullName: '', email: '', role: 'Recruiter', department: 'Talent Acquisition' });

  const load = () => {
    apiFetch('/api/company/team').then((d) => {
      setTeam(d.team || []);
      setRoles(d.roles || []);
    });
  };

  useEffect(() => {
    load();
  }, [apiFetch]);

  const handleInvite = async (e) => {
    e.preventDefault();
    if (!invite.fullName || !invite.email) return;
    await apiFetch('/api/company/team/invite', { method: 'POST', body: JSON.stringify(invite) });
    setInvite({ fullName: '', email: '', role: 'Recruiter', department: 'Talent Acquisition' });
    load();
  };

  const toggleStatus = async (id) => {
    await apiFetch(`/api/company/team/${id}/toggle-status`, { method: 'POST' });
    load();
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="cp-card">
        <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 12 }}>Invite Team Member</h2>
        <form onSubmit={handleInvite} className="cp-grid-4" style={{ alignItems: 'end' }}>
          <div>
            <label className="cp-label">Full Name</label>
            <input className="cp-input" value={invite.fullName} onChange={(e) => setInvite({ ...invite, fullName: e.target.value })} />
          </div>
          <div>
            <label className="cp-label">Work Email</label>
            <input type="email" className="cp-input" value={invite.email} onChange={(e) => setInvite({ ...invite, email: e.target.value })} />
          </div>
          <div>
            <label className="cp-label">Role</label>
            <select className="cp-select" value={invite.role} onChange={(e) => setInvite({ ...invite, role: e.target.value })}>
              {roles.map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
          </div>
          <button type="submit" className="cp-btn cp-btn-primary"><UserPlus size={16} /> Invite</button>
        </form>
      </div>

      <div className="cp-card">
        <h1 style={{ fontSize: 18, fontWeight: 700, marginBottom: 12 }}>Team &amp; Access Management</h1>
        {team.map((m) => (
          <div key={m.id} style={{ padding: 12, border: '1px solid var(--cp-border)', borderRadius: 8, marginBottom: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <div>
              <div style={{ fontWeight: 600 }}>{m.fullName}</div>
              <div style={{ fontSize: 12, color: 'var(--cp-text-muted)' }}>{m.email} • {m.role} • {m.department}</div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span className={`cp-badge ${m.status === 'Active' ? 'cp-badge-success' : 'cp-badge-warning'}`}>{m.status}</span>
              {m.role !== 'Company Owner' && (
                <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => toggleStatus(m.id)}>
                  {m.status === 'Active' ? 'Deactivate' : 'Activate'}
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
