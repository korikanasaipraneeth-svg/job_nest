import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import FlashAdCard from './FlashAdCard';

function getVisitorId() {
  let vid = localStorage.getItem('jobnest_visitor_id');
  if (!vid) {
    vid = `v-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    localStorage.setItem('jobnest_visitor_id', vid);
  }
  return vid;
}

function shouldShowAd(ad) {
  const freq = ad.displayFrequency || 'once_per_session';
  const id = ad.id;
  if (freq === 'once_per_session') {
    return !sessionStorage.getItem(`jn_ad_dismissed_${id}`);
  }
  if (freq === 'once_per_day') {
    const today = new Date().toISOString().slice(0, 10);
    return localStorage.getItem(`jn_ad_day_${id}`) !== today;
  }
  if (freq === 'custom') {
    const count = Number(localStorage.getItem(`jn_ad_count_${id}`) || 0);
    return count < (ad.maxDisplayCount || 1);
  }
  return true; // every_visit
}

function markAdShown(ad) {
  const freq = ad.displayFrequency || 'once_per_session';
  const id = ad.id;
  if (freq === 'once_per_session') {
    sessionStorage.setItem(`jn_ad_dismissed_${id}`, '1');
  } else if (freq === 'once_per_day') {
    const today = new Date().toISOString().slice(0, 10);
    localStorage.setItem(`jn_ad_day_${id}`, today);
  } else if (freq === 'custom') {
    const count = Number(localStorage.getItem(`jn_ad_count_${id}`) || 0);
    localStorage.setItem(`jn_ad_count_${id}`, String(count + 1));
  }
}

export default function PopupAdModal({ placement = 'Landing Page Flash Popup' }) {
  const [ad, setAd] = useState(null);
  const [visible, setVisible] = useState(false);
  const [viewportMode, setViewportMode] = useState('desktop');
  const navigate = useNavigate();

  useEffect(() => {
    const updateViewport = () => {
      const w = window.innerWidth;
      if (w < 640) setViewportMode('mobile');
      else if (w < 1024) setViewportMode('tablet');
      else setViewportMode('desktop');
    };
    updateViewport();
    window.addEventListener('resize', updateViewport);
    return () => window.removeEventListener('resize', updateViewport);
  }, []);

  useEffect(() => {
    let timer;
    let cancelled = false;

    fetch(`/api/advertisements/eligible?placement=${encodeURIComponent(placement)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled) return;
        const activeAd = data?.ad;
        if (!activeAd || !shouldShowAd(activeAd)) return;

        const delay = Number(data?.settings?.popupDelayMs ?? 700);
        setAd(activeAd);
        timer = setTimeout(() => {
          if (cancelled) return;
          setVisible(true);
          fetch(`/api/advertisements/${activeAd.id}/impression`, { method: 'POST' }).catch(() => {});
        }, delay);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [placement]);

  if (!ad || !visible) return null;

  const handleClose = () => {
    markAdShown(ad);
    setVisible(false);
  };

  const handleCtaClick = () => {
    markAdShown(ad);
    const visitorId = getVisitorId();
    fetch(`/api/advertisements/${ad.id}/click`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ visitorId }),
    }).catch(() => {});
    setVisible(false);

    const targetUrl = ad.destinationUrl || ad.ctaUrl;
    if (targetUrl) {
      if (/^https?:\/\//i.test(targetUrl)) {
        window.open(targetUrl, '_blank', 'noopener,noreferrer');
      } else {
        navigate(targetUrl);
      }
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={ad.title}
      onClick={handleClose}
      className="jn-flash-overlay"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        background: 'rgba(6, 12, 28, 0.76)',
        backdropFilter: 'blur(6px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: viewportMode === 'mobile' ? 12 : 24,
        overflowY: 'auto',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="jn-flash-modal-enter"
        style={{ width: '100%', display: 'flex', justifyContent: 'center' }}
      >
        <FlashAdCard
          ad={ad}
          onClose={handleClose}
          onCtaClick={handleCtaClick}
          viewportMode={viewportMode}
        />
      </div>

      <style>{`
        @keyframes jnFlashEnter {
          from { opacity: 0; transform: scale(0.94) translateY(12px); }
          to { opacity: 1; transform: scale(1) translateY(0); }
        }
        .jn-flash-modal-enter {
          animation: jnFlashEnter 0.32s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        @media (prefers-reduced-motion: reduce) {
          .jn-flash-modal-enter { animation: none; }
        }
      `}</style>
    </div>
  );
}
