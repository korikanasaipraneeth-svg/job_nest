import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { CheckCircle2, AlertCircle, Loader2, Mail } from 'lucide-react';
import { useCandidateAuth } from '../context/CandidateAuthContext';
import '../candidate.css';

export default function CandidateVerifyEmail() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { apiFetch, completeVerificationLogin } = useCandidateAuth();

  const token = searchParams.get('token') || '';
  const email = searchParams.get('email') || '';

  const [status, setStatus] = useState(token ? 'verifying' : 'pending');
  const [message, setMessage] = useState('');
  const [resending, setResending] = useState(false);
  const verifiedTokenRef = useRef(null);

  useEffect(() => {
    if (!token || verifiedTokenRef.current === token) return;
    verifiedTokenRef.current = token;
    let active = true;
    (async () => {
      try {
        const res = await apiFetch('/api/candidate/verify-email', {
          method: 'POST',
          body: JSON.stringify({ token }),
        });
        if (!active) return;
        completeVerificationLogin(res.token, res.candidate);
        setStatus('verified');
        setMessage('Your email has been verified! Redirecting to onboarding...');
      } catch (err) {
        if (!active) return;
        setStatus('error');
        setMessage(err.message || 'Verification link is invalid or expired.');
      }
    })();
    return () => {
      active = false;
    };
  }, [token]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleResend = async () => {
    if (!email) return;
    setResending(true);
    try {
      const res = await apiFetch('/api/candidate/resend-verification', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      if (res.verificationToken) {
        navigate(`/candidate/verify-email?token=${encodeURIComponent(res.verificationToken)}&email=${encodeURIComponent(email)}`, { replace: true });
      } else {
        setMessage(res.message);
      }
    } catch (err) {
      setMessage(err.message);
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="cp-auth-shell">
      <div className="cp-auth-card" style={{ textAlign: 'center' }}>
        <Link to="/" className="cp-brand-row" style={{ justifyContent: 'center', textDecoration: 'none' }}>
          <div className="cp-brand-mark">J</div>
          <span className="cp-brand-name">JobNest</span>
        </Link>

        {status === 'verifying' && (
          <>
            <Loader2 size={36} style={{ margin: '0 auto 16px', color: 'var(--cp-primary)' }} />
            <h1 className="cp-auth-title">Verifying your email...</h1>
            <p className="cp-auth-subtitle">Please wait a moment while we activate your account.</p>
          </>
        )}

        {status === 'verified' && (
          <>
            <CheckCircle2 size={44} style={{ margin: '0 auto 16px', color: 'var(--cp-success)' }} />
            <h1 className="cp-auth-title">Email Verified</h1>
            <p className="cp-auth-subtitle">{message}</p>
            <button type="button" className="cp-btn cp-btn-primary cp-btn-full" onClick={() => navigate('/candidate/onboarding')}>
              Continue to Onboarding
            </button>
          </>
        )}

        {(status === 'pending' || status === 'error') && (
          <>
            {status === 'error' ? (
              <AlertCircle size={40} style={{ margin: '0 auto 16px', color: 'var(--cp-error)' }} />
            ) : (
              <Mail size={40} style={{ margin: '0 auto 16px', color: 'var(--cp-primary)' }} />
            )}
            <h1 className="cp-auth-title">{status === 'error' ? 'Verification Failed' : 'Verify Your Email'}</h1>
            <p className="cp-auth-subtitle">
              {message || `Please verify ${email || 'your email address'} to access your Candidate Portal.`}
            </p>
            {email && (
              <button type="button" className="cp-btn cp-btn-primary cp-btn-full" onClick={handleResend} disabled={resending}>
                {resending ? 'Sending...' : 'Resend Verification Link'}
              </button>
            )}
            <div style={{ marginTop: 16 }}>
              <Link to="/candidate/login" style={{ fontSize: 13, color: 'var(--cp-text-muted)' }}>
                Back to Sign In
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
