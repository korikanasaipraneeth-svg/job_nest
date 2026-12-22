import { useCallback, useEffect, useMemo, useState } from 'react';
import { BookOpen, RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { useCandidateAuth } from '../context/CandidateAuthContext';
import CourseCard, { CourseCardSkeleton } from '../components/CourseCard';
import CourseDetailModal from '../components/CourseDetailModal';

const COURSE_ENRICHMENTS = {
  'course-1': {
    category: 'Frontend Development',
    featured: true,
    thumbnail:
      'https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=900&q=80',
    instructor: {
      name: 'Rohan Kulkarni',
      designation: 'Staff Frontend Architect, JobNest Learning',
    },
    description:
      'Master component architecture, rendering performance, state isolation, and scalable design systems for modern web apps.',
    fullDescription:
      'Deep-dive into real-world frontend system design: micro-frontends, bundle splitting, core web vitals optimization, caching strategies, and accessible UI architecture.',
    language: 'English (US)',
    isFree: true,
    objectives: [
      'Architect scalable React applications with predictable state boundaries',
      'Diagnose and eliminate layout shifts, re-renders, and bundle bottlenecks',
      'Design resilient API caching and optimistic UI patterns',
    ],
    curriculum: [
      'Rendering Architectures & Critical Path',
      'State Management & Data Fetching',
      'Performance Profiling & Core Web Vitals',
      'Design Systems & Accessibility at Scale',
    ],
  },
  'course-2': {
    category: 'Data Analytics',
    featured: false,
    thumbnail:
      'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=900&q=80',
    instructor: {
      name: 'Meera Nair',
      designation: 'Lead Data Scientist, JobNest Learning',
    },
    description:
      'Learn relational modeling, window functions, funnel queries, and cohort analysis to turn raw product events into decisions.',
    fullDescription:
      'Build a strong foundation in analytical SQL and dimensional data modeling. Write clean, performant queries for retention, attribution, and executive dashboards.',
    language: 'English (US)',
    isFree: true,
    objectives: [
      'Design star-schema and event-driven data models',
      'Write advanced SQL using CTEs and window functions',
      'Build product funnel, retention, and cohort metrics',
    ],
    curriculum: [
      'Relational & Dimensional Modeling',
      'Aggregations, Joins & CTEs',
      'Window Functions for Product Analytics',
      'Cohort & Retention Case Study',
    ],
  },
  'course-3': {
    category: 'Full Stack Development',
    featured: false,
    thumbnail:
      'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=900&q=80',
    instructor: {
      name: 'Coursera Engineering',
      designation: 'External Partner Curriculum',
    },
    description:
      'End-to-end TypeScript with Node.js, REST APIs, type-safe database access, and production deployment workflows.',
    fullDescription:
      'A comprehensive external specialization covering TypeScript fundamentals, Node.js backend services, authentication, and full-stack integration.',
    language: 'English (US)',
    isFree: false,
    price: 1999,
    originalPrice: 3499,
    currency: '₹',
    objectives: [
      'Build type-safe REST APIs with Node.js and TypeScript',
      'Share validation schemas between frontend and backend',
      'Deploy production-ready full-stack services',
    ],
    curriculum: [
      'TypeScript Type System & Generics',
      'Node.js & Express Architecture',
      'Database Integration & Auth',
      'Testing & Production Deployment',
    ],
  },
};

function enrichCourse(course) {
  const extra = COURSE_ENRICHMENTS[course.id] || {};
  return {
    ...course,
    category: course.category || extra.category || (course.skills?.[0] ? `${course.skills[0]} & Engineering` : 'Career Skills'),
    featured: course.featured ?? extra.featured ?? false,
    thumbnail: course.thumbnail || extra.thumbnail || '',
    instructor: course.instructor || extra.instructor || {
      name: course.provider || 'JobNest Learning',
      designation: course.type === 'integrated' ? 'Integrated Curriculum' : 'External Partner',
    },
    description:
      course.description ||
      extra.description ||
      `Curated ${course.level || 'all-level'} learning resource covering ${(course.skills || []).join(', ') || 'core career skills'}.`,
    fullDescription: course.fullDescription || extra.fullDescription,
    language: course.language || extra.language || 'English (US)',
    isFree: course.isFree ?? extra.isFree ?? course.type === 'integrated',
    price: course.price ?? extra.price,
    originalPrice: course.originalPrice ?? extra.originalPrice,
    currency: course.currency || extra.currency || '₹',
    objectives: course.objectives || extra.objectives,
    curriculum: course.curriculum || extra.curriculum,
  };
}

export default function CareerDevelopment() {
  const { apiFetch } = useCandidateAuth();
  const [data, setData] = useState({ courses: [], salaryInsights: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedDifficulty, setSelectedDifficulty] = useState('All');
  const [onlyFree, setOnlyFree] = useState(false);

  const [bookmarks, setBookmarks] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('jobnest_course_bookmarks') || '[]');
    } catch {
      return [];
    }
  });

  const [enrolledIds, setEnrolledIds] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('jobnest_course_enrolled') || '[]');
    } catch {
      return [];
    }
  });

  const [activeCourse, setActiveCourse] = useState(null);

  const loadCareerData = useCallback(() => {
    setLoading(true);
    setError('');
    apiFetch('/api/candidate/career')
      .then((res) => {
        setData({
          courses: Array.isArray(res?.courses) ? res.courses : [],
          salaryInsights: Array.isArray(res?.salaryInsights) ? res.salaryInsights : [],
        });
      })
      .catch((err) => {
        setError(err?.message || 'Unable to load recommended courses right now.');
      })
      .finally(() => {
        setLoading(false);
      });
  }, [apiFetch]);

  useEffect(() => {
    loadCareerData();
  }, [loadCareerData]);

  const enrichedCourses = useMemo(
    () => data.courses.map(enrichCourse),
    [data.courses],
  );

  const categories = useMemo(() => {
    const set = new Set(enrichedCourses.map((c) => c.category).filter(Boolean));
    return ['All', ...Array.from(set)];
  }, [enrichedCourses]);

  const difficulties = useMemo(() => {
    const set = new Set(enrichedCourses.map((c) => c.level).filter(Boolean));
    return ['All', ...Array.from(set)];
  }, [enrichedCourses]);

  const filteredCourses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return enrichedCourses.filter((c) => {
      if (onlyFree && !c.isFree) return false;
      if (selectedCategory !== 'All' && c.category !== selectedCategory) return false;
      if (selectedDifficulty !== 'All' && c.level !== selectedDifficulty) return false;
      if (q) {
        const hay = `${c.title} ${c.category} ${c.description} ${(c.skills || []).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [enrichedCourses, onlyFree, selectedCategory, selectedDifficulty, searchQuery]);

  const toggleBookmark = (courseId) => {
    setBookmarks((prev) => {
      const next = prev.includes(courseId)
        ? prev.filter((id) => id !== courseId)
        : [...prev, courseId];
      try {
        localStorage.setItem('jobnest_course_bookmarks', JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  };

  const handleEnroll = (courseId) => {
    setEnrolledIds((prev) => {
      if (prev.includes(courseId)) return prev;
      const next = [...prev, courseId];
      try {
        localStorage.setItem('jobnest_course_enrolled', JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  };

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedCategory('All');
    setSelectedDifficulty('All');
    setOnlyFree(false);
  };

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    selectedCategory !== 'All' ||
    selectedDifficulty !== 'All' ||
    onlyFree;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <section className="cp-card cp-courses-section" aria-labelledby="recommended-courses-heading">
        <div className="cp-courses-header">
          <div>
            <h1 id="recommended-courses-heading" className="cp-courses-heading">
              Recommended Courses &amp; Resources
            </h1>
            <p className="cp-courses-subtitle">
              Discover curated learning resources selected to strengthen your skills and accelerate your career.
            </p>
          </div>

          <label className="cp-free-toggle">
            <input
              type="checkbox"
              checked={onlyFree}
              onChange={(e) => setOnlyFree(e.target.checked)}
            />
            <span className="cp-free-toggle-track" aria-hidden="true">
              <span className="cp-free-toggle-thumb" />
            </span>
            <span className="cp-free-toggle-label">Show Only Free Courses</span>
          </label>
        </div>

        <div className="cp-courses-toolbar">
          <div className="cp-courses-search-wrap">
            <Search size={15} className="cp-courses-search-icon" aria-hidden="true" />
            <input
              type="search"
              className="cp-courses-search-input"
              placeholder="Search courses, skills, or topics..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search courses"
            />
          </div>

          <div className="cp-courses-filters">
            <div className="cp-courses-select-wrap">
              <SlidersHorizontal size={14} aria-hidden="true" />
              <select
                className="cp-courses-select"
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                aria-label="Filter by category"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat === 'All' ? 'All Categories' : cat}
                  </option>
                ))}
              </select>
            </div>

            <select
              className="cp-courses-select"
              value={selectedDifficulty}
              onChange={(e) => setSelectedDifficulty(e.target.value)}
              aria-label="Filter by difficulty"
            >
              {difficulties.map((lvl) => (
                <option key={lvl} value={lvl}>
                  {lvl === 'All' ? 'All Levels' : lvl}
                </option>
              ))}
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                className="cp-btn cp-btn-secondary cp-btn-sm"
                onClick={clearFilters}
              >
                Clear Filters
              </button>
            )}
          </div>
        </div>

        {loading ? (
          <div className="cp-courses-grid">
            <CourseCardSkeleton />
            <CourseCardSkeleton />
            <CourseCardSkeleton />
          </div>
        ) : error ? (
          <div className="cp-courses-state-box" role="alert">
            <p className="cp-courses-state-title">Something went wrong</p>
            <p className="cp-courses-state-desc">{error}</p>
            <button type="button" className="cp-btn cp-btn-primary cp-btn-sm" onClick={loadCareerData}>
              <RotateCcw size={14} /> Retry
            </button>
          </div>
        ) : filteredCourses.length === 0 ? (
          <div className="cp-courses-state-box">
            <div className="cp-courses-empty-icon" aria-hidden="true">
              <BookOpen size={24} />
            </div>
            <p className="cp-courses-state-title">No courses match your filters.</p>
            <p className="cp-courses-state-desc">
              Try adjusting your search or clearing active filters to see all recommended courses.
            </p>
            {hasActiveFilters && (
              <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={clearFilters}>
                Clear Filters
              </button>
            )}
          </div>
        ) : (
          <div className="cp-courses-grid">
            {filteredCourses.map((course) => (
              <CourseCard
                key={course.id}
                course={course}
                isBookmarked={bookmarks.includes(course.id)}
                isEnrolled={enrolledIds.includes(course.id)}
                onToggleBookmark={toggleBookmark}
                onOpenDetail={setActiveCourse}
              />
            ))}
          </div>
        )}
      </section>

      <div className="cp-card">
        <h2 style={{ fontSize: 17, fontWeight: 700, marginBottom: 12 }}>Salary Insights</h2>
        <div className="cp-grid-3">
          {data.salaryInsights.map((s) => (
            <div key={s.role} style={{ padding: 14, border: '1px solid var(--cp-border)', borderRadius: 10 }}>
              <div style={{ fontWeight: 600 }}>{s.role}</div>
              <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--cp-primary)', margin: '4px 0' }}>{s.range}</div>
              <div style={{ fontSize: 12, color: 'var(--cp-text-muted)' }}>Market Demand: {s.demand}</div>
            </div>
          ))}
        </div>
      </div>

      <CourseDetailModal
        course={activeCourse}
        isEnrolled={activeCourse ? enrolledIds.includes(activeCourse.id) : false}
        onClose={() => setActiveCourse(null)}
        onEnroll={handleEnroll}
      />
    </div>
  );
}
