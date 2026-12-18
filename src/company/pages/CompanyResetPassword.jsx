import { useState } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { Lock, CheckCircle2, AlertCircle } from 'lucide-react';
import { useCompanyAuth } from '../context/CompanyAuthContext';
import '../../candidate/candidate.css';

export default function CompanyResetPassword() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { apiFetch } = useCompanyAuth();
  const token = searchParams.get('token') || '';

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (newPassword.length < 8) return setError('Password must be at least 8 characters.');
    if (newPassword !== confirmPassword) return setError('Passwords do not match.');
    try {
      await apiFetch('/api/company/reset-password', {
        method: 'POST',
        body: JSON.stringify({ token, newPassword }),
      });
      setSuccess(true);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="cp-auth-shell">
      <div className="cp-auth-card">
        <Link to="/" className="cp-brand-row" style={{ textDecoration: 'none' }}>
          <div className="cp-brand-mark">J</div>
          <span className="cp-brand-name">JobNest Employer</span>
        </Link>
        <h1 className="cp-auth-title">Set New Password</h1>

        {error && <div className="cp-alert cp-alert-error"><AlertCircle size={18} /><span>{error}</span></div>}

        {success ? (
          <div>
            <div className="cp-alert cp-alert-success"><CheckCircle2 size={18} /><span>Password updated successfully.</span></div>
            <button type="button" className="cp-btn cp-btn-primary cp-btn-full" onClick={() => navigate('/company/login')}>
              Sign In
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="cp-form-group">
              <label className="cp-label">New Password</label>
              <div className="cp-input-wrap">
                <Lock size={16} className="cp-input-icon" />
                <input type="password" className="cp-input has-icon" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
              </div>
            </div>
            <div className="cp-form-group">
              <label className="cp-label">Confirm Password</label>
              <div className="cp-input-wrap">
                <Lock size={16} className="cp-input-icon" />
                <input type="password" className="cp-input has-icon" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
              </div>
            </div>
            <button type="submit" className="cp-btn cp-btn-primary cp-btn-full">Update Password</button>
          </form>
        )}
      </div>
    </div>
  );
}
