import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, AlertCircle, Loader2, ArrowRight } from 'lucide-react';
import { useCandidateAuth } from '../context/CandidateAuthContext';
import AuthLayout from '../../components/AuthLayout';
import GoogleSignInButton from '../../components/GoogleSignInButton';
import '../candidate.css';

export default function CandidateLogin() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { login, googleLogin } = useCandidateAuth();
  const rawNext = searchParams.get('next') || '';
  const safeNext = rawNext.startsWith('/') && !rawNext.startsWith('//') ? rawNext : '';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [needsVerification, setNeedsVerification] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const validate = () => {
    const next = {};
    if (!email.trim()) next.email = 'Email address is required.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) next.email = 'Enter a valid email address.';
    if (!password) next.password = 'Password is required.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    setNeedsVerification(false);
    if (!validate()) return;

    setSubmitting(true);
    try {
      const candidate = await login(email.trim(), password, rememberMe);
      if (!candidate.onboardingCompleted) {
        navigate('/candidate/onboarding', { replace: true });
      } else {
        navigate(safeNext || '/candidate/dashboard', { replace: true });
      }
    } catch (err) {
      setServerError(err.message || 'Unable to sign in.');
      if (err.data?.needsVerification) {
        setNeedsVerification(true);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleCredential = async (credential) => {
    const candidate = await googleLogin(credential);
    if (!candidate.onboardingCompleted) {
      navigate('/candidate/onboarding', { replace: true });
    } else {
      navigate(safeNext || '/candidate/dashboard', { replace: true });
    }
  };

  return (
    <AuthLayout
      role="candidate"
      mode="login"
      title="Welcome Back 👋"
      subtitle="Sign in to your JobNest account to explore opportunities and manage your career."
    >

        <GoogleSignInButton onCredential={handleGoogleCredential} label="Continue with Google" />

        {serverError && (
          <div className="cp-alert cp-alert-error" role="alert">
            <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
            <div>
              <div>{serverError}</div>
              {needsVerification && (
                <Link
                  to={`/candidate/verify-email?email=${encodeURIComponent(email.trim())}`}
                  style={{ color: 'var(--cp-primary)', fontWeight: 600, display: 'inline-block', marginTop: 4 }}
                >
                  Verify your email now →
                </Link>
              )}
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div className="cp-form-group">
            <label className="cp-label" htmlFor="login-email">Email Address</label>
            <div className="cp-input-wrap">
              <Mail size={16} className="cp-input-icon" />
              <input
                id="login-email"
                type="email"
                className="cp-input has-icon"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
              />
            </div>
            {errors.email && <div className="cp-field-error">{errors.email}</div>}
          </div>

          <div className="cp-form-group">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <label className="cp-label" htmlFor="login-password" style={{ marginBottom: 0 }}>Password</label>
              <Link to="/candidate/forgot-password" style={{ fontSize: 13, color: 'var(--cp-primary)', fontWeight: 600 }}>
                Forgot password?
              </Link>
            </div>
            <div className="cp-input-wrap">
              <Lock size={16} className="cp-input-icon" />
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                className="cp-input has-icon has-right-btn"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
              />
              <button
                type="button"
                className="cp-input-right-btn"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            {errors.password && <div className="cp-field-error">{errors.password}</div>}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'var(--cp-text-muted)', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                style={{ accentColor: 'var(--cp-primary)' }}
              />
              Remember me on this device
            </label>
          </div>

          <button type="submit" className="cp-btn cp-btn-primary cp-btn-full" disabled={submitting}>
            {submitting ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                Signing in...
              </>
            ) : (
              <>
                Sign In
                <ArrowRight size={16} />
              </>
            )}
          </button>
        </form>

        <p style={{ marginTop: 20, fontSize: 12, color: 'var(--cp-text-muted)', textAlign: 'center' }}>
          Protected by encrypted session tokens. Never share your password.
        </p>

        <div className="jn-auth-footer">
          Don&apos;t have an account?{' '}
          <Link to="/candidate/register">Create Account →</Link>
        </div>
    </AuthLayout>
  );
}
