import { useState } from 'react';
import { BookOpen, Clock, ArrowRight, Sparkles, X } from 'lucide-react';
import PublicPageLayout from '../components/PublicPageLayout';

const BLOGS = [
  {
    id: 1,
    category: 'Tech & AI',
    title: 'How Skill-First Hiring Is Replacing Traditional Resume Screening in 2026',
    excerpt: 'Why 68% of Indian tech recruiters now prioritize verified coding assessments and live GitHub projects over keyword-heavy CVs.',
    readTime: '5 min read',
    author: 'Ananya Sharma • Talent Intelligence',
    date: 'Dec 2026',
    content: [
      'For over a decade, applicant tracking systems filtered candidates primarily by keyword density and pedigree. In 2026, engineering teams are shifting rapidly toward skill-first evaluation.',
      'Proctored readiness assessments, real-world debugging tasks, and verified GitHub repositories give hiring managers high-signal proof of what a candidate can actually build.',
      'On JobNest, candidates who complete a verified skill assessment see up to 3x higher shortlist rates from verified employers.',
    ],
  },
  {
    id: 2,
    category: 'Resume Strategy',
    title: 'The 2026 ATS Resume Checklist: What Actually Gets You Shortlisted',
    excerpt: 'Actionable formatting, quantifiable impact bullets, and project structure tips for software, data, and product roles.',
    readTime: '4 min read',
    author: 'Rohan Kulkarni • Career Coach',
    date: 'Dec 2026',
    content: [
      'Keep your resume single-column, clean, and scannable. Avoid multi-column tables or decorative graphics that confuse older ATS parsers.',
      'Lead every experience bullet with a strong action verb and a measurable outcome—such as latency reduced, revenue impacted, or test coverage improved.',
      'Use JobNest Resume Tools to benchmark your draft against target job descriptions before applying.',
    ],
  },
  {
    id: 3,
    category: 'Interview Tips',
    title: 'Cracking System Design & DSA Rounds at High-Growth Startups',
    excerpt: 'A practical 4-week preparation framework balancing core data structures, SQL optimization, and architecture trade-offs.',
    readTime: '6 min read',
    author: 'Vikram Nair • Staff Engineer',
    date: 'Nov 2026',
    content: [
      'Consistent daily practice beats weekend cramming. Dedicate 45 minutes a day to timed problem-solving across arrays, trees, graphs, and dynamic programming.',
      'For system design, focus on clarity: clarify requirements first, estimate scale, design the data model, and then discuss caching, sharding, and failure modes.',
      'Attempt JobNest Daily Quizzes to build speed and accuracy under timed conditions.',
    ],
  },
  {
    id: 4,
    category: 'Career Advice',
    title: 'Navigating Your First Tech Job Switch: Timing, Offers & Negotiation',
    excerpt: 'How to evaluate total compensation, ESOPs, and engineering culture before making your next career move in India.',
    readTime: '5 min read',
    author: 'Meera Iyer • People Ops',
    date: 'Nov 2026',
    content: [
      'When evaluating an offer, look beyond base salary: examine variable pay, ESOP vesting schedules, learning budget, and team ownership.',
      'Benchmark your role using the JobNest Salary Guide to enter compensation discussions with clear market data.',
    ],
  },
];

