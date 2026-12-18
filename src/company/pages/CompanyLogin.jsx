import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, AlertCircle, Loader2, ArrowRight } from 'lucide-react';
import { useCompanyAuth } from '../context/CompanyAuthContext';
import '../../candidate/candidate.css';

export default function CompanyLogin() {
  const navigate = useNavigate();
  const { login } = useCompanyAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Email and password are required.');
      return;
    }
    setSubmitting(true);
    try {
      const data = await login(email.trim(), password, rememberMe);
      if (!data.company?.setupCompleted) {
        navigate('/company/setup', { replace: true });
      } else {
        navigate('/company/dashboard', { replace: true });
      }
    } catch (err) {
      setError(err.message || 'Invalid credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="cp-auth-shell">
      <div className="cp-auth-card">
        <Link to="/" className="cp-brand-row" style={{ textDecoration: 'none' }}>
          <div className="cp-brand-mark">J</div>
          <span className="cp-brand-name">JobNest Employer</span>
        </Link>

        <h1 className="cp-auth-title">Employer Sign In</h1>
        <p className="cp-auth-subtitle">
          Access your Company Portal to manage job postings, recruitment pipelines, and hiring teams.
        </p>

        {error && (
          <div className="cp-alert cp-alert-error" role="alert">
            <AlertCircle size={18} style={{ flexShrink: 0 }} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div className="cp-form-group">
            <label className="cp-label" htmlFor="clogin-email">Work Email</label>
            <div className="cp-input-wrap">
              <Mail size={16} className="cp-input-icon" />
              <input
                id="clogin-email"
                type="email"
                className="cp-input has-icon"
                placeholder="hr@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </div>

          <div className="cp-form-group">
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
              <label className="cp-label" htmlFor="clogin-pass" style={{ marginBottom: 0 }}>Password</label>
              <Link to="/company/forgot-password" style={{ fontSize: 13, color: 'var(--cp-primary)', fontWeight: 600 }}>
                Forgot password?
              </Link>
            </div>
            <div className="cp-input-wrap">
              <Lock size={16} className="cp-input-icon" />
              <input
                id="clogin-pass"
                type={showPassword ? 'text' : 'password'}
                className="cp-input has-icon has-right-btn"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button type="button" className="cp-input-right-btn" onClick={() => setShowPassword((p) => !p)}>
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <div style={{ marginBottom: 20 }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'var(--cp-text-muted)', cursor: 'pointer' }}>
              <input type="checkbox" checked={rememberMe} onChange={(e) => setRememberMe(e.target.checked)} style={{ accentColor: 'var(--cp-primary)' }} />
              Remember me
            </label>
          </div>

          <button type="submit" className="cp-btn cp-btn-primary cp-btn-full" disabled={submitting}>
            {submitting ? <><Loader2 size={16} /> Signing in...</> : <>Sign In <ArrowRight size={16} /></>}
          </button>
        </form>

        <div style={{ marginTop: 20, paddingTop: 20, borderTop: '1px solid var(--cp-border)', textAlign: 'center', fontSize: 14 }}>
          New organization?{' '}
          <Link to="/company/register" style={{ color: 'var(--cp-primary)', fontWeight: 600 }}>
            Create Company Account
          </Link>
        </div>
      </div>
    </div>
  );
}
