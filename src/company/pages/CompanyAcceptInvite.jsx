import { useEffect, useState } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';

export default function CompanyAcceptInvite() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const token = params.get('token') || '';

  const [info, setInfo] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!token) {
      setError('Missing invitation token.');
      setLoading(false);
      return;
    }
    fetch(`/api/company/team/invite-info?token=${encodeURIComponent(token)}`)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Invalid invitation.');
        setInfo(data);
        setFullName(data.fullName || '');
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [token]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const res = await fetch('/api/company/team/accept-invite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, fullName, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to accept invitation.');
      setDone(true);
      setTimeout(() => navigate('/company/login'), 2000);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="cp-root" style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20, background: 'var(--cp-bg)' }}>
      <div className="cp-card" style={{ maxWidth: 440, width: '100%' }}>
        <h1 style={{ fontSize: 20, fontWeight: 700, marginBottom: 8 }}>Accept Team Invitation</h1>
        {loading ? (
          <p style={{ fontSize: 14, color: 'var(--cp-text-muted)' }}>Validating invitation...</p>
        ) : done ? (
          <div style={{ color: '#166534', fontSize: 14 }}>
            Account created! Redirecting you to Employer Login...
          </div>
        ) : error ? (
          <div>
            <p style={{ color: '#DC2626', fontSize: 14, marginBottom: 16 }}>{error}</p>
            <Link to="/company/login" className="cp-btn cp-btn-secondary">Go to Employer Login</Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <p style={{ fontSize: 14, color: 'var(--cp-text-muted)' }}>
              You are joining <strong>{info.companyName}</strong> as <strong>{info.role}</strong> ({info.email}).
            </p>
            <div>
              <label className="cp-label">Full Name</label>
              <input className="cp-input" required value={fullName} onChange={(e) => setFullName(e.target.value)} />
            </div>
            <div>
              <label className="cp-label">Create Password (min 8 chars)</label>
              <input type="password" className="cp-input" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>
            <button type="submit" className="cp-btn cp-btn-primary" disabled={submitting}>
              {submitting ? 'Activating Account...' : 'Accept & Create Account'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
