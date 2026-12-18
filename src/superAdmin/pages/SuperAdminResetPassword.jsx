import { useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Lock, CheckCircle2, AlertCircle } from 'lucide-react';
import { useSuperAdminAuth } from '../context/SuperAdminAuthContext';
import '../../candidate/candidate.css';

export default function SuperAdminResetPassword() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { apiFetch } = useSuperAdminAuth();
  const token = searchParams.get('token') || '';
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (newPassword.length < 8) return setError('Password must be at least 8 characters.');
    try {
      await apiFetch('/api/super-admin/reset-password', {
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
        <h1 className="cp-auth-title">Reset Admin Password</h1>
        {error && <div className="cp-alert cp-alert-error"><AlertCircle size={18} /><span>{error}</span></div>}
        {success ? (
          <div>
            <div className="cp-alert cp-alert-success"><CheckCircle2 size={18} /><span>Password updated successfully.</span></div>
            <button type="button" className="cp-btn cp-btn-primary cp-btn-full" onClick={() => navigate('/super-admin/login')}>Sign In</button>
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
            <button type="submit" className="cp-btn cp-btn-primary cp-btn-full">Update Password</button>
          </form>
        )}
      </div>
    </div>
  );
}
