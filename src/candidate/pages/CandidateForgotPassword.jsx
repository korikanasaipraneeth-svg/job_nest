import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, ArrowLeft, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { useCandidateAuth } from '../context/CandidateAuthContext';
import '../candidate.css';

export default function CandidateForgotPassword() {
  const navigate = useNavigate();
  const { apiFetch } = useCandidateAuth();

  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [devToken, setDevToken] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('Please enter a valid email address.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiFetch('/api/candidate/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim() }),
      });
      setSubmitted(true);
      if (res.devResetToken) setDevToken(res.devResetToken);
    } catch (err) {
      setError(err.message || 'Unable to process request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="cp-auth-shell">
      <div className="cp-auth-card">
        <Link to="/" className="cp-brand-row" style={{ textDecoration: 'none' }}>
          <div className="cp-brand-mark">J</div>
          <span className="cp-brand-name">JobNest</span>
        </Link>

        <h1 className="cp-auth-title">Reset your password</h1>
        <p className="cp-auth-subtitle">
          Enter your registered email address and we&apos;ll send you a secure, time-limited password reset link.
        </p>

        {error && (
          <div className="cp-alert cp-alert-error">
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        {submitted ? (
          <div>
            <div className="cp-alert cp-alert-success">
              <CheckCircle2 size={18} style={{ flexShrink: 0 }} />
              <span>
                If an account with <strong>{email}</strong> exists, a password reset link has been sent.
              </span>
            </div>
            {devToken && (
              <button
                type="button"
                className="cp-btn cp-btn-primary cp-btn-full"
                onClick={() => navigate(`/candidate/reset-password?token=${encodeURIComponent(devToken)}`)}
              >
                Open Reset Password Page
              </button>
            )}
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate>
            <div className="cp-form-group">
              <label className="cp-label" htmlFor="fp-email">Email Address</label>
              <div className="cp-input-wrap">
                <Mail size={16} className="cp-input-icon" />
                <input
                  id="fp-email"
                  type="email"
                  className="cp-input has-icon"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>
            <button type="submit" className="cp-btn cp-btn-primary cp-btn-full" disabled={submitting}>
              {submitting ? <><Loader2 size={16} /> Sending...</> : 'Send Reset Link'}
            </button>
          </form>
        )}

        <div style={{ marginTop: 20, textAlign: 'center' }}>
          <Link to="/candidate/login" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, color: 'var(--cp-text-muted)' }}>
            <ArrowLeft size={14} /> Back to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
