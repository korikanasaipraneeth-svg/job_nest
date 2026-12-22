import { useState } from 'react';
import {
  Bookmark,
  BookOpen,
  Clock,
  ExternalLink,
  Globe,
  PlayCircle,
  Sparkles,
  Star,
} from 'lucide-react';

const CATEGORY_GRADIENTS = {
  'Frontend Development': ['#4338CA', '#6366F1'],
  'Full Stack Development': ['#3730A3', '#7C3AED'],
  'Data Analytics': ['#0F766E', '#0EA5E9'],
  'Backend Development': ['#1E293B', '#4338CA'],
  'Cloud Computing': ['#0369A1', '#38BDF8'],
  'UI/UX Design': ['#9333EA', '#EC4899'],
  Cybersecurity: ['#0F172A', '#16A34A'],
  'Artificial Intelligence': ['#4F46E5', '#A855F7'],
};

function buildCategoryFallbackSvg(category = 'Learning') {
  const [c1, c2] = CATEGORY_GRADIENTS[category] || ['#4338CA', '#6D28D9'];
  const safeLabel = String(category).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="450" viewBox="0 0 800 450">
    <defs>
      <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${c1}" />
        <stop offset="100%" stop-color="${c2}" />
      </linearGradient>
    </defs>
    <rect width="800" height="450" fill="url(#g)" />
    <circle cx="680" cy="90" r="140" fill="rgba(255,255,255,0.08)" />
    <circle cx="120" cy="380" r="110" fill="rgba(255,255,255,0.06)" />
    <rect x="48" y="320" width="72" height="6" rx="3" fill="rgba(255,255,255,0.6)" />
    <text x="48" y="368" fill="#FFFFFF" font-family="Inter, system-ui, sans-serif" font-size="28" font-weight="700">${safeLabel}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function CourseCardSkeleton() {
  return (
    <div className="cp-course-card cp-course-skeleton" aria-hidden="true">
      <div className="cp-course-thumb-wrap cp-skeleton-box" />
      <div className="cp-course-body">
        <div className="cp-skeleton-line" style={{ width: '40%', height: 14 }} />
        <div className="cp-skeleton-line" style={{ width: '90%', height: 20, marginTop: 10 }} />
        <div className="cp-skeleton-line" style={{ width: '70%', height: 20, marginTop: 6 }} />
        <div className="cp-skeleton-line" style={{ width: '100%', height: 14, marginTop: 14 }} />
        <div className="cp-skeleton-line" style={{ width: '80%', height: 14, marginTop: 6 }} />
        <div className="cp-course-footer" style={{ marginTop: 20 }}>
          <div className="cp-skeleton-line" style={{ width: '35%', height: 20 }} />
          <div className="cp-skeleton-line" style={{ width: '100%', height: 38, marginTop: 12, borderRadius: 10 }} />
        </div>
      </div>
    </div>
  );
}

export default function CourseCard({
  course,
  isBookmarked,
  isEnrolled,
  onToggleBookmark,
  onOpenDetail,
}) {
  const [imgError, setImgError] = useState(false);
  const [avatarError, setAvatarError] = useState(false);

  const fallbackSrc = buildCategoryFallbackSvg(course.category);
  const imageSrc = !imgError && course.thumbnail ? course.thumbnail : fallbackSrc;

  const isFree = course.isFree ?? (!course.price || course.price === 0);
  const hasDiscount = !isFree && course.originalPrice && course.originalPrice > course.price;

  const renderPrimaryAction = () => {
    if (course.type === 'external') {
      return (
        <a
          href={course.url}
          target="_blank"
          rel="noopener noreferrer"
          className="cp-btn cp-btn-secondary cp-course-action-btn"
          aria-label={`Open external resource: ${course.title}`}
        >
          <span>Open External Resource</span>
          <ExternalLink size={15} />
        </a>
      );
    }

    if (isEnrolled) {
      return (
        <button
          type="button"
          className="cp-btn cp-btn-primary cp-course-action-btn"
          onClick={() => onOpenDetail(course)}
        >
          <PlayCircle size={15} />
          <span>Continue Learning</span>
        </button>
      );
    }

    return (
      <button
        type="button"
        className="cp-btn cp-btn-primary cp-course-action-btn"
        onClick={() => onOpenDetail(course)}
      >
        <BookOpen size={15} />
        <span>Start Learning</span>
      </button>
    );
  };

  return (
    <article className="cp-course-card">
      <div className="cp-course-thumb-wrap">
        <img
          src={imageSrc}
          alt={`${course.title} — ${course.category} course`}
          className="cp-course-thumb"
          loading="lazy"
          onError={() => setImgError(true)}
        />
        <div className="cp-course-thumb-overlay" />

        <div className="cp-course-badges-top">
          <span className="cp-course-cat-badge">{course.category}</span>
          {course.featured && (
            <span className="cp-course-featured-badge">
              <Sparkles size={11} />
              Featured
            </span>
          )}
        </div>

        <button
          type="button"
          className={`cp-course-bookmark-btn ${isBookmarked ? 'is-active' : ''}`}
          onClick={() => onToggleBookmark(course.id)}
          aria-label={isBookmarked ? `Remove ${course.title} from bookmarks` : `Bookmark ${course.title}`}
          aria-pressed={isBookmarked}
        >
          <Bookmark size={16} fill={isBookmarked ? 'currentColor' : 'none'} />
        </button>
      </div>

      <div className="cp-course-body">
        <div className="cp-course-type-row">
          <span className={`cp-badge ${course.type === 'integrated' ? 'cp-badge-primary' : 'cp-badge-neutral'}`}>
            {course.type === 'integrated' ? 'Integrated Course' : 'External Resource'}
          </span>
          {typeof course.rating === 'number' && (
            <span className="cp-course-rating" aria-label={`Rated ${course.rating} out of 5`}>
              <Star size={13} fill="#F59E0B" color="#F59E0B" />
              <span>{course.rating.toFixed(1)}</span>
            </span>
          )}
        </div>

        <h3 className="cp-course-title">
          <button
            type="button"
            className="cp-course-title-btn"
            onClick={() => onOpenDetail(course)}
          >
            {course.title}
          </button>
        </h3>

        {course.instructor && (
          <div className="cp-course-instructor">
            {course.instructor.avatar && !avatarError ? (
              <img
                src={course.instructor.avatar}
                alt={course.instructor.name}
                className="cp-course-avatar"
                loading="lazy"
                onError={() => setAvatarError(true)}
              />
            ) : (
              <div className="cp-course-avatar-fallback" aria-hidden="true">
                {course.instructor.name?.charAt(0) || 'J'}
              </div>
            )}
            <div className="cp-course-instructor-meta">
              <div className="cp-course-instructor-name">{course.instructor.name}</div>
              <div className="cp-course-instructor-role">{course.instructor.designation}</div>
            </div>
          </div>
        )}

        <p className="cp-course-desc">{course.description}</p>

        <div className="cp-course-meta-row">
          {course.level && <span className="cp-course-meta-chip">{course.level}</span>}
          {course.duration && (
            <span className="cp-course-meta-chip">
              <Clock size={12} />
              {course.duration}
            </span>
          )}
          {course.language && (
            <span className="cp-course-meta-chip">
              <Globe size={12} />
              {course.language}
            </span>
          )}
        </div>

        <div className="cp-course-footer">
          <div className="cp-course-pricing-row">
            <div className="cp-course-price-group">
              {isFree ? (
                <span className="cp-course-price-free">Free</span>
              ) : (
                <>
                  <span className="cp-course-price-paid">
                    {course.currency || '₹'}
                    {course.price}
                  </span>
                  {hasDiscount && (
                    <span className="cp-course-price-orig">
                      {course.currency || '₹'}
                      {course.originalPrice}
                    </span>
                  )}
                </>
              )}
            </div>
            <button
              type="button"
              className="cp-course-view-link"
              onClick={() => onOpenDetail(course)}
            >
              View Course
            </button>
          </div>

          {renderPrimaryAction()}
        </div>
      </div>
    </article>
  );
}
