import { X } from 'lucide-react';
import './ReferenceCard.css';

/**
 * Master Reference Card Component
 * Faithfully implements the JobNest Master Design Reference:
 * - Dark top image banner with optional close/action button
 * - Overlapping circular logo or profile avatar
 * - Centered status badge, Manrope title, and icon metadata
 * - Dedicated information rows with lavender icon badges
 * - Soft lavender highlighted container with white inner pill
 * - Rounded pill action buttons
 */
export default function ReferenceCard({
  bannerImage,
  bannerAlt = 'Cover banner',
  onClose,
  avatarImage,
  avatarText,
  badge,
  badgeTone = 'purple', // purple | success | warning | danger | blue
  title,
  meta = [], // [{ icon: IconComponent, text: string }]
  rows = [], // [{ icon: IconComponent, label: string, value: string, mutedWeight?: boolean }]
  highlightLabel,
  highlightBadge,
  highlightText,
  primaryAction, // { label: string, icon?: IconComponent, onClick: fn, solid?: boolean }
  secondaryAction, // { label: string, onClick: fn }
  className = '',
  children,
}) {
  const badgeClass =
    badgeTone === 'success'
      ? 'is-success'
      : badgeTone === 'warning'
      ? 'is-warning'
      : badgeTone === 'danger'
      ? 'is-danger'
      : badgeTone === 'blue'
      ? 'is-blue'
      : '';

  return (
    <article className={`jn-ref-card ${className}`}>
      <div className="jn-ref-banner">
        {bannerImage && <img src={bannerImage} alt={bannerAlt} />}
        {onClose && (
          <button
            type="button"
            className="jn-ref-close"
            onClick={onClose}
            aria-label="Close card"
          >
            <X size={16} />
          </button>
        )}
      </div>

      <div className="jn-ref-avatar-wrap">
        {avatarImage ? (
          <img src={avatarImage} alt={title || 'Avatar'} />
        ) : (
          <span className="jn-ref-avatar-initials">{avatarText || 'JN'}</span>
        )}
      </div>

      <div className="jn-ref-body">
        <div className="jn-ref-header">
          {badge && <div className={`jn-ref-badge ${badgeClass}`}>{badge}</div>}
          {title && <h3 className="jn-ref-title">{title}</h3>}
          {meta.length > 0 && (
            <div className="jn-ref-meta">
              {meta.map((m, idx) => {
                const Icon = m.icon;
                return (
                  <span key={idx} className="jn-ref-meta-item">
                    {idx > 0 && <span style={{ marginRight: 4, opacity: 0.5 }}>•</span>}
                    {Icon && <Icon size={13} />}
                    <span>{m.text}</span>
                  </span>
                );
              })}
            </div>
          )}
        </div>

        {rows.length > 0 && (
          <div className="jn-ref-rows">
            {rows.map((row, idx) => {
              const Icon = row.icon;
              return (
                <div key={idx} className="jn-ref-row">
                  {Icon && (
                    <div className="jn-ref-row-icon">
                      <Icon size={15} />
                    </div>
                  )}
                  <div>
                    <div className="jn-ref-row-label">{row.label}</div>
                    <div className={`jn-ref-row-value ${row.mutedWeight ? 'is-muted-weight' : ''}`}>
                      {row.value}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {children}

        {highlightText && (
          <div className="jn-ref-highlight">
            {highlightLabel && <div className="jn-ref-highlight-label">{highlightLabel}</div>}
            <div className="jn-ref-highlight-pill">
              {highlightBadge && <span className="jn-ref-highlight-badge">{highlightBadge}</span>}
              <span>{highlightText}</span>
            </div>
          </div>
        )}

        {(primaryAction || secondaryAction) && (
          <div className="jn-ref-actions">
            {primaryAction && (
              <button
                type="button"
                className={`jn-btn-pill-primary ${primaryAction.solid ? 'is-solid' : ''}`}
                onClick={primaryAction.onClick}
              >
                {primaryAction.icon && <primaryAction.icon size={16} />}
                <span>{primaryAction.label}</span>
              </button>
            )}
            {secondaryAction && (
              <button
                type="button"
                className="jn-btn-pill-secondary"
                onClick={secondaryAction.onClick}
              >
                {secondaryAction.label}
              </button>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
