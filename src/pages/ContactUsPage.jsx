import { useState } from 'react';
import { Mail, MessageSquare, CheckCircle2 } from 'lucide-react';
import PublicPageLayout from '../components/PublicPageLayout';

export default function ContactUsPage() {
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    if (!form.name.trim() || !form.email.trim() || !form.message.trim()) {
      setError('Please fill in your name, email address, and message.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    setSent(true);
  };

  return (
    <PublicPageLayout
      badge="Support & Inquiries"
      title="Contact Us"
      subtitle="Have a question about JobNest, hiring partnerships, or your account? Reach out to our team."
      icon={Mail}
    >
      <div className="jn-public-card" style={{ maxWidth: 680, margin: '0 auto' }}>
        {sent ? (
          <div style={{ textAlign: 'center', padding: '24px 12px' }} role="status">
            <CheckCircle2 size={42} color="#007C69" style={{ margin: '0 auto 12px' }} aria-hidden="true" />
            <h2 style={{ fontSize: 20, fontWeight: 700, color: 'var(--jn-navy)', marginBottom: 8 }}>Message Received</h2>
            <p style={{ fontSize: 14, color: 'var(--jn-muted)', marginBottom: 18 }}>
              Thank you, {form.name}. For faster tracking of account-specific requests, please open a ticket inside your portal&apos;s Account &amp; Support page.
            </p>
            <button
              type="button"
              onClick={() => {
                setSent(false);
                setForm({ name: '', email: '', subject: '', message: '' });
              }}
              style={{ background: 'var(--jn-purple)', color: '#fff', border: 'none', borderRadius: 999, padding: '10px 20px', fontWeight: 600, cursor: 'pointer' }}
            >
              Send Another Message
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {error && (
              <div role="alert" style={{ padding: '10px 14px', borderRadius: 10, background: '#FEF2F2', border: '1px solid #FECACA', color: '#B42318', fontSize: 13.5 }}>
                {error}
              </div>
            )}
            <div className="jn-grid-2-auto">
              <div>
                <label htmlFor="contact-name" style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>Full Name *</label>
                <input
                  id="contact-name"
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="Your name"
                  style={{ width: '100%', padding: '10px 12px', borderRadius: 10, border: '1px solid var(--jn-border)', fontSize: 14 }}
                />
              </div>
              <div>
                <label htmlFor="contact-email" style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>Email Address *</label>
                <input
                  id="contact-email"
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                  placeholder="you@example.com"
                  style={{ width: '100%', padding: '10px 12px', borderRadius: 10, border: '1px solid var(--jn-border)', fontSize: 14 }}
                />
              </div>
            </div>
            <div>
              <label htmlFor="contact-subject" style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>Subject</label>
              <input
                id="contact-subject"
                type="text"
                value={form.subject}
                onChange={(e) => setForm((f) => ({ ...f, subject: e.target.value }))}
                placeholder="How can we help?"
                style={{ width: '100%', padding: '10px 12px', borderRadius: 10, border: '1px solid var(--jn-border)', fontSize: 14 }}
              />
            </div>
            <div>
              <label htmlFor="contact-message" style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>Message *</label>
              <textarea
                id="contact-message"
                rows={4}
                value={form.message}
                onChange={(e) => setForm((f) => ({ ...f, message: e.target.value }))}
                placeholder="Write your message here..."
                style={{ width: '100%', padding: '10px 12px', borderRadius: 10, border: '1px solid var(--jn-border)', fontSize: 14, resize: 'vertical' }}
              />
            </div>
            <button
              type="submit"
              style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8, background: 'var(--jn-purple)', color: '#fff', border: 'none', borderRadius: 999, padding: '12px 24px', fontWeight: 700, fontSize: 14.5, cursor: 'pointer', alignSelf: 'flex-start' }}
            >
              <MessageSquare size={16} aria-hidden="true" /> Send Message
            </button>
          </form>
        )}
      </div>
    </PublicPageLayout>
  );
}
