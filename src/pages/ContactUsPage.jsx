import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Mail, MapPin, Phone, CheckCircle2 } from 'lucide-react';

export default function ContactUsPage() {
  const navigate = useNavigate();
  const [sent, setSent] = useState(false);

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

        <div style={{ background: 'rgba(255,255,255,0.9)', border: '1px solid rgba(148,163,184,0.22)', borderRadius: 18, padding: 32, boxShadow: '0 8px 30px rgba(15,23,42,0.045)', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 28 }}>
          <div>
            <h1 style={{ margin: '0 0 8px', fontSize: 26, fontWeight: 800, color: '#172033' }}>Contact Us</h1>
            <p style={{ margin: '0 0 20px', fontSize: 14, color: '#64748B', lineHeight: 1.6 }}>
              Have questions about candidate accounts, proctored assessments, or enterprise hiring? Reach out to our team.
            </p>
            <div style={{ display: 'grid', gap: 14, fontSize: 14, color: '#475569' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}><Mail size={17} color="#4338CA" /> support@jobnest.in</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}><Phone size={17} color="#4338CA" /> +91 80 4123 9876</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}><MapPin size={17} color="#4338CA" /> Koramangala 4th Block, Bengaluru 560034</div>
            </div>
          </div>

          <div>
            {sent ? (
              <div style={{ padding: 20, borderRadius: 14, background: '#ECFDF5', color: '#065F46', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 10 }}>
                <CheckCircle2 size={20} /> Thank you! Your message has been received by JobNest Support.
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setSent(true);
                }}
                style={{ display: 'grid', gap: 12 }}
              >
                <input required placeholder="Full Name" style={{ padding: 10, borderRadius: 10, border: '1px solid #CBD5E1', fontSize: 14 }} />
                <input required type="email" placeholder="Email Address" style={{ padding: 10, borderRadius: 10, border: '1px solid #CBD5E1', fontSize: 14 }} />
                <textarea required rows={4} placeholder="How can we help you?" style={{ padding: 10, borderRadius: 10, border: '1px solid #CBD5E1', fontSize: 14 }} />
                <button type="submit" style={{ padding: '10px 20px', borderRadius: 10, border: 'none', background: 'linear-gradient(135deg, #4338CA, #6D28D9)', color: '#fff', fontWeight: 700, cursor: 'pointer', fontSize: 14 }}>
                  Send Message
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
