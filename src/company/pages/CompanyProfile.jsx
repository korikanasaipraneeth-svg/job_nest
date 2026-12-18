import { useState } from 'react';
import { Save, CheckCircle2 } from 'lucide-react';
import { useCompanyAuth } from '../context/CompanyAuthContext';

export default function CompanyProfile() {
  const { company, setCompany, apiFetch } = useCompanyAuth();
  const [tab, setTab] = useState('general');
  const [saved, setSaved] = useState('');
  const [form, setForm] = useState({
    name: company?.name || '',
    website: company?.website || '',
    industry: company?.industry || '',
    size: company?.size || '',
    location: company?.location || '',
    description: company?.description || '',
  });

  const handleSave = async (e) => {
    e.preventDefault();
    const res = await apiFetch('/api/company/profile', {
      method: 'PUT',
      body: JSON.stringify(form),
    });
    setCompany(res.company);
    setSaved('Company profile updated.');
    setTimeout(() => setSaved(''), 3000);
  };

  return (
    <div className="cp-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <h1 style={{ fontSize: 20, fontWeight: 700 }}>Company Profile</h1>
        <span className="cp-badge cp-badge-primary">{company?.verificationStatus}</span>
      </div>

      {saved && <div className="cp-alert cp-alert-success"><CheckCircle2 size={16} /><span>{saved}</span></div>}

      <div className="cp-tabs">
        <button type="button" className={`cp-tab ${tab === 'general' ? 'active' : ''}`} onClick={() => setTab('general')}>General Information</button>
        <button type="button" className={`cp-tab ${tab === 'verification' ? 'active' : ''}`} onClick={() => setTab('verification')}>Verification Status</button>
      </div>

      {tab === 'general' && (
        <form onSubmit={handleSave}>
          <div className="cp-grid-2">
            <div className="cp-form-group">
              <label className="cp-label">Company Name</label>
              <input className="cp-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="cp-form-group">
              <label className="cp-label">Website</label>
              <input className="cp-input" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} />
            </div>
            <div className="cp-form-group">
              <label className="cp-label">Industry</label>
              <input className="cp-input" value={form.industry} onChange={(e) => setForm({ ...form, industry: e.target.value })} />
            </div>
            <div className="cp-form-group">
              <label className="cp-label">Location</label>
              <input className="cp-input" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
            </div>
          </div>
          <div className="cp-form-group">
            <label className="cp-label">Company Description</label>
            <textarea className="cp-textarea" rows={4} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <button type="submit" className="cp-btn cp-btn-primary"><Save size={16} /> Save Profile</button>
        </form>
      )}

      {tab === 'verification' && (
        <div>
          <p style={{ fontSize: 14, marginBottom: 12 }}>Current Status: <strong>{company?.verificationStatus}</strong></p>
          {(company?.verificationHistory || []).map((h, i) => (
            <div key={i} style={{ padding: 10, borderBottom: '1px solid var(--cp-border)', fontSize: 13 }}>
              <strong>{h.status}</strong> — {h.note} ({new Date(h.date).toLocaleDateString()})
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
