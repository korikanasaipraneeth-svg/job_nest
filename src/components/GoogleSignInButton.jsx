import { useEffect, useRef, useState } from 'react';
import { AlertCircle, Loader2 } from 'lucide-react';

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';

function GoogleLogo() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5c-.3 1.5-1.1 2.7-2.4 3.6v3h3.8c2.2-2.1 3.6-5.1 3.6-8.7z" />
      <path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-3l-3.8-3c-1.1.7-2.5 1.2-4.2 1.2-3.2 0-5.9-2.2-6.9-5.1H1.2v3.1C3.2 21.2 7.3 24 12 24z" />
      <path fill="#FBBC05" d="M5.1 14.1c-.2-.7-.4-1.4-.4-2.1s.2-1.4.4-2.1V6.8H1.2C.4 8.4 0 10.1 0 12s.4 3.6 1.2 5.2l3.9-3.1z" />
      <path fill="#EA4335" d="M12 4.8c1.8 0 3.4.6 4.6 1.8l3.5-3.5C18 1.1 15.2 0 12 0 7.3 0 3.2 2.8 1.2 6.8l3.9 3.1c1-2.9 3.7-5.1 6.9-5.1z" />
    </svg>
  );
}

export default function GoogleSignInButton({ onCredential, label = 'Continue with Google' }) {
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const gsiMountRef = useRef(null);
  const onCredentialRef = useRef(onCredential);

  useEffect(() => {
    onCredentialRef.current = onCredential;
  });

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return;

    const initGsi = () => {
      if (!window.google?.accounts?.id || !gsiMountRef.current) return;
      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: async (response) => {
          if (!response?.credential) return;
          setNotice('');
          setBusy(true);
          try {
            await onCredentialRef.current(response.credential);
          } catch (err) {
            setNotice(err.message || 'Google sign-in failed.');
          } finally {
            setBusy(false);
          }
        },
      });
      gsiMountRef.current.innerHTML = '';
      window.google.accounts.id.renderButton(gsiMountRef.current, {
        theme: 'outline',
        size: 'large',
        shape: 'pill',
        width: 340,
        text: label.toLowerCase().includes('up') ? 'signup_with' : 'continue_with',
      });
    };

    if (window.google?.accounts?.id) {
      initGsi();
      return;
    }

    const existing = document.querySelector('script[data-google-gsi="true"]');
    if (existing) {
      existing.addEventListener('load', initGsi);
      return () => existing.removeEventListener('load', initGsi);
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.dataset.googleGsi = 'true';
    script.onload = initGsi;
    document.head.appendChild(script);
  }, [label]);

  const handleFallbackClick = () => {
    setNotice(
      'Google Sign-In is ready — add VITE_GOOGLE_CLIENT_ID and GOOGLE_CLIENT_ID in your .env file to enable live OAuth.'
    );
  };

  return (
    <div style={{ marginBottom: 16 }}>
      {GOOGLE_CLIENT_ID ? (
        <div
          ref={gsiMountRef}
          style={{
            display: 'flex',
            justifyContent: 'center',
            minHeight: 42,
            opacity: busy ? 0.6 : 1,
          }}
        />
      ) : (
        <button
          type="button"
          onClick={handleFallbackClick}
          disabled={busy}
          style={{
            width: '100%',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 10,
            padding: '10px 18px',
            borderRadius: 9999,
            border: '1px solid #DDD8EC',
            background: '#FFFFFF',
            color: '#17152B',
            fontSize: 14,
            fontWeight: 600,
            cursor: 'pointer',
            transition: 'border-color 0.15s ease, box-shadow 0.15s ease',
          }}
        >
          {busy ? <Loader2 size={16} className="cp-spin" /> : <GoogleLogo />}
          <span>{label}</span>
        </button>
      )}

      {notice && (
        <div
          role="status"
          style={{
            marginTop: 8,
            padding: '8px 12px',
            borderRadius: 10,
            background: '#F5F3FF',
            border: '1px solid #DDD6FE',
            color: '#5B21B6',
            fontSize: 12,
            display: 'flex',
            alignItems: 'flex-start',
            gap: 7,
            lineHeight: 1.45,
          }}
        >
          <AlertCircle size={14} style={{ flexShrink: 0, marginTop: 1 }} />
          <span>{notice}</span>
        </div>
      )}

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          marginTop: 16,
          color: '#8A889E',
          fontSize: 11.5,
          fontWeight: 600,
          letterSpacing: '0.04em',
        }}
      >
        <span style={{ flex: 1, height: 1, background: '#EAE8F0' }} />
        <span>OR</span>
        <span style={{ flex: 1, height: 1, background: '#EAE8F0' }} />
      </div>
    </div>
  );
}
