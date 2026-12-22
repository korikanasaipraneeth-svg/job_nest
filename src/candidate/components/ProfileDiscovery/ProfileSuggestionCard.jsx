import { useState } from 'react';
import { Briefcase, Check, Clock, ShieldCheck, UserPlus, X } from 'lucide-react';

export default function ProfileSuggestionCard({
  person,
  onConnect,
  onDismiss,
  connectLabel = 'Connect',
  connectedLabel = 'Connected',
}) {
  const [submitting, setSubmitting] = useState(false);

  const handleConnectClick = async (e) => {
    e.stopPropagation();
    if (submitting || person.connectionStatus === 'CONNECTED' || person.connectionStatus === 'PENDING') {
      return;
    }
    setSubmitting(true);
    try {
      await onConnect(person);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDismissClick = (e) => {
    e.stopPropagation();
    onDismiss(person.id);
  };

  const headlineText = person.headline || person.collegeOrCompany || 'Member';
  const mutualCount = Number(person.mutualConnections || 0);
  const mutualPreview = Array.isArray(person.mutualPreview) ? person.mutualPreview : [];

  return (
    <article className="pd-card">
      {/* Top Cover / Banner */}
      <div className="pd-cover">
        {person.coverUrl ? (
          <img
            src={person.coverUrl}
            alt={`${person.fullName} cover`}
            className="pd-cover-img"
            loading="lazy"
          />
        ) : (
          <div className="pd-cover-fallback" />
        )}
        <button
          type="button"
          className="pd-dismiss-btn"
          onClick={handleDismissClick}
          aria-label={`Dismiss ${person.fullName}`}
          title="Dismiss"
        >
          <X size={16} strokeWidth={2.2} />
        </button>
      </div>

      {/* Overlapping Circular Profile Image */}
      <div className="pd-avatar-wrap">
        {person.avatarUrl ? (
          <img
            src={person.avatarUrl}
            alt={person.fullName}
            className="pd-avatar"
            loading="lazy"
          />
        ) : (
          <div className="pd-avatar-fallback" aria-hidden="true">
            <svg viewBox="0 0 128 128" width="100%" height="100%" fill="none">
              <circle cx="64" cy="50" r="24" fill="#8292a2" />
              <path
                d="M22 114c0-23.2 18.8-40 42-40s42 16.8 42 40"
                fill="#9db0c2"
              />
            </svg>
          </div>
        )}
      </div>

      {/* Profile Info + Mutuals + Connect Button */}
      <div className="pd-body">
        <div className="pd-info">
          <div className="pd-name-row">
            <h4 className="pd-name" title={person.fullName}>
              {person.fullName}
            </h4>
            {person.verified && (
              <ShieldCheck size={16} className="pd-verified-icon" aria-label="Verified" />
            )}
          </div>
          <p className="pd-headline" title={headlineText}>
            {headlineText}
          </p>
          <div className="pd-member-badge">
            <Briefcase size={13} className="pd-member-icon" aria-hidden="true" />
            <span>{person.roleLabel || 'JobNest Member'}</span>
          </div>
        </div>

        <div className="pd-mutual">
          {mutualCount > 0 ? (
            <>
              <div className="pd-mutual-avatars" aria-hidden="true">
                {mutualPreview.length > 0 ? (
                  mutualPreview.slice(0, 2).map((m, idx) =>
                    m.avatarUrl ? (
                      <img
                        key={m.id || idx}
                        src={m.avatarUrl}
                        alt=""
                        className="pd-mutual-avatar"
                      />
                    ) : (
                      <span key={m.id || idx} className="pd-mutual-dot">
                        {(m.fullName || 'M').charAt(0).toUpperCase()}
                      </span>
                    )
                  )
                ) : (
                  <span className="pd-mutual-dot">M</span>
                )}
              </div>
              <span className="pd-mutual-text">
                {(() => {
                  const firstName = mutualPreview[0]?.fullName?.split(' ')[0];
                  if (firstName && mutualCount > 1) {
                    const others = mutualCount - 1;
                    return `${firstName} and ${others} other mutual connection${others === 1 ? '' : 's'}`;
                  }
                  if (firstName && mutualCount === 1) {
                    return `${firstName} is a mutual connection`;
                  }
                  return mutualCount === 1
                    ? '1 mutual connection'
                    : `${mutualCount} mutual connections`;
                })()}
              </span>
            </>
          ) : (
            <span className="pd-mutual-text" style={{ textAlign: 'center' }}>
              {person.collegeOrCompany || 'Suggested for you'}
            </span>
          )}
        </div>

        {person.connectionStatus === 'CONNECTED' ? (
          <button
            type="button"
            disabled
            className="pd-connect-btn pd-connect-btn--connected"
          >
            <Check size={16} strokeWidth={2.2} />
            <span>{connectedLabel}</span>
          </button>
        ) : person.connectionStatus === 'PENDING' || submitting ? (
          <button
            type="button"
            disabled
            className="pd-connect-btn pd-connect-btn--pending"
          >
            <Clock size={16} strokeWidth={2.2} />
            <span>Pending</span>
          </button>
        ) : person.connectionStatus === 'RECEIVED' || person.connectionStatus === 'INCOMING' ? (
          <button
            type="button"
            onClick={handleConnectClick}
            disabled={submitting}
            className="pd-connect-btn"
          >
            <Check size={17} strokeWidth={2.2} />
            <span>Accept</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={handleConnectClick}
            className="pd-connect-btn"
          >
            <UserPlus size={17} strokeWidth={2.2} />
            <span>{connectLabel}</span>
          </button>
        )}
      </div>
    </article>
  );
}
