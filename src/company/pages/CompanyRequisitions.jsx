import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { useCompanyAuth } from '../context/CompanyAuthContext';

export default function CompanyRequisitions() {
  const { apiFetch } = useCompanyAuth();
  const [requisitions, setRequisitions] = useState([]);
  const [form, setForm] = useState({ title: '', department: 'Engineering', headcount: 1, priority: 'High' });

  const load = () => {
    apiFetch('/api/company/requisitions').then((d) => setRequisitions(d.requisitions || []));
  };

  useEffect(() => {
    load();
  }, [apiFetch]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.title) return;
    await apiFetch('/api/company/requisitions', { method: 'POST', body: JSON.stringify(form) });
    setForm({ title: '', department: 'Engineering', headcount: 1, priority: 'High' });
    load();
  };

  const updateStatus = async (id, status) => {
    await apiFetch(`/api/company/requisitions/${id}/status`, { method: 'POST', body: JSON.stringify({ status }) });
    load();
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="cp-card">
        <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 12 }}>Create Hiring Requisition</h2>
        <form onSubmit={handleCreate} className="cp-grid-4" style={{ alignItems: 'end' }}>
          <div>
            <label className="cp-label">Job Designation</label>
            <input className="cp-input" placeholder="e.g., Backend Engineer" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </div>
          <div>
            <label className="cp-label">Department</label>
            <input className="cp-input" value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} />
          </div>
          <div>
            <label className="cp-label">Headcount</label>
            <input type="number" min="1" className="cp-input" value={form.headcount} onChange={(e) => setForm({ ...form, headcount: e.target.value })} />
          </div>
          <button type="submit" className="cp-btn cp-btn-primary"><Plus size={16} /> Submit Request</button>
        </form>
      </div>

      <div className="cp-card">
        <h1 style={{ fontSize: 18, fontWeight: 700, marginBottom: 12 }}>Job Requisitions</h1>
        {requisitions.length === 0 ? (
          <p style={{ fontSize: 14, color: 'var(--cp-text-muted)' }}>No requisitions created yet.</p>
        ) : (
          requisitions.map((r) => (
            <div key={r.id} style={{ padding: 12, border: '1px solid var(--cp-border)', borderRadius: 8, marginBottom: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <div>
                <div style={{ fontWeight: 600 }}>{r.title} ({r.headcount} openings)</div>
                <div style={{ fontSize: 12, color: 'var(--cp-text-muted)' }}>{r.department} • Priority: {r.priority}</div>
              </div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <span className="cp-badge cp-badge-primary">{r.status}</span>
                {r.status === 'Pending Approval' && (
                  <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => updateStatus(r.id, 'Approved')}>Approve</button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
