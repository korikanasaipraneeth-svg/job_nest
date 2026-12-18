import { useEffect, useState } from 'react';
import { CalendarPlus } from 'lucide-react';
import { useCompanyAuth } from '../context/CompanyAuthContext';

export default function CompanyInterviews() {
  const { apiFetch } = useCompanyAuth();
  const [interviews, setInterviews] = useState([]);
  const [form, setForm] = useState({ candidateName: '', jobTitle: '', scheduledAt: '', mode: 'Video', meetingLink: '' });

  const load = () => {
    apiFetch('/api/company/interviews').then((d) => setInterviews(d.interviews || []));
  };

  useEffect(() => {
    load();
  }, [apiFetch]);

  const handleSchedule = async (e) => {
    e.preventDefault();
    if (!form.candidateName || !form.jobTitle || !form.scheduledAt) return;
    await apiFetch('/api/company/interviews', { method: 'POST', body: JSON.stringify(form) });
    setForm({ candidateName: '', jobTitle: '', scheduledAt: '', mode: 'Video', meetingLink: '' });
    load();
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="cp-card">
        <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 12 }}>Schedule Interview</h2>
        <form onSubmit={handleSchedule} className="cp-grid-4" style={{ alignItems: 'end' }}>
          <div>
            <label className="cp-label">Candidate Name</label>
            <input className="cp-input" value={form.candidateName} onChange={(e) => setForm({ ...form, candidateName: e.target.value })} />
          </div>
          <div>
            <label className="cp-label">Job Title</label>
            <input className="cp-input" value={form.jobTitle} onChange={(e) => setForm({ ...form, jobTitle: e.target.value })} />
          </div>
          <div>
            <label className="cp-label">Date &amp; Time</label>
            <input type="datetime-local" className="cp-input" value={form.scheduledAt} onChange={(e) => setForm({ ...form, scheduledAt: e.target.value })} />
          </div>
          <button type="submit" className="cp-btn cp-btn-primary"><CalendarPlus size={16} /> Schedule</button>
        </form>
      </div>

      <div className="cp-card">
        <h1 style={{ fontSize: 18, fontWeight: 700, marginBottom: 12 }}>Interviews &amp; Assessments</h1>
        {interviews.length === 0 ? (
          <p style={{ fontSize: 14, color: 'var(--cp-text-muted)' }}>No interviews scheduled yet.</p>
        ) : (
          interviews.map((i) => (
            <div key={i.id} style={{ padding: 12, border: '1px solid var(--cp-border)', borderRadius: 8, marginBottom: 8, display: 'flex', justifyContent: 'space-between' }}>
              <div>
                <div style={{ fontWeight: 600 }}>{i.candidateName} — {i.jobTitle}</div>
                <div style={{ fontSize: 12, color: 'var(--cp-text-muted)' }}>{i.mode} • {new Date(i.scheduledAt).toLocaleString()}</div>
              </div>
              <span className="cp-badge cp-badge-primary">{i.status}</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
