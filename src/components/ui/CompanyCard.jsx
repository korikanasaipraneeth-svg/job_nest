import { useState } from 'react';
import {
  BriefcaseBusiness,
  Building2,
  Check,
  ChevronRight,
  Loader2,
  Plus,
  Users,
} from 'lucide-react';
import './CompanyCard.css';

export default function CompanyCard({ company, onFollow }) {
  const [submitting, setSubmitting] = useState(false);

  const handleFollowClick = async () => {
    if (submitting || !onFollow) return;
    setSubmitting(true);
    try {
      await onFollow(company);
    } finally {
      setSubmitting(false);
    }
  };

  const initials = (company.name || 'C').slice(0, 2).toUpperCase();
  const isHiring = Number(company.openJobsCount || 0) > 0;

  return (
    <article className="jn-cc-card">
      <div className="jn-cc-decor" aria-hidden="true" />
      <Building2 size={84} className="jn-cc-decor-icon" aria-hidden="true" />

      <div className="jn-cc-content">
        <div className="jn-cc-header">
          <div className="jn-cc-brand">
            <div className="jn-cc-logo">
              {company.logoUrl ? (
                <img src={company.logoUrl} alt={`${company.name} logo`} />
              ) : (
                <span>{initials}</span>
              )}
            </div>
            <div>
              <h4 className="jn-cc-name">{company.name}</h4>
              <p className="jn-cc-industry">{company.industry || 'Technology'}</p>
            </div>
          </div>

          {isHiring && (
            <span className="jn-cc-hiring-badge">
              <span className="jn-cc-hiring-dot" aria-hidden="true" />
              <span>HIRING</span>
            </span>
          )}
        </div>

        <p className="jn-cc-desc">
          {company.description || 'Discover open roles and career opportunities at this organization.'}
        </p>

        <div className="jn-cc-stats">
          <span className="jn-cc-stat-item">
            <Users size={15} aria-hidden="true" />
            <span>{company.employees || '1,000+'} employees</span>
          </span>
          <span className="jn-cc-stat-divider" aria-hidden="true" />
          <span className="jn-cc-stat-item">
            <BriefcaseBusiness size={15} aria-hidden="true" />
            <span>{company.openJobsCount || 0} Open Jobs</span>
          </span>
        </div>
      </div>

      <button
        type="button"
        className={`jn-cc-follow-btn ${company.isFollowing ? 'is-following' : ''}`}
        disabled={submitting}
        onClick={handleFollowClick}
      >
        <span style={{ width: 16 }} aria-hidden="true" />
        <span className="jn-cc-follow-center">
          {submitting ? (
            <Loader2 size={16} className="cp-spin" />
          ) : company.isFollowing ? (
            <Check size={16} />
          ) : (
            <Plus size={16} />
          )}
          <span>
            {company.isFollowing
              ? `Following${company.followersCount ? ` (${company.followersCount})` : ''}`
              : 'Follow'}
          </span>
        </span>
        <ChevronRight size={17} aria-hidden="true" />
      </button>
    </article>
  );
}
