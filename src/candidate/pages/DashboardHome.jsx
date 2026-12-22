import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Briefcase, Bookmark, CalendarCheck, ArrowRight, Sparkles, BookOpen, PenTool, GraduationCap, Video, FileCheck2, ChevronRight, ChevronLeft, TrendingUp, Building2, Users, Calendar } from 'lucide-react';
import { useCandidateAuth } from '../context/CandidateAuthContext';
import SocialFeedSection from '../components/Feed/SocialFeedSection';

export default function DashboardHome() {
  const { candidate, apiFetch } = useCandidateAuth();
  const navigate = useNavigate();
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [roleFilter, setRoleFilter] = useState('All');
  const [quizzes, setQuizzes] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [newQuestion, setNewQuestion] = useState('');
  const [discovery, setDiscovery] = useState(null);
  const [activeHashtag, setActiveHashtag] = useState('');
  const quizStripRef = useRef(null);
  const rolesStripRef = useRef(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      apiFetch('/api/candidate/dashboard'),
      apiFetch('/api/candidate/quizzes').catch(() => ({ quizzes: [], questions: [] })),
      apiFetch('/api/feed/discovery').catch(() => null),
    ])
      .then(([dashData, quizData, discoveryData]) => {
        if (active) {
          setSummary(dashData);
          setQuizzes(quizData.quizzes || []);
          setQuestions(quizData.questions || []);
          if (discoveryData) setDiscovery(discoveryData);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [apiFetch]);

  const handleAskQuestion = async (e) => {
    e.preventDefault();
    if (!newQuestion.trim()) return;
    const res = await apiFetch('/api/candidate/questions', {
      method: 'POST',
      body: JSON.stringify({ question: newQuestion.trim() }),
    });
    setQuestions([res.question, ...questions]);
    setNewQuestion('');
  };

  if (loading) {
    return <div className="cp-card">Loading your dashboard...</div>;
  }

  const completion = summary?.profileCompletion ?? 0;
  const initial = (candidate?.fullName || 'C').charAt(0).toUpperCase();

  const quickPills = [
    { label: 'Check readiness & prepare for a job role', icon: BookOpen, to: '/candidate/interviews', bg: '#FFF7ED', color: '#EA580C' },
    { label: 'Test your aptitude skills', icon: PenTool, to: '/candidate/quiz/Aptitude', bg: '#EFF6FF', color: '#2563EB' },
    { label: 'Get career guidance', icon: GraduationCap, to: '/candidate/career', bg: '#FDF2F8', color: '#DB2777' },
    { label: "Attend expert's sessions", icon: Video, to: '/candidate/career', bg: '#F4EAFE', color: '#6900C7' },
    { label: 'Resume & ATS scanner', icon: FileCheck2, to: '/candidate/resume', bg: '#E6F7F3', color: '#007C69' },
    { label: 'Find jobs & internships', icon: Briefcase, to: '/candidate/jobs', bg: '#FEF2F2', color: '#DC2626' },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* HERO ACTION PILLS SECTION */}
      <div style={{ textAlign: 'center', padding: '16px 8px 8px' }}>
        <h1 style={{ fontSize: 28, fontWeight: 800, color: 'var(--cp-text)', lineHeight: 1.25, marginBottom: 20 }}>
          Take charge of your career
          <br />
          with confidence
        </h1>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 12, maxWidth: 920, margin: '0 auto' }}>
          {quickPills.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => navigate(item.to)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                  padding: '12px 16px',
                  background: '#FFFFFF',
                  border: '1px solid var(--cp-border)',
                  borderRadius: 12,
                  fontSize: 13,
                  fontWeight: 600,
                  color: 'var(--cp-text)',
                  cursor: 'pointer',
                  boxShadow: 'var(--cp-shadow)',
                  textAlign: 'left',
                  transition: 'transform 0.15s ease, box-shadow 0.15s ease',
                }}
              >
                <span style={{ width: 28, height: 28, borderRadius: '50%', background: item.bg, color: item.color, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Icon size={14} />
                </span>
                <span>{item.label}</span>
                <ChevronRight size={15} color="var(--cp-text-muted)" />
              </button>
            );
          })}
        </div>
      </div>

      <div className="jn-grid-dashboard">
      {/* LEFT COLUMN: PROFILE COMPLETION CARD */}
      <div
        className="cp-card"
        style={{
          textAlign: 'center',
          padding: 28,
          background: '#FFFFFF',
          border: '1px solid #E5E7EB',
          borderRadius: 24,
          boxShadow: '0 4px 20px rgba(15, 23, 42, 0.04)',
          padding: 0,
          overflow: 'hidden',
        }}
      >
        {/* Profile Cover Banner */}
        <div
          style={{
            height: 88,
            width: '100%',
            position: 'relative',
            background: candidate?.bannerUrl
              ? `url(${candidate.bannerUrl}) center/cover no-repeat`
              : 'linear-gradient(135deg, #4C1D95 0%, #6D28D9 55%, #8B5CF6 100%)',
          }}
        >
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background:
                'radial-gradient(circle at 82% 24%, rgba(255,255,255,0.22) 0%, transparent 48%), radial-gradient(circle at 18% 80%, rgba(255,255,255,0.12) 0%, transparent 42%)',
              pointerEvents: 'none',
            }}
          />
        </div>

        <div style={{ padding: '0 22px 22px' }}>
        <div
          style={{
            width: 88,
            height: 88,
            borderRadius: '50%',
            margin: '-44px auto 12px',
            position: 'relative',
            zIndex: 2,
            padding: 4,
            background: `conic-gradient(from 0deg, #6D28D9 0deg, #8B5CF6 ${completion * 3.6}deg, #EAE7F0 ${completion * 3.6}deg)`,
            boxShadow: '0 8px 22px rgba(109, 40, 217, 0.18)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            transition: 'background 0.4s ease',
          }}
        >
          <div
            style={{
              width: '100%',
              height: '100%',
              borderRadius: '50%',
              background: '#FFFFFF',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 26,
              fontWeight: 800,
              color: '#6D28D9',
              overflow: 'hidden',
            }}
          >
            {candidate?.photoUrl || candidate?.avatarUrl ? (
              <img
                src={candidate.photoUrl || candidate.avatarUrl}
                alt={candidate?.fullName || 'Candidate'}
                style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }}
              />
            ) : (
              initial
            )}
          </div>
        </div>
        <span
          className="cp-badge cp-badge-primary"
          style={{
            marginBottom: 12,
            background: '#F3E8FF',
            color: '#6D28D9',
            fontWeight: 700,
            padding: '4px 12px',
            borderRadius: 999,
          }}
        >
          {completion}% Complete
        </span>
        <h2 style={{ fontSize: 18, fontWeight: 700, color: '#172033', marginBottom: 4 }}>
          {candidate?.fullName || 'Candidate'}
        </h2>
        <p style={{ fontSize: 13.5, color: '#64748B', marginBottom: 4 }}>
          {candidate?.headline || candidate?.currentDesignation || 'Job Seeker'}
        </p>
        <p style={{ fontSize: 12.5, color: '#64748B', marginBottom: 18 }}>
          {candidate?.location || 'India'}
        </p>
        {completion < 100 && (
          <button
            type="button"
            className="cp-btn cp-btn-primary cp-btn-full"
            style={{
              background: '#6D28D9',
              borderRadius: 9999,
              fontWeight: 600,
              padding: '10px 18px',
            }}
            onClick={() => navigate('/candidate/profile')}
          >
            Complete Profile
          </button>
        )}

        <div style={{ marginTop: 20, paddingTop: 16, borderTop: '1px solid #EAEAEA', textAlign: 'left', display: 'flex', flexDirection: 'column', gap: 11 }}>
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em', color: '#64748B', marginBottom: 4 }}>
              Career Interests
            </div>
            <div style={{ fontSize: 13.5, fontWeight: 600, color: '#172033' }}>
              {candidate?.preferredRoles || candidate?.careerInterest || 'Software & Product Roles'}
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13.5 }}>
            <span style={{ color: '#64748B' }}>Saved Jobs</span>
            <button type="button" onClick={() => navigate('/candidate/jobs')} style={{ background: 'none', border: 'none', color: '#6D28D9', fontWeight: 700, cursor: 'pointer', padding: 0 }}>
              {summary?.savedJobsCount ?? 0}
            </button>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13.5 }}>
            <span style={{ color: '#64748B' }}>Applications</span>
            <button type="button" onClick={() => navigate('/candidate/applications')} style={{ background: 'none', border: 'none', color: '#6D28D9', fontWeight: 700, cursor: 'pointer', padding: 0 }}>
              {summary?.totalApplications ?? 0}
            </button>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13.5 }}>
            <span style={{ color: '#64748B' }}>Profile Views</span>
            <span style={{ color: '#6D28D9', fontWeight: 700 }}>
              {summary?.profileViews ?? 0}
            </span>
          </div>
        </div>
        </div>
      </div>

      {/* CENTER COLUMN: PROFESSIONAL SOCIAL FEED + RECOMMENDED ROLES */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20, minWidth: 0 }}>
        <SocialFeedSection
          actor={candidate}
          actorRole="candidate"
          apiFetch={apiFetch}
          activeHashtag={activeHashtag}
          onSelectHashtag={(tag) => setActiveHashtag(tag)}
          onClearHashtag={() => setActiveHashtag('')}
        />
        <div className="cp-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--cp-primary)', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Sparkles size={14} /> RECOMMENDED FOR YOU
            </span>
            <button type="button" onClick={() => navigate('/candidate/jobs')} style={{ background: 'none', border: 'none', color: 'var(--cp-primary)', fontWeight: 600, fontSize: 13, cursor: 'pointer' }}>
              Explore more →
            </button>
          </div>
          <h1 style={{ fontSize: 20, fontWeight: 700, marginBottom: 4 }}>
            Discover the career path that&apos;s right for you!
          </h1>
          <p style={{ fontSize: 13, color: 'var(--cp-text-muted)', marginBottom: 14 }}>
            Explore verified roles, check your readiness, and apply in one click.
          </p>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 18 }}>
            {['All', 'Hybrid', 'Remote', 'On-site'].map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setRoleFilter(tab)}
                className={`cp-btn cp-btn-sm ${roleFilter === tab ? 'cp-btn-primary' : 'cp-btn-secondary'}`}
              >
                {tab}
              </button>
            ))}
          </div>

          <div style={{ position: 'relative' }}>
            <button
              type="button"
              aria-label="Scroll roles left"
              onClick={() => rolesStripRef.current?.scrollBy({ left: -300, behavior: 'smooth' })}
              style={{ position: 'absolute', left: -12, top: '50%', transform: 'translateY(-50%)', zIndex: 5, width: 32, height: 32, borderRadius: '50%', background: '#171B3A', color: '#FFFFFF', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', boxShadow: '0 4px 12px rgba(23,27,58,0.2)' }}
            >
              <ChevronLeft size={16} />
            </button>
            <div
              ref={rolesStripRef}
              style={{
                display: 'flex',
                gap: 16,
                overflowX: 'auto',
                paddingBottom: 8,
                scrollSnapType: 'x mandatory',
                scrollBehavior: 'smooth',
              }}
            >
            {(summary?.recommendedJobs || [])
              .filter((j) => roleFilter === 'All' || j.workMode === roleFilter)
              .map((job) => (
                <div
                  key={job.id}
                  style={{
                    minWidth: 264,
                    flex: '0 0 264px',
                    scrollSnapAlign: 'start',
                    padding: 16,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: 12,
                    background: '#FFFFFF',
                    border: '1px solid var(--cp-border)',
                    borderRadius: 14,
                    boxShadow: 'var(--cp-shadow)',
                  }}
                >
                  <div>
                    <div style={{ display: 'inline-block', fontSize: 10.5, fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase', color: 'var(--cp-primary)', background: '#F5F3FF', padding: '3px 8px', borderRadius: 999, marginBottom: 8 }}>
                      Active Hiring
                    </div>
                    <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 3, color: '#0F172A' }}>{job.title}</div>
                    <div style={{ fontSize: 12.5, color: 'var(--cp-text-muted)', marginBottom: 12 }}>
                      {job.industry || 'Technology'} • {job.location}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--cp-text-muted)' }}>Avg. Salary</div>
                    <div style={{ fontWeight: 700, fontSize: 15, color: 'var(--cp-text)', marginBottom: 10 }}>{job.salary}</div>
                    <div style={{ fontSize: 12, color: 'var(--cp-text-muted)', marginBottom: 2 }}>Key Skills</div>
                    <div style={{ fontSize: 13, color: 'var(--cp-text)', lineHeight: 1.45, marginBottom: 14 }}>
                      {(job.skills || []).join(', ')}
                    </div>
                    <div
                      style={{
                        background: 'linear-gradient(145deg, #F5F3FF, #EDE9FE)',
                        borderRadius: 14,
                        padding: '12px 14px',
                        textAlign: 'center',
                        boxShadow: 'inset 2px 2px 6px rgba(124, 58, 237, 0.08), inset -2px -2px 6px rgba(255, 255, 255, 0.9)',
                      }}
                    >
                      <div style={{ fontSize: 11.5, color: 'var(--cp-text-muted)', marginBottom: 8, fontWeight: 600 }}>Hiring company</div>
                      <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 10, padding: '7px 16px', background: '#FFFFFF', borderRadius: 12, fontWeight: 700, fontSize: 13, color: '#0F172A', boxShadow: '0 4px 12px rgba(15, 23, 42, 0.08)', border: '1px solid rgba(226, 232, 240, 0.8)' }}>
                        {job.companyLogo ? (
                          <img src={job.companyLogo} alt={job.company} style={{ width: 26, height: 26, borderRadius: 7, objectFit: 'contain', background: '#F8FAFC' }} />
                        ) : (
                          <span style={{ width: 26, height: 26, borderRadius: 7, background: 'linear-gradient(135deg, #6D28D9, #4F46E5)', color: '#FFFFFF', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 11.5, fontWeight: 800, letterSpacing: '0.03em', boxShadow: '0 2px 6px rgba(109, 40, 217, 0.3)' }}>
                            {(job.company || 'CO').slice(0, 2).toUpperCase()}
                          </span>
                        )}
                        <span>{job.company}</span>
                      </div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center', width: '100%' }}>
                    <button
                      type="button"
                      className="cp-btn cp-btn-primary cp-btn-sm"
                      style={{ flex: 1, whiteSpace: 'nowrap', borderRadius: 999, padding: '8px 12px', fontSize: 12.5, boxShadow: '0 4px 12px rgba(91, 33, 182, 0.25)' }}
                      onClick={() => navigate('/candidate/interviews')}
                    >
                      Take readiness test
                    </button>
                    <button
                      type="button"
                      className="cp-btn cp-btn-secondary cp-btn-sm"
                      style={{ whiteSpace: 'nowrap', borderRadius: 999, padding: '8px 12px', fontSize: 12.5 }}
                      onClick={() => navigate(`/candidate/role/${encodeURIComponent(job.title)}`)}
                    >
                      Know more
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <button
              type="button"
              aria-label="Scroll roles right"
              onClick={() => rolesStripRef.current?.scrollBy({ left: 300, behavior: 'smooth' })}
              style={{ position: 'absolute', right: -12, top: '50%', transform: 'translateY(-50%)', zIndex: 5, width: 32, height: 32, borderRadius: '50%', background: '#171B3A', color: '#FFFFFF', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', boxShadow: '0 4px 12px rgba(23,27,58,0.2)' }}
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>

        <div className="cp-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <h2 style={{ fontSize: 16, fontWeight: 700 }}>Recent Application Activity</h2>
            <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => navigate('/candidate/applications')}>
              View All <ArrowRight size={14} />
            </button>
          </div>
          {(summary?.recentApplications || []).length === 0 ? (
            <p style={{ fontSize: 14, color: 'var(--cp-text-muted)' }}>
              You haven&apos;t applied to any jobs yet. Click Apply Now above to get started.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {summary.recentApplications.map((app) => (
                <div key={app.id} style={{ padding: 12, border: '1px solid var(--cp-border)', borderRadius: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>{app.jobTitle}</div>
                    <div style={{ fontSize: 12, color: 'var(--cp-text-muted)' }}>{app.company}</div>
                  </div>
                  <span className="cp-badge cp-badge-primary">{app.status}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* RIGHT COLUMN: QUICK STATS & CAREER INSIGHTS */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div className="cp-card">
          <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 12 }}>Your Activity</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 13, color: 'var(--cp-text-muted)', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <Briefcase size={15} color="var(--cp-primary)" /> Applications
              </span>
              <strong>{summary?.totalApplications ?? 0}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 13, color: 'var(--cp-text-muted)', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <Bookmark size={15} color="var(--cp-primary)" /> Saved Jobs
              </span>
              <strong>{summary?.savedJobsCount ?? 0}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 13, color: 'var(--cp-text-muted)', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <CalendarCheck size={15} color="var(--cp-secondary)" /> Interviews
              </span>
              <strong>{summary?.upcomingInterviewsCount ?? 0}</strong>
            </div>
          </div>
        </div>

        <div className="cp-card" style={{ background: 'linear-gradient(135deg, #F4EAFE 0%, #E6F7F3 100%)' }}>
          <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 6 }}>ATS Resume Scanner</h3>
          <p style={{ fontSize: 13, color: 'var(--cp-text-muted)', marginBottom: 12 }}>
            Check your resume keyword match against any job description.
          </p>
          <button type="button" className="cp-btn cp-btn-primary cp-btn-sm cp-btn-full" onClick={() => navigate('/candidate/resume')}>
            Open Resume Tools
          </button>
        </div>

        {discovery?.trendingTopics?.length > 0 && (
          <div className="cp-card">
            <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
              <TrendingUp size={15} color="var(--cp-primary)" /> Trending Topics
            </h3>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {discovery.trendingTopics.map((t) => (
                <button
                  key={t.tag}
                  type="button"
                  className={`cp-feed-filter-pill ${activeHashtag === t.tag ? 'active' : ''}`}
                  onClick={() => setActiveHashtag(activeHashtag === t.tag ? '' : t.tag)}
                >
                  {t.tag} ({t.count})
                </button>
              ))}
            </div>
          </div>
        )}

        {discovery?.recommendedCompanies?.length > 0 && (
          <div className="cp-card">
            <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
              <Building2 size={15} color="var(--cp-primary)" /> Recommended Companies
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {discovery.recommendedCompanies.map((comp) => (
                <div key={comp.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{comp.name}</div>
                    <div style={{ fontSize: 11.5, color: 'var(--cp-text-muted)' }}>{comp.industry}</div>
                  </div>
                  <button
                    type="button"
                    className="cp-btn cp-btn-secondary cp-btn-sm"
                    onClick={() => navigate('/candidate/companies')}
                  >
                    View
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {discovery?.suggestedRecruiters?.length > 0 && (
          <div className="cp-card">
            <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
              <Users size={15} color="var(--cp-primary)" /> Suggested Recruiters
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {discovery.suggestedRecruiters.map((rec) => (
                <div key={rec.id} style={{ fontSize: 13 }}>
                  <div style={{ fontWeight: 600 }}>{rec.name}</div>
                  <div style={{ fontSize: 11.5, color: 'var(--cp-text-muted)' }}>{rec.designation} • {rec.company}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {discovery?.upcomingEvents?.length > 0 && (
          <div className="cp-card">
            <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
              <Calendar size={15} color="var(--cp-primary)" /> Upcoming Events
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {discovery.upcomingEvents.map((evt) => (
                <div key={evt.id} style={{ fontSize: 12.5 }}>
                  <div style={{ fontWeight: 600, color: 'var(--cp-text)' }}>{evt.title}</div>
                  <div style={{ fontSize: 11.5, color: 'var(--cp-text-muted)' }}>{evt.date}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
      </div>

      {/* DAILY QUIZ CHALLENGE + STUDENT Q&A (CONNECTED TO SUPER ADMIN) */}
      <div
        className="cp-card jn-grid-dashboard-quiz"
        style={{
          background: 'linear-gradient(135deg, #F4EAFE 0%, #FFFFFF 45%, #F4EAFE 100%)',
          padding: 24,
          gap: 24,
        }}
      >
        <div>
          <div style={{ fontSize: 13, fontWeight: 800, color: 'var(--cp-primary)', letterSpacing: '0.04em', marginBottom: 8 }}>
            DAILY QUIZ CHALLENGE
          </div>
          <h2 style={{ fontSize: 20, fontWeight: 700, color: 'var(--cp-text)', marginBottom: 8, lineHeight: 1.3 }}>
            Just a few minutes to master essential skills
          </h2>
          <p style={{ fontSize: 13, color: 'var(--cp-text-muted)', marginBottom: 16 }}>
            Quick daily quizzes published by Super Admin to help you prepare for placements.
          </p>
          <button type="button" className="cp-btn cp-btn-secondary" onClick={() => navigate('/candidate/interviews')}>
            Explore now
          </button>
        </div>

        <div style={{ position: 'relative', minWidth: 0 }}>
          <div ref={quizStripRef} style={{ display: 'flex', alignItems: 'stretch', gap: 14, overflowX: 'auto', paddingBottom: 6, scrollBehavior: 'smooth', scrollbarWidth: 'none' }}>
            {quizzes.map((q) => (
            <div
              key={q.id}
              style={{
                minWidth: 236,
                flex: '0 0 236px',
                minHeight: 196,
                background: '#FFFFFF',
                border: '1px solid var(--cp-border)',
                borderRadius: 14,
                padding: 16,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: 12,
                boxShadow: '0 2px 8px rgba(15, 23, 42, 0.04)',
              }}
            >
              <div>
                <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 8 }}>{q.title}</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {(q.tags || []).map((t) => (
                    <span key={t} className="cp-badge cp-badge-neutral">{t}</span>
                  ))}
                </div>
              </div>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                  <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" style={{ flex: 1 }} onClick={() => navigate(`/candidate/quiz/${encodeURIComponent(q.title)}`)}>
                    Start now
                  </button>
                  <button type="button" onClick={() => navigate(`/candidate/quiz-details/${encodeURIComponent(q.title)}`)} style={{ background: 'none', border: 'none', color: 'var(--cp-primary)', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>
                    View details
                  </button>
                </div>
                <div style={{ fontSize: 11, color: 'var(--cp-text-muted)' }}>+{q.participants || '1'} have started</div>
              </div>
            </div>
          ))}
          </div>
          <button
            type="button"
            aria-label="Scroll quizzes right"
            onClick={() => quizStripRef.current?.scrollBy({ left: 260, behavior: 'smooth' })}
            style={{
              position: 'absolute',
              right: -10,
              top: '50%',
              transform: 'translateY(-50%)',
              width: 34,
              height: 34,
              borderRadius: '50%',
              background: '#171B3A',
              color: '#FFFFFF',
              border: 'none',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              boxShadow: '0 4px 12px rgba(23,27,58,0.2)',
            }}
          >
            <ChevronRight size={18} />
          </button>
        </div>
      </div>

      {/* STUDENT QUESTIONS */}
      <div className="cp-card">
        <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 10 }}>Ask a Question (Visible to Super Admin)</h3>
        <form onSubmit={handleAskQuestion} style={{ display: 'flex', gap: 10, marginBottom: 14 }}>
          <input
            className="cp-input"
            placeholder="Ask a placement, aptitude, or career question..."
            value={newQuestion}
            onChange={(e) => setNewQuestion(e.target.value)}
          />
          <button type="submit" className="cp-btn cp-btn-primary">Ask Question</button>
        </form>
        {questions.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {questions.map((q) => (
              <div key={q.id} style={{ padding: 10, border: '1px solid var(--cp-border)', borderRadius: 10, fontSize: 13 }}>
                <strong>{q.candidateName}:</strong> {q.question}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
