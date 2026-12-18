import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { useCompanyAuth } from '../context/CompanyAuthContext';

export default function CompanyJobs() {
  const { apiFetch } = useCompanyAuth();
  const [jobs, setJobs] = useState([]);
  const [form, setForm] = useState({
    title: '',
    location: 'Bengaluru',
    workMode: 'Hybrid',
    employmentType: 'Full-time',
    experience: '2-4 years',
    salary: '₹15L - ₹24L',
    skills: 'React, TypeScript',
    description: '',
    status: 'Active',
  });

  const load = () => {
    apiFetch('/api/company/jobs').then((d) => setJobs(d.jobs || []));
  };

  useEffect(() => {
    load();
  }, [apiFetch]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.title || !form.description) return;
    await apiFetch('/api/company/jobs', { method: 'POST', body: JSON.stringify(form) });
    setForm({ ...form, title: '', description: '' });
    load();
  };

  const toggleJobStatus = async (id, nextStatus) => {
    await apiFetch(`/api/company/jobs/${id}/status`, { method: 'POST', body: JSON.stringify({ status: nextStatus }) });
    load();
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="cp-card">
        <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 12 }}>Create &amp; Publish Job</h2>
        <form onSubmit={handleCreate}>
          <div className="cp-grid-3">
            <div className="cp-form-group">
              <label className="cp-label">Job Title *</label>
              <input className="cp-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </div>
            <div className="cp-form-group">
              <label className="cp-label">Location</label>
              <input className="cp-input" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
            </div>
            <div className="cp-form-group">
              <label className="cp-label">Salary Range</label>
              <input className="cp-input" value={form.salary} onChange={(e) => setForm({ ...form, salary: e.target.value })} />
            </div>
          </div>
          <div className="cp-form-group">
            <label className="cp-label">Job Description *</label>
            <textarea className="cp-textarea" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <button type="submit" className="cp-btn cp-btn-primary"><Plus size={16} /> Publish Job</button>
        </form>
      </div>

      <div className="cp-card">
        <h1 style={{ fontSize: 18, fontWeight: 700, marginBottom: 12 }}>Company Job Postings</h1>
        {jobs.length === 0 ? (
          <p style={{ fontSize: 14, color: 'var(--cp-text-muted)' }}>No jobs posted yet.</p>
        ) : (
          jobs.map((j) => (
            <div key={j.id} style={{ padding: 14, border: '1px solid var(--cp-border)', borderRadius: 8, marginBottom: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <div>
                <div style={{ fontWeight: 700 }}>{j.title}</div>
                <div style={{ fontSize: 12, color: 'var(--cp-text-muted)' }}>{j.location} • {j.workMode} • {j.salary}</div>
              </div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <span className="cp-badge cp-badge-primary">{j.status || 'Active'}</span>
                <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => toggleJobStatus(j.id, j.status === 'Closed' ? 'Active' : 'Closed')}>
                  {j.status === 'Closed' ? 'Reopen' : 'Close'}
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
