import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, ArrowLeft, CheckCircle2, AlertCircle } from 'lucide-react';
import { useSuperAdminAuth } from '../context/SuperAdminAuthContext';
import '../../candidate/candidate.css';

export default function SuperAdminForgotPassword() {
  const navigate = useNavigate();
  const { apiFetch } = useSuperAdminAuth();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [devToken, setDevToken] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim()) return setError('Email is required.');
    try {
      const res = await apiFetch('/api/super-admin/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim() }),
      });
      setSubmitted(true);
      if (res.devResetToken) setDevToken(res.devResetToken);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="cp-auth-shell">
      <div className="cp-auth-card">
        <h1 className="cp-auth-title">Super Admin Recovery</h1>
        <p className="cp-auth-subtitle">Enter your official administrator email to receive a reset link.</p>
        {error && <div className="cp-alert cp-alert-error"><AlertCircle size={18} /><span>{error}</span></div>}
        {submitted ? (
          <div>
            <div className="cp-alert cp-alert-success"><CheckCircle2 size={18} /><span>If an admin account exists, a reset link has been generated.</span></div>
            {devToken && (
              <button type="button" className="cp-btn cp-btn-primary cp-btn-full" onClick={() => navigate(`/super-admin/reset-password?token=${encodeURIComponent(devToken)}`)}>
                Open Reset Password Page
              </button>
            )}
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="cp-form-group">
              <label className="cp-label">Admin Email</label>
              <div className="cp-input-wrap">
                <Mail size={16} className="cp-input-icon" />
                <input type="email" className="cp-input has-icon" value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
            </div>
            <button type="submit" className="cp-btn cp-btn-primary cp-btn-full">Send Recovery Link</button>
          </form>
        )}
        <div style={{ marginTop: 18, textAlign: 'center' }}>
          <Link to="/super-admin/login" style={{ fontSize: 13, color: 'var(--cp-text-muted)' }}>
            <ArrowLeft size={14} style={{ display: 'inline' }} /> Back to Login
          </Link>
        </div>
      </div>
    </div>
  );
}
