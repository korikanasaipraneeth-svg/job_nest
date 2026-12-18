import { useState } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { Lock, Eye, EyeOff, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { useCandidateAuth } from '../context/CandidateAuthContext';
import '../candidate.css';

export default function CandidateResetPassword() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { apiFetch } = useCandidateAuth();
  const token = searchParams.get('token') || '';

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const isStrong =
    newPassword.length >= 8 &&
    /[A-Z]/.test(newPassword) &&
    /[a-z]/.test(newPassword) &&
    /[0-9]/.test(newPassword) &&
    /[^A-Za-z0-9]/.test(newPassword);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!token) {
      setError('Missing or invalid reset token.');
      return;
    }
    if (!isStrong) {
      setError('Password must be 8+ characters with uppercase, lowercase, number, and special character.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      await apiFetch('/api/candidate/reset-password', {
        method: 'POST',
        body: JSON.stringify({ token, newPassword }),
      });
      setSuccess(true);
    } catch (err) {
      setError(err.message || 'Unable to reset password.');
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

        <h1 className="cp-auth-title">Create new password</h1>
        <p className="cp-auth-subtitle">Choose a strong password to secure your Candidate Portal account.</p>

        {error && (
          <div className="cp-alert cp-alert-error">
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        {success ? (
          <div>
            <div className="cp-alert cp-alert-success">
              <CheckCircle2 size={18} />
              <span>Your password has been updated successfully.</span>
            </div>
            <button type="button" className="cp-btn cp-btn-primary cp-btn-full" onClick={() => navigate('/candidate/login')}>
              Sign In with New Password
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate>
            <div className="cp-form-group">
              <label className="cp-label" htmlFor="rp-pass">New Password</label>
              <div className="cp-input-wrap">
                <Lock size={16} className="cp-input-icon" />
                <input
                  id="rp-pass"
                  type={showPassword ? 'text' : 'password'}
                  className="cp-input has-icon has-right-btn"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Min. 8 characters"
                />
                <button type="button" className="cp-input-right-btn" onClick={() => setShowPassword((p) => !p)}>
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <div className="cp-form-group">
              <label className="cp-label" htmlFor="rp-confirm">Confirm New Password</label>
              <div className="cp-input-wrap">
                <Lock size={16} className="cp-input-icon" />
                <input
                  id="rp-confirm"
                  type={showPassword ? 'text' : 'password'}
                  className="cp-input has-icon"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
                />
              </div>
            </div>

            <button type="submit" className="cp-btn cp-btn-primary cp-btn-full" disabled={submitting}>
              {submitting ? <><Loader2 size={16} /> Updating...</> : 'Update Password'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
