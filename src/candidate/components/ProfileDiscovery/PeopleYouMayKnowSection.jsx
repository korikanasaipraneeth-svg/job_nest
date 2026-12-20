import { useState } from 'react';
import ProfileSuggestionCard from './ProfileSuggestionCard';
import './ProfileDiscovery.css';

export default function PeopleYouMayKnowSection({
  title = 'People you may know',
  subtitle = '',
  people = [],
  loading = false,
  onConnect,
  onDismiss,
  initialLimit = 8,
}) {
  const [showAll, setShowAll] = useState(false);

  const visiblePeople = showAll ? people : people.slice(0, initialLimit);
  const hasMore = people.length > initialLimit;

  return (
    <section className="pd-section-card" aria-label={title}>
      <div className="pd-section-header">
        <div>
          <h3 className="pd-section-title">{title}</h3>
          {subtitle ? <p className="pd-section-subtitle">{subtitle}</p> : null}
        </div>
        {hasMore && (
          <button
            type="button"
            className="pd-show-all-btn"
            onClick={() => setShowAll((prev) => !prev)}
          >
            {showAll ? 'Show less' : 'Show all'}
          </button>
        )}
      </div>

      {loading ? (
        <div className="pd-grid">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className="pd-skeleton-card" />
          ))}
        </div>
      ) : visiblePeople.length === 0 ? (
        <div className="pd-empty">
          No profile suggestions available right now.
        </div>
      ) : (
        <div className="pd-grid">
          {visiblePeople.map((person) => (
            <ProfileSuggestionCard
              key={person.id}
              person={person}
              onConnect={onConnect}
              onDismiss={onDismiss}
            />
          ))}
        </div>
      )}
    </section>
  );
}
