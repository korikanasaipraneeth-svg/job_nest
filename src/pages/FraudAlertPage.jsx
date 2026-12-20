import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ShieldAlert, AlertTriangle, CheckCircle2 } from 'lucide-react';

export default function FraudAlertPage() {
  const navigate = useNavigate();
  const [reported, setReported] = useState(false);

  return (
    <div style={{ minHeight: '100vh', background: '#F7F8FC', padding: '32px 16px', fontFamily: 'Inter, system-ui, sans-serif' }}>
      <div style={{ maxWidth: 920, margin: '0 auto', display: 'grid', gap: 20 }}>
        <button
          type="button"
          onClick={() => navigate('/')}
          style={{ width: 'fit-content', display: 'inline-flex', alignItems: 'center', gap: 6, background: '#fff', border: '1px solid rgba(148,163,184,0.25)', borderRadius: 10, padding: '8px 14px', cursor: 'pointer', fontWeight: 600, fontSize: 13.5, color: '#172033' }}
        >
          <ArrowLeft size={15} /> Back to Home
        </button>

        <div style={{ background: 'rgba(255,255,255,0.9)', border: '1px solid rgba(148,163,184,0.22)', borderRadius: 18, padding: 32, boxShadow: '0 8px 30px rgba(15,23,42,0.045)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
            <div style={{ width: 44, height: 44, borderRadius: 12, background: '#FEF2F2', color: '#DC2626', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <ShieldAlert size={22} />
            </div>
            <div>
              <h1 style={{ margin: 0, fontSize: 26, fontWeight: 800, color: '#172033' }}>Fraud Alert &amp; Candidate Safety</h1>
              <p style={{ margin: '2px 0 0', fontSize: 14, color: '#64748B' }}>JobNest never charges candidates for interviews, offers, or placements.</p>
            </div>
          </div>

          <div style={{ display: 'grid', gap: 12, marginBottom: 24 }}>
            {[
              'Never pay any registration fee, security deposit, or training fee for a job offer.',
              'Never share bank OTPs, UPI PINs, or Aadhaar/PAN copies with unverified contacts.',
              'Verify recruiter email addresses against official company domains before attending interviews.',
            ].map((tip, i) => (
              <div key={i} style={{ padding: 14, background: '#FFFBEB', border: '1px solid #FDE68A', borderRadius: 12, display: 'flex', alignItems: 'center', gap: 10, fontSize: 14, color: '#92400E' }}>
                <AlertTriangle size={18} /> <span>{tip}</span>
              </div>
            ))}
          </div>

          {reported ? (
            <div style={{ padding: 16, borderRadius: 12, background: '#ECFDF5', color: '#065F46', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8 }}>
              <CheckCircle2 size={18} /> Fraud report submitted to JobNest Trust &amp; Safety (safety@jobnest.in).
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setReported(true);
              }}
              style={{ display: 'grid', gap: 10, maxWidth: 520 }}
            >
              <strong style={{ fontSize: 15, color: '#172033' }}>Report a Suspicious Job or Recruiter</strong>
              <input required placeholder="Company / Recruiter Name or Email" style={{ padding: 10, borderRadius: 10, border: '1px solid #CBD5E1', fontSize: 14 }} />
              <textarea required rows={3} placeholder="Describe the suspicious activity..." style={{ padding: 10, borderRadius: 10, border: '1px solid #CBD5E1', fontSize: 14 }} />
              <button type="submit" style={{ width: 'fit-content', padding: '10px 20px', borderRadius: 10, border: 'none', background: '#DC2626', color: '#fff', fontWeight: 700, cursor: 'pointer', fontSize: 14 }}>
                Submit Fraud Report
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
