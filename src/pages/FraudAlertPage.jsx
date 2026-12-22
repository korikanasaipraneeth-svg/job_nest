import { useState } from 'react';
import { ShieldAlert, CheckCircle2, AlertTriangle } from 'lucide-react';
import PublicPageLayout from '../components/PublicPageLayout';

export default function FraudAlertPage() {
  const [form, setForm] = useState({ company: '', email: '', details: '' });
  const [error, setError] = useState('');
  const [reported, setReported] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    if (!form.company.trim() || !form.details.trim()) {
      setError('Please provide the suspicious company/listing name and details.');
      return;
    }
    setReported(true);
  };

  return (
    <PublicPageLayout
      badge="Trust & Safety"
      title="Fraud Alert & Safety Center"
      subtitle="JobNest never charges candidates for job applications, interviews, or offer letters. Report suspicious activity below."
      icon={ShieldAlert}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20, maxWidth: 740, margin: '0 auto' }}>
        <div role="note" style={{ display: 'flex', gap: 12, alignItems: 'flex-start', padding: 18, borderRadius: 14, background: '#FFFBEB', border: '1px solid #FDE68A', color: '#92400E' }}>
          <AlertTriangle size={20} style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
          <div style={{ fontSize: 13.5, lineHeight: 1.6 }}>
            <strong>Stay Safe:</strong> Never share OTPs, banking passwords, or transfer money to anyone claiming to represent JobNest or an employer.
          </div>
        </div>

        <div className="jn-public-card">
          {reported ? (
            <div style={{ textAlign: 'center', padding: '20px 12px' }} role="status">
              <CheckCircle2 size={40} color="#007C69" style={{ margin: '0 auto 12px' }} aria-hidden="true" />
              <h2 style={{ fontSize: 20, fontWeight: 700, color: 'var(--jn-navy)', marginBottom: 8 }}>Report Submitted</h2>
              <p style={{ fontSize: 14, color: 'var(--jn-muted)', marginBottom: 16 }}>
                Thank you for helping keep JobNest safe. Our Trust &amp; Safety team will review your report for &ldquo;{form.company}&rdquo;.
              </p>
              <button
                type="button"
                onClick={() => {
                  setReported(false);
                  setForm({ company: '', email: '', details: '' });
                }}
                style={{ background: 'var(--jn-purple)', color: '#fff', border: 'none', borderRadius: 999, padding: '10px 20px', fontWeight: 600, cursor: 'pointer' }}
              >
                Submit Another Report
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {error && (
                <div role="alert" style={{ padding: '10px 14px', borderRadius: 10, background: '#FEF2F2', border: '1px solid #FECACA', color: '#B42318', fontSize: 13.5 }}>
                  {error}
                </div>
              )}
              <div>
                <label htmlFor="fraud-company" style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>Suspicious Company / Job Title *</label>
                <input
                  id="fraud-company"
                  type="text"
                  value={form.company}
                  onChange={(e) => setForm((f) => ({ ...f, company: e.target.value }))}
                  placeholder="e.g., XYZ Recruitment asking for deposit"
                  style={{ width: '100%', padding: '10px 12px', borderRadius: 10, border: '1px solid var(--jn-border)', fontSize: 14 }}
                />
              </div>
              <div>
                <label htmlFor="fraud-email" style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>Your Contact Email (Optional)</label>
                <input
                  id="fraud-email"
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                  placeholder="you@example.com"
                  style={{ width: '100%', padding: '10px 12px', borderRadius: 10, border: '1px solid var(--jn-border)', fontSize: 14 }}
                />
              </div>
              <div>
                <label htmlFor="fraud-details" style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>Details &amp; Evidence *</label>
                <textarea
                  id="fraud-details"
                  rows={4}
                  value={form.details}
                  onChange={(e) => setForm((f) => ({ ...f, details: e.target.value }))}
                  placeholder="Describe the incident, sender email/phone, or link..."
                  style={{ width: '100%', padding: '10px 12px', borderRadius: 10, border: '1px solid var(--jn-border)', fontSize: 14, resize: 'vertical' }}
                />
              </div>
              <button
                type="submit"
                style={{ background: '#B42318', color: '#fff', border: 'none', borderRadius: 999, padding: '12px 24px', fontWeight: 700, fontSize: 14.5, cursor: 'pointer', alignSelf: 'flex-start' }}
              >
                Submit Fraud Report
              </button>
            </form>
          )}
        </div>
      </div>
    </PublicPageLayout>
  );
}
