import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, AlertCircle, Loader2, Shield } from 'lucide-react';
import { useSuperAdminAuth } from '../context/SuperAdminAuthContext';
import AuthLayout from '../../components/AuthLayout';
import '../../candidate/candidate.css';

export default function SuperAdminLogin() {
  const navigate = useNavigate();
  const { login } = useSuperAdminAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) return setError('Admin email and password are required.');
    setSubmitting(true);
    try {
      await login(email.trim(), password, rememberMe);
      navigate('/super-admin/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      role="admin"
      mode="login"
      title="Admin Sign In"
      subtitle="Restricted platform control center. All login attempts and actions are audited."
    >

        {error && (
          <div className="cp-alert cp-alert-error" role="alert">
            <AlertCircle size={18} style={{ flexShrink: 0 }} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div className="cp-form-group">
            <label className="cp-label" htmlFor="sa-email">Official Admin Email</label>
            <div className="cp-input-wrap">
              <Mail size={16} className="cp-input-icon" />
              <input id="sa-email" type="email" autoComplete="email" className="cp-input has-icon" placeholder="admin@jobnest.in" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
          </div>

          <div className="cp-form-group">
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
              <label className="cp-label" htmlFor="sa-pass" style={{ marginBottom: 0 }}>Password</label>
              <Link to="/super-admin/forgot-password" style={{ fontSize: 13, color: 'var(--cp-primary)', fontWeight: 600 }}>
                Forgot password?
              </Link>
            </div>
            <div className="cp-input-wrap">
              <Lock size={16} className="cp-input-icon" />
              <input id="sa-pass" type={showPassword ? 'text' : 'password'} autoComplete="current-password" placeholder="Enter your password" className="cp-input has-icon has-right-btn" value={password} onChange={(e) => setPassword(e.target.value)} />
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
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'var(--cp-text-muted)' }}>
              <input type="checkbox" checked={rememberMe} onChange={(e) => setRememberMe(e.target.checked)} />
              Remember this device
            </label>
          </div>

          <button type="submit" className="cp-btn cp-btn-primary cp-btn-full" disabled={submitting}>
            {submitting ? <><Loader2 size={16} /> Verifying...</> : <><Shield size={16} /> Sign In to Control Center</>}
          </button>
        </form>

        <div className="jn-auth-footer">
          Don&apos;t have an account?{' '}
          <Link to="/candidate/register">Candidate Sign Up</Link>
          {' · '}
          <Link to="/company/register">Employer Sign Up →</Link>
        </div>
    </AuthLayout>
  );
}
