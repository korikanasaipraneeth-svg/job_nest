import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, AlertCircle, Loader2, ArrowRight } from 'lucide-react';
import { useCompanyAuth } from '../context/CompanyAuthContext';
import AuthLayout from '../../components/AuthLayout';
import GoogleSignInButton from '../../components/GoogleSignInButton';
import '../../candidate/candidate.css';

export default function CompanyLogin() {
  const navigate = useNavigate();
  const { login, googleLogin } = useCompanyAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState('');
  const [needsVerification, setNeedsVerification] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setNeedsVerification(false);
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
      if (err.data?.needsVerification) {
        setNeedsVerification(true);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleCredential = async (credential) => {
    const data = await googleLogin(credential);
    if (!data.company?.setupCompleted) {
      navigate('/company/setup', { replace: true });
    } else {
      navigate('/company/dashboard', { replace: true });
    }
  };

  return (
    <AuthLayout
      role="employer"
      mode="login"
      title="Welcome Back 👋"
      subtitle="Sign in to your JobNest Employer account to manage job postings and hiring pipelines."
    >

        <GoogleSignInButton onCredential={handleGoogleCredential} label="Continue with Google" />

        {error && (
          <div className="cp-alert cp-alert-error" role="alert">
            <AlertCircle size={18} style={{ flexShrink: 0 }} />
            <div>
              <div>{error}</div>
              {needsVerification && (
                <Link
                  to={`/company/verify-email?email=${encodeURIComponent(email.trim())}`}
                  style={{ color: 'var(--cp-primary)', fontWeight: 600, display: 'inline-block', marginTop: 4 }}
                >
                  Verify your company email now →
                </Link>
              )}
            </div>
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
                autoComplete="email"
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
                autoComplete="current-password"
                className="cp-input has-icon has-right-btn"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                className="cp-input-right-btn"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword((p) => !p)}
              >
                {showPassword ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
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

        <div className="jn-auth-footer">
          New organization?{' '}
          <Link to="/company/register">Create Company Account →</Link>
        </div>
    </AuthLayout>
  );
}
