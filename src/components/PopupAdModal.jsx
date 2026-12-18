import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { X, GraduationCap, Users, Sparkles } from 'lucide-react';

export default function PopupAdModal() {
  const [ad, setAd] = useState(null);
  const [visible, setVisible] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    let timer;
    fetch('/api/advertisements/popup')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        const activeAd = data?.ad;
        if (!activeAd) return;
        const dismissedKey = `jobnest_popup_dismissed_${activeAd.id}`;
        if (sessionStorage.getItem(dismissedKey)) return;

        setAd(activeAd);
        timer = setTimeout(() => {
          setVisible(true);
          fetch(`/api/advertisements/${activeAd.id}/impression`, { method: 'POST' }).catch(() => {});
        }, 900);
      })
      .catch(() => {});

    return () => {
      if (timer) clearTimeout(timer);
    };
  }, []);

  if (!ad || !visible) return null;

  const handleClose = () => {
    sessionStorage.setItem(`jobnest_popup_dismissed_${ad.id}`, '1');
    setVisible(false);
  };

  const handleCtaClick = () => {
    sessionStorage.setItem(`jobnest_popup_dismissed_${ad.id}`, '1');
    fetch(`/api/advertisements/${ad.id}/click`, { method: 'POST' }).catch(() => {});
    setVisible(false);

    if (ad.ctaUrl) {
      if (/^https?:\/\//i.test(ad.ctaUrl)) {
        window.open(ad.ctaUrl, '_blank', 'noopener,noreferrer');
      } else {
        navigate(ad.ctaUrl);
      }
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={ad.title}
      onClick={handleClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        background: 'rgba(15, 23, 42, 0.72)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          position: 'relative',
          width: '100%',
          maxWidth: 520,
          borderRadius: 18,
          background: 'linear-gradient(180deg, #070709 0%, #140406 58%, #8b0000 100%)',
          color: '#ffffff',
          padding: '32px 28px 26px',
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.6)',
          textAlign: 'center',
          border: '1px solid rgba(255, 255, 255, 0.12)',
        }}
      >
        <button
          type="button"
          onClick={handleClose}
          aria-label="Close advertisement"
          style={{
            position: 'absolute',
            top: 14,
            right: 14,
            background: 'rgba(255, 255, 255, 0.1)',
            border: 'none',
            borderRadius: '50%',
            width: 32,
            height: 32,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#e2e8f0',
            cursor: 'pointer',
          }}
        >
          <X size={18} />
        </button>

        {/* Advertiser / Sponsor Header */}
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            fontSize: 15,
            fontWeight: 700,
            letterSpacing: '0.03em',
            color: '#f8fafc',
            marginBottom: 14,
          }}
        >
          <Sparkles size={16} color="#f43f5e" />
          <span>{ad.advertiser}</span>
        </div>

        {/* Subtitle */}
        {ad.subtitle && (
          <div
            style={{
              fontSize: 12,
              fontWeight: 600,
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              color: '#cbd5e1',
              marginBottom: 6,
            }}
          >
            {ad.subtitle}
          </div>
        )}

        {/* Main Title */}
        <h2
          style={{
            fontSize: 28,
            fontWeight: 800,
            lineHeight: 1.15,
            margin: '0 0 18px',
            letterSpacing: '-0.01em',
            color: '#ffffff',
          }}
        >
          {ad.title}
        </h2>

        {/* Highlight / Prize Box */}
        {ad.highlightText && (
          <div
            style={{
              display: 'inline-block',
              border: '1px solid rgba(244, 63, 94, 0.65)',
              background: 'rgba(0, 0, 0, 0.35)',
              borderRadius: 10,
              padding: '10px 20px',
              marginBottom: 22,
              fontSize: 18,
              fontWeight: 800,
              color: '#ff2e4c',
              letterSpacing: '0.02em',
            }}
          >
            {ad.highlightText}
          </div>
        )}

        {/* Two-Column Details */}
        {(ad.detailLeft || ad.detailRight) && (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: ad.detailLeft && ad.detailRight ? '1fr 1fr' : '1fr',
              gap: 16,
              alignItems: 'center',
              marginBottom: 24,
              padding: '0 8px',
            }}
          >
            {ad.detailLeft && (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
                <GraduationCap size={24} color="#ef4444" />
                <span style={{ fontSize: 12, color: '#e2e8f0', lineHeight: 1.4 }}>{ad.detailLeft}</span>
              </div>
            )}
            {ad.detailRight && (
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 6,
                  borderLeft: ad.detailLeft ? '1px solid rgba(255, 255, 255, 0.18)' : 'none',
                  paddingLeft: ad.detailLeft ? 12 : 0,
                }}
              >
                <Users size={24} color="#ef4444" />
                <span style={{ fontSize: 12, color: '#e2e8f0', lineHeight: 1.4 }}>{ad.detailRight}</span>
              </div>
            )}
          </div>
        )}

        {/* CTA Button */}
        <button
          type="button"
          onClick={handleCtaClick}
          style={{
            width: '100%',
            padding: '13px 24px',
            borderRadius: 999,
            border: 'none',
            background: 'linear-gradient(90deg, #ff2e4c 0%, #f43f5e 100%)',
            color: '#ffffff',
            fontSize: 15,
            fontWeight: 700,
            cursor: 'pointer',
            boxShadow: '0 8px 24px rgba(244, 63, 94, 0.45)',
          }}
        >
          {ad.ctaText || 'Register Now'}
        </button>

        {/* Deadline Footer */}
        {ad.deadlineText && (
          <div style={{ marginTop: 12, fontSize: 11, color: '#f1f5f9', opacity: 0.9 }}>
            {ad.deadlineText}
          </div>
        )}
      </div>
    </div>
  );
}
