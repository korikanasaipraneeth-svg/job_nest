import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, ArrowRight } from 'lucide-react';
import { useCompanyAuth } from '../context/CompanyAuthContext';
import '../../candidate/candidate.css';

export default function CompanySetup() {
  const { company, setCompany, apiFetch } = useCompanyAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    website: company?.website || '',
    location: company?.location || '',
    description: company?.description || '',
  });

  const handleComplete = async (e) => {
    e.preventDefault();
    const res = await apiFetch('/api/company/profile', {
      method: 'PUT',
      body: JSON.stringify({ ...form, setupCompleted: true }),
    });
    setCompany(res.company);
    navigate('/company/dashboard', { replace: true });
  };

  return (
    <div className="cp-auth-shell">
      <div className="cp-auth-card cp-auth-wide">
        <h1 className="cp-auth-title">Complete Company Setup</h1>
        <p className="cp-auth-subtitle">Configure your employer profile before entering the dashboard.</p>

        <form onSubmit={handleComplete}>
          <div className="cp-form-group">
            <label className="cp-label">Company Website</label>
            <input className="cp-input" placeholder="https://yourcompany.com" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} />
          </div>
          <div className="cp-form-group">
            <label className="cp-label">Headquarters Location</label>
            <input className="cp-input" placeholder="Bengaluru, India" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
          </div>
          <div className="cp-form-group">
            <label className="cp-label">Company Description</label>
            <textarea className="cp-textarea" rows={4} placeholder="Tell candidates about your mission and culture..." value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
            <button type="button" className="cp-btn cp-btn-secondary" onClick={() => navigate('/company/dashboard')}>
              Skip for Now
            </button>
            <button type="submit" className="cp-btn cp-btn-primary">
              <CheckCircle2 size={16} /> Finish &amp; Open Dashboard <ArrowRight size={16} />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
