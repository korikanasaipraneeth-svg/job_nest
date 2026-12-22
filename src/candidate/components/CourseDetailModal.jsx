import { useEffect } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Clock,
  ExternalLink,
  Globe,
  PlayCircle,
  Sparkles,
  X,
} from 'lucide-react';

export default function CourseDetailModal({
  course,
  isEnrolled,
  onClose,
  onEnroll,
}) {
  useEffect(() => {
    if (!course) return;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [course, onClose]);

  if (!course) return null;

  const isFree = course.isFree ?? (!course.price || course.price === 0);
  const hasDiscount = !isFree && course.originalPrice && course.originalPrice > course.price;

  return (
    <div
      className="cp-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="course-detail-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="cp-course-modal">
        <button
          type="button"
          className="cp-course-modal-close"
          onClick={onClose}
          aria-label="Close course details"
        >
          <X size={18} />
        </button>

        {course.thumbnail && (
          <div className="cp-course-modal-cover-wrap">
            <img
              src={course.thumbnail}
              alt={course.title}
              className="cp-course-modal-cover"
            />
          </div>
        )}

        <div className="cp-course-modal-content">
          <div className="cp-course-type-row" style={{ marginBottom: 8 }}>
            <span className="cp-course-cat-badge" style={{ position: 'static' }}>
              {course.category}
            </span>
            <span className={`cp-badge ${course.type === 'integrated' ? 'cp-badge-primary' : 'cp-badge-neutral'}`}>
              {course.type === 'integrated' ? 'Integrated Course' : 'External Resource'}
            </span>
            {course.featured && (
              <span className="cp-course-featured-badge" style={{ position: 'static' }}>
                <Sparkles size={11} /> Featured
              </span>
            )}
          </div>

          <h2 id="course-detail-title" className="cp-course-modal-title">
            {course.title}
          </h2>

          {course.instructor && (
            <div className="cp-course-instructor" style={{ marginTop: 12 }}>
              <div className="cp-course-avatar-fallback" aria-hidden="true">
                {course.instructor.name?.charAt(0) || 'J'}
              </div>
              <div className="cp-course-instructor-meta">
                <div className="cp-course-instructor-name">{course.instructor.name}</div>
                <div className="cp-course-instructor-role">{course.instructor.designation}</div>
              </div>
            </div>
          )}

          <div className="cp-course-meta-row" style={{ marginTop: 14 }}>
            {course.level && <span className="cp-course-meta-chip">{course.level}</span>}
            {course.duration && (
              <span className="cp-course-meta-chip">
                <Clock size={12} /> {course.duration}
              </span>
            )}
            {course.language && (
              <span className="cp-course-meta-chip">
                <Globe size={12} /> {course.language}
              </span>
            )}
          </div>

          <p className="cp-course-modal-desc">
            {course.fullDescription || course.description}
          </p>

          {Array.isArray(course.objectives) && course.objectives.length > 0 && (
            <div className="cp-course-modal-section">
              <h4>What you will learn</h4>
              <ul className="cp-course-objectives-list">
                {course.objectives.map((obj) => (
                  <li key={obj}>
                    <CheckCircle2 size={15} className="cp-course-obj-icon" />
                    <span>{obj}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {Array.isArray(course.curriculum) && course.curriculum.length > 0 && (
            <div className="cp-course-modal-section">
              <h4>Course Curriculum</h4>
              <ol className="cp-course-curriculum-list">
                {course.curriculum.map((item, idx) => (
                  <li key={item}>
                    <span className="cp-course-module-num">{idx + 1}</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}

          <div className="cp-course-modal-footer">
            <div className="cp-course-price-group">
              {isFree ? (
                <span className="cp-course-price-free" style={{ fontSize: 18 }}>Free</span>
              ) : (
                <>
                  <span className="cp-course-price-paid" style={{ fontSize: 20 }}>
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

            {course.type === 'external' ? (
              <a
                href={course.url}
                target="_blank"
                rel="noopener noreferrer"
                className="cp-btn cp-btn-primary"
              >
                <span>Open External Resource</span>
                <ExternalLink size={15} />
              </a>
            ) : (
              <button
                type="button"
                className="cp-btn cp-btn-primary"
                onClick={() => onEnroll(course.id)}
              >
                {isEnrolled ? <PlayCircle size={16} /> : <BookOpen size={16} />}
                <span>{isEnrolled ? 'Continue Learning' : 'Start Learning'}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