export default function TrendingBlogsPage() {
  const [filter, setFilter] = useState('All');
  const [activeBlog, setActiveBlog] = useState(null);

  const categories = ['All', 'Tech & AI', 'Resume Strategy', 'Interview Tips', 'Career Advice'];
  const visible = filter === 'All' ? BLOGS : BLOGS.filter((b) => b.category === filter);

  return (
    <PublicPageLayout
      badge="Editorial • Trending Blogs"
      title="Trending Blogs"
      subtitle="Curated career playbooks, hiring insights, and technical interview strategies from industry practitioners."
      icon={BookOpen}
    >
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 24 }}>
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setFilter(cat)}
            style={{
              padding: '8px 16px',
              borderRadius: 999,
              border: filter === cat ? '1px solid #4338CA' : '1px solid rgba(148,163,184,0.3)',
              background: filter === cat ? '#4338CA' : '#fff',
              color: filter === cat ? '#fff' : '#334155',
              fontWeight: 600,
              fontSize: 13.5,
              cursor: 'pointer',
            }}
          >
            {cat}
          </button>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 20 }}>
        {visible.map((blog) => (
          <article
            key={blog.id}
            style={{ background: '#fff', borderRadius: 18, padding: 24, border: '1px solid rgba(148,163,184,0.22)', boxShadow: '0 6px 22px rgba(15,23,42,0.04)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 16 }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                <span style={{ fontSize: 12, fontWeight: 700, color: '#4338CA', background: '#EEF2FF', padding: '4px 10px', borderRadius: 999 }}>
                  {blog.category}
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12.5, color: '#64748B', fontWeight: 600 }}>
                  <Clock size={13} /> {blog.readTime}
                </span>
              </div>
              <h2 style={{ margin: '0 0 10px', fontSize: 18, fontWeight: 800, color: '#0F172A', lineHeight: 1.35 }}>
                {blog.title}
              </h2>
              <p style={{ margin: 0, fontSize: 14, color: '#475569', lineHeight: 1.6 }}>
                {blog.excerpt}
              </p>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: 12, borderTop: '1px solid #F1F5F9' }}>
              <span style={{ fontSize: 12.5, color: '#64748B', fontWeight: 600 }}>{blog.author}</span>
              <button
                type="button"
                onClick={() => setActiveBlog(blog)}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 5, background: 'none', border: 'none', color: '#4338CA', fontWeight: 700, fontSize: 13.5, cursor: 'pointer', padding: 0 }}
              >
                Read <ArrowRight size={14} />
              </button>
            </div>
          </article>
        ))}
      </div>

      {activeBlog && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeBlog.title}
          style={{ position: 'fixed', inset: 0, background: 'rgba(23,27,58,0.58)', backdropFilter: 'blur(4px)', zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}
          onClick={() => setActiveBlog(null)}
        >
          <div
            style={{ background: '#fff', borderRadius: 20, maxWidth: 640, width: '100%', maxHeight: '88vh', overflowY: 'auto', padding: 28, boxShadow: '0 24px 60px rgba(23,27,58,0.28)', position: 'relative' }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              aria-label="Close article"
              onClick={() => setActiveBlog(null)}
              style={{ position: 'absolute', top: 18, right: 18, background: 'var(--jn-lavender, #F4EAFE)', border: 'none', borderRadius: 10, width: 34, height: 34, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: 'var(--jn-navy, #171B3A)' }}
            >
              <X size={18} aria-hidden="true" />
            </button>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 700, color: 'var(--jn-purple, #6900C7)', background: 'var(--jn-lavender, #F4EAFE)', padding: '4px 10px', borderRadius: 999, marginBottom: 12 }}>
              <Sparkles size={13} aria-hidden="true" /> {activeBlog.category} • {activeBlog.readTime}
            </div>
            <h2 style={{ margin: '0 0 8px', fontSize: 22, fontWeight: 800, color: 'var(--jn-navy, #171B3A)', lineHeight: 1.3 }}>{activeBlog.title}</h2>
            <p style={{ margin: '0 0 18px', fontSize: 13, color: 'var(--jn-muted, #4E4A63)', fontWeight: 600 }}>{activeBlog.author} • {activeBlog.date}</p>
            <div style={{ display: 'grid', gap: 14, fontSize: 15, color: 'var(--jn-navy, #171B3A)', lineHeight: 1.7 }}>
              {activeBlog.content.map((para, i) => (
                <p key={i} style={{ margin: 0 }}>{para}</p>
              ))}
            </div>
          </div>
        </div>
      )}
    </PublicPageLayout>
  );
}
