import { useEffect, useState } from 'react';
import { Award } from 'lucide-react';
import { useCompanyAuth } from '../context/CompanyAuthContext';

export default function CompanyOffers() {
  const { apiFetch } = useCompanyAuth();
  const [offers, setOffers] = useState([]);
  const [form, setForm] = useState({ candidateName: '', jobTitle: '', salary: '', joiningDate: '' });

  const load = () => {
    apiFetch('/api/company/offers').then((d) => setOffers(d.offers || []));
  };

  useEffect(() => {
    load();
  }, [apiFetch]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.candidateName || !form.jobTitle || !form.salary) return;
    await apiFetch('/api/company/offers', { method: 'POST', body: JSON.stringify(form) });
    setForm({ candidateName: '', jobTitle: '', salary: '', joiningDate: '' });
    load();
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="cp-card">
        <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 12 }}>Create Job Offer</h2>
        <form onSubmit={handleCreate} className="cp-grid-4" style={{ alignItems: 'end' }}>
          <div>
            <label className="cp-label">Candidate Name</label>
            <input className="cp-input" value={form.candidateName} onChange={(e) => setForm({ ...form, candidateName: e.target.value })} />
          </div>
          <div>
            <label className="cp-label">Job Title</label>
            <input className="cp-input" value={form.jobTitle} onChange={(e) => setForm({ ...form, jobTitle: e.target.value })} />
          </div>
          <div>
            <label className="cp-label">Offered CTC</label>
            <input className="cp-input" placeholder="e.g., ₹20L" value={form.salary} onChange={(e) => setForm({ ...form, salary: e.target.value })} />
          </div>
          <button type="submit" className="cp-btn cp-btn-primary"><Award size={16} /> Send Offer</button>
        </form>
      </div>

      <div className="cp-card">
        <h1 style={{ fontSize: 18, fontWeight: 700, marginBottom: 12 }}>Offers &amp; Hiring</h1>
        {offers.length === 0 ? (
          <p style={{ fontSize: 14, color: 'var(--cp-text-muted)' }}>No offers sent yet.</p>
        ) : (
          offers.map((o) => (
            <div key={o.id} style={{ padding: 12, border: '1px solid var(--cp-border)', borderRadius: 8, marginBottom: 8, display: 'flex', justifyContent: 'space-between' }}>
              <div>
                <div style={{ fontWeight: 600 }}>{o.candidateName} — {o.jobTitle}</div>
                <div style={{ fontSize: 12, color: 'var(--cp-text-muted)' }}>CTC: {o.salary}</div>
              </div>
              <span className="cp-badge cp-badge-success">{o.status}</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
