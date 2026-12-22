import {
  X,
  Zap,
  Briefcase,
  Star,
  TrendingUp,
  Sparkles,
  ArrowRight,
  Clock,
} from 'lucide-react';
import building3dImg from '../assets/building-3d.jpg';

const HIGHLIGHT_ICONS = {
  briefcase: Briefcase,
  star: Star,
  trending: TrendingUp,
  sparkles: Sparkles,
};

function renderTitleWithAccent(title = '') {
  const words = String(title).trim().split(/\s+/);
  if (words.length <= 1) return title;
  const last = words.pop();
  return (
    <>
      {words.join(' ')}{' '}
      <span
        style={{
          background: 'linear-gradient(90deg, #38bdf8 0%, #818cf8 100%)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          fontStyle: 'italic',
        }}
      >
        {last}
      </span>
    </>
  );
}

export default function FlashAdCard({
  ad,
  onClose,
  onCtaClick,
  viewportMode = 'desktop',
  isPreview = false,
}) {
  if (!ad) return null;

  const isMobile = viewportMode === 'mobile';
  const isTablet = viewportMode === 'tablet';
  const companyName = ad.companyName || ad.advertiser || 'JobNest Partner';
  const highlights = Array.isArray(ad.highlights) ? ad.highlights.slice(0, 3) : [];
  const promoImage = ad.bannerImage || building3dImg;

  return (
    <div
      className="jn-flash-ad-card"
      style={{
        position: 'relative',
        width: '100%',
        maxWidth: isMobile ? 375 : isTablet ? 680 : 940,
        borderRadius: isMobile ? 18 : 24,
        background: 'linear-gradient(135deg, #061029 0%, #0a1b47 48%, #0f2f76 100%)',
        color: '#ffffff',
        padding: isMobile ? '22px 18px' : isTablet ? '28px 26px' : '34px 36px',
        boxShadow:
          '0 28px 80px rgba(3, 10, 30, 0.72), 0 0 40px rgba(37, 99, 235, 0.25), inset 0 1px 0 rgba(255, 255, 255, 0.16)',
        border: '1px solid rgba(255, 255, 255, 0.14)',
        overflow: 'hidden',
        textAlign: 'left',
      }}
    >
      {/* Subtle radial glow */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          top: -80,
          right: -60,
          width: 320,
          height: 320,
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(56, 189, 248, 0.22) 0%, transparent 70%)',
          pointerEvents: 'none',
        }}
      />

      {/* Close Button */}
      <button
        type="button"
        onClick={onClose}
        aria-label="Close advertisement"
        style={{
          position: 'absolute',
          top: isMobile ? 12 : 18,
          right: isMobile ? 12 : 18,
          zIndex: 5,
          width: 36,
          height: 36,
          borderRadius: '50%',
          background: 'rgba(255, 255, 255, 0.12)',
          border: '1px solid rgba(255, 255, 255, 0.22)',
          color: '#f8fafc',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
          transition: 'background 0.2s ease, transform 0.2s ease',
        }}
      >
        <X size={18} />
      </button>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: isMobile ? '1fr' : '1.22fr 0.95fr',
          gap: isMobile ? 20 : 28,
          alignItems: 'center',
          position: 'relative',
          zIndex: 2,
        }}
      >
        {/* Left Content Column */}
        <div>
          {/* Badge Row */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 16 }}>
            <span
              className="jn-flash-badge"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '6px 14px',
                borderRadius: 999,
                background: 'linear-gradient(90deg, #ff2e4c 0%, #ff4d79 100%)',
                color: '#ffffff',
                fontSize: 12,
                fontWeight: 800,
                letterSpacing: '0.06em',
                textTransform: 'uppercase',
                boxShadow: '0 0 18px rgba(255, 46, 76, 0.55)',
              }}
            >
              <Zap size={13} fill="#ffffff" />
              {ad.advertisementType || 'FLASH OFFER'}
            </span>

            {ad.isDemo && (
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  padding: '4px 10px',
                  borderRadius: 999,
                  background: 'rgba(255, 255, 255, 0.12)',
                  border: '1px solid rgba(255, 255, 255, 0.2)',
                  color: '#cbd5e1',
                  letterSpacing: '0.05em',
                }}
              >
                DEMO DATA
              </span>
            )}
          </div>

          {/* Company Logo + Name */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14, flexWrap: 'wrap' }}>
            {ad.companyLogo ? (
              <img
                src={ad.companyLogo}
                alt={companyName}
                style={{ width: 28, height: 28, borderRadius: 6, objectFit: 'contain', background: '#fff', padding: 2 }}
              />
            ) : (
              <div
                aria-hidden="true"
                style={{
                  width: 24,
                  height: 24,
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: 2,
                }}
              >
                <span style={{ background: '#f25022', borderRadius: 1 }} />
                <span style={{ background: '#7fba00', borderRadius: 1 }} />
                <span style={{ background: '#00a4ef', borderRadius: 1 }} />
                <span style={{ background: '#ffb900', borderRadius: 1 }} />
              </div>
            )}
            <span style={{ fontSize: 18, fontWeight: 700, color: '#ffffff' }}>{companyName}</span>
            <span style={{ color: 'rgba(255,255,255,0.35)' }}>|</span>
            <span style={{ fontSize: 13, color: '#cbd5e1', fontWeight: 500 }}>Build • Grow • Innovate</span>
          </div>

          {/* Headline */}
          <h2
            style={{
              fontSize: isMobile ? 24 : isTablet ? 28 : 34,
              fontWeight: 800,
              lineHeight: 1.15,
              margin: '0 0 12px',
              letterSpacing: '-0.02em',
              color: '#ffffff',
            }}
          >
            {renderTitleWithAccent(ad.title)}
          </h2>

          {/* Description */}
          {ad.description && (
            <p
              style={{
                fontSize: isMobile ? 14 : 15,
                lineHeight: 1.55,
                color: '#cbd5e1',
                margin: '0 0 18px',
                maxWidth: 460,
              }}
            >
              {ad.description}
            </p>
          )}

          {/* Highlights */}
          {highlights.length > 0 && (
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: 10,
                marginBottom: 22,
              }}
            >
              {highlights.map((item, idx) => {
                const IconComp = HIGHLIGHT_ICONS[item.icon] || Sparkles;
                return (
                  <div
                    key={idx}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 8,
                      padding: '8px 12px',
                      borderRadius: 12,
                      background: 'rgba(255, 255, 255, 0.07)',
                      border: '1px solid rgba(255, 255, 255, 0.14)',
                      fontSize: 12,
                      fontWeight: 600,
                      color: '#e2e8f0',
                    }}
                  >
                    <IconComp size={15} color="#38bdf8" />
                    <span>{item.text}</span>
                  </div>
                );
              })}
            </div>
          )}

          {/* CTA Button */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={onCtaClick}
              className="jn-flash-cta"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 10,
                padding: isMobile ? '12px 22px' : '14px 28px',
                borderRadius: 999,
                border: '1px solid rgba(255, 255, 255, 0.24)',
                background: 'linear-gradient(90deg, #7c3aed 0%, #2563eb 52%, #38bdf8 100%)',
                color: '#ffffff',
                fontSize: 15,
                fontWeight: 700,
                cursor: 'pointer',
                boxShadow: '0 10px 28px rgba(37, 99, 235, 0.45)',
                transition: 'transform 0.2s ease, box-shadow 0.2s ease',
              }}
            >
              <span>{ad.ctaText || 'Explore Opportunities'}</span>
              <ArrowRight size={17} />
            </button>
          </div>

          {/* Footer Note */}
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              marginTop: 16,
              fontSize: 12,
              color: '#94a3b8',
            }}
          >
            <Clock size={13} />
            <span>Limited Time Offer • Apply Soon!{isPreview ? ' (Live Preview)' : ''}</span>
          </div>
        </div>

        {/* Right Promotional Visual */}
        <div
          style={{
            position: 'relative',
            borderRadius: 18,
            overflow: 'hidden',
            border: '1px solid rgba(255, 255, 255, 0.16)',
            background: 'rgba(15, 23, 42, 0.45)',
            boxShadow: '0 18px 40px rgba(0, 0, 0, 0.4)',
            minHeight: isMobile ? 170 : 280,
          }}
        >
          <img
            src={promoImage}
            alt={ad.title}
            style={{
              width: '100%',
              height: isMobile ? 180 : 300,
              objectFit: 'cover',
              display: 'block',
            }}
          />
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: 0,
              background: 'linear-gradient(180deg, transparent 45%, rgba(6, 16, 41, 0.78) 100%)',
            }}
          />
        </div>
      </div>

      <style>{`
        @keyframes jnFlashPulse {
          0%, 100% { box-shadow: 0 0 16px rgba(255, 46, 76, 0.55); }
          50% { box-shadow: 0 0 26px rgba(255, 77, 121, 0.85); }
        }
        .jn-flash-badge {
          animation: jnFlashPulse 2.4s ease-in-out infinite;
        }
        .jn-flash-cta:hover {
          transform: translateY(-2px);
          box-shadow: 0 14px 34px rgba(56, 189, 248, 0.5);
        }
        @media (prefers-reduced-motion: reduce) {
          .jn-flash-badge { animation: none; }
          .jn-flash-cta:hover { transform: none; }
        }
      `}</style>
    </div>
  );
}
