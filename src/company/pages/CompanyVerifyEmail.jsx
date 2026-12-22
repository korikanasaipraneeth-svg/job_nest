import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { useCompanyAuth } from '../context/CompanyAuthContext';
import '../../candidate/candidate.css';

export default function CompanyVerifyEmail() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { apiFetch, completeVerificationLogin } = useCompanyAuth();
  const token = searchParams.get('token') || '';

  const [status, setStatus] = useState(token ? 'verifying' : 'error');
  const [message, setMessage] = useState('');
  const verifiedTokenRef = useRef(null);

  useEffect(() => {
    if (!token || verifiedTokenRef.current === token) return;
    verifiedTokenRef.current = token;
    let active = true;
    (async () => {
      try {
        const res = await apiFetch('/api/company/verify-email', {
          method: 'POST',
          body: JSON.stringify({ token }),
        });
        if (!active) return;
        completeVerificationLogin(res.token, res.user, res.company);
        setStatus('verified');
      } catch (err) {
        if (!active) return;
        setStatus('error');
        setMessage(err.message || 'Verification failed.');
      }
    })();
    return () => {
      active = false;
    };
  }, [token]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="cp-auth-shell">
      <div className="cp-auth-card" style={{ textAlign: 'center' }}>
        <Link to="/" className="cp-brand-row" style={{ justifyContent: 'center', textDecoration: 'none' }}>
          <div className="cp-brand-mark">J</div>
          <span className="cp-brand-name">JobNest Employer</span>
        </Link>

        {status === 'verifying' && (
          <>
            <Loader2 size={36} style={{ margin: '0 auto 16px', color: 'var(--cp-primary)' }} />
            <h1 className="cp-auth-title">Verifying Company Email...</h1>
          </>
        )}

        {status === 'verified' && (
          <>
            <CheckCircle2 size={44} style={{ margin: '0 auto 16px', color: 'var(--cp-success)' }} />
            <h1 className="cp-auth-title">Email Verified</h1>
            <p className="cp-auth-subtitle">Your employer account is active. Let&apos;s complete your company setup.</p>
            <button type="button" className="cp-btn cp-btn-primary cp-btn-full" onClick={() => navigate('/company/setup')}>
              Continue to Company Setup
            </button>
          </>
        )}

        {status === 'error' && (
          <>
            <AlertCircle size={40} style={{ margin: '0 auto 16px', color: 'var(--cp-error)' }} />
            <h1 className="cp-auth-title">Verification Failed</h1>
            <p className="cp-auth-subtitle">{message || 'Invalid or expired verification link.'}</p>
            {searchParams.get('email') && (
              <button
                type="button"
                className="cp-btn cp-btn-secondary cp-btn-full"
                style={{ marginBottom: 10 }}
                onClick={async () => {
                  try {
                    const res = await apiFetch('/api/company/resend-verification', {
                      method: 'POST',
                      body: JSON.stringify({ email: searchParams.get('email') }),
                    });
                    if (res.verificationToken) {
                      navigate(`/company/verify-email?token=${encodeURIComponent(res.verificationToken)}&email=${encodeURIComponent(searchParams.get('email'))}`, { replace: true });
                    } else {
                      setMessage(res.message || 'Verification email sent.');
                    }
                  } catch (err) {
                    setMessage(err?.message || 'Failed to resend verification email.');
                  }
                }}
              >
                Resend Verification Email
              </button>
            )}
            <Link to="/company/login" className="cp-btn cp-btn-primary cp-btn-full">Back to Sign In</Link>
          </>
        )}
      </div>
    </div>
  );
}
