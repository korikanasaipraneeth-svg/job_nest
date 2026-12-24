import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Bookmark,
  Briefcase,
  ChevronLeft,
  ChevronRight,
  Eye,
  MapPin,
  Search,
  Sparkles,
  Zap,
} from 'lucide-react';
import { useCandidateAuth } from '../context/CandidateAuthContext';

export default function DashboardHome() {
  const { candidate, apiFetch } = useCandidateAuth();
  const navigate = useNavigate();
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [roleFilter, setRoleFilter] = useState('All');
  const [quizzes, setQuizzes] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchLocation, setSearchLocation] = useState('');
  const [searchExp, setSearchExp] = useState('');
  const [savedIds, setSavedIds] = useState({});
  const [appliedIds, setAppliedIds] = useState({});
  const [applyingId, setApplyingId] = useState('');
  const [toast, setToast] = useState('');
  const [featuredCompanies, setFeaturedCompanies] = useState([]);
  const [pauseCompaniesScroll, setPauseCompaniesScroll] = useState(false);
  const quizStripRef = useRef(null);
  const rolesStripRef = useRef(null);
  const companiesStripRef = useRef(null);

  useEffect(() => {
    if (pauseCompaniesScroll) return undefined;
    const el = companiesStripRef.current;
    if (!el) return undefined;
    const timer = setInterval(() => {
      const maxScroll = el.scrollWidth - el.clientWidth;
      if (maxScroll <= 0) return;
      if (el.scrollLeft >= maxScroll - 8) {
        el.scrollTo({ left: 0, behavior: 'smooth' });
      } else {
        el.scrollBy({ left: 200, behavior: 'smooth' });
      }
    }, 2400);
    return () => clearInterval(timer);
  }, [pauseCompaniesScroll, featuredCompanies.length, loading]);

  useEffect(() => {
    let active = true;
    Promise.all([
      apiFetch('/api/candidate/dashboard'),
      apiFetch('/api/candidate/quizzes').catch(() => ({ quizzes: [] })),
      apiFetch('/api/candidate/companies').catch(() => ({ companies: [] })),
    ])
      .then(([dashData, quizData, compData]) => {
        if (active) {
          setSummary(dashData);
          setQuizzes(quizData.quizzes || []);
          setFeaturedCompanies(compData.companies || []);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [apiFetch]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast((prev) => (prev === msg ? '' : prev)), 3200);
  };

  const handleDashboardSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchQuery.trim()) params.set('q', searchQuery.trim());
    if (searchLocation.trim()) params.set('loc', searchLocation.trim());
    if (searchExp) params.set('exp', searchExp);
    const qs = params.toString();
    navigate(qs ? `/candidate/jobs?${qs}` : '/candidate/jobs');
  };

  const handleQuickSave = async (jobId) => {
    try {
      await apiFetch(`/api/candidate/saved-jobs/${jobId}`, { method: 'POST' });
      setSavedIds((prev) => ({ ...prev, [jobId]: !prev[jobId] }));
      showToast('Updated saved jobs.');
    } catch (err) {
      showToast(err?.message || 'Could not update saved job.');
    }
  };

  const handleQuickApply = async (job) => {
    setApplyingId(job.id);
    try {
      await apiFetch('/api/candidate/applications', {
        method: 'POST',
        body: JSON.stringify({
          jobId: job.id,
          coverLetter: `Quick application submitted from JobNest Dashboard (${candidate?.fullName || 'Candidate'}).`,
        }),
      });
      setAppliedIds((prev) => ({ ...prev, [job.id]: true }));
      showToast(`Applied to ${job.title} at ${job.company}!`);
    } catch (err) {
      showToast(err?.message || 'Could not apply right now.');
    } finally {
      setApplyingId('');
    }
  };

  if (loading) {
    return <div className="cp-card">Loading your dashboard...</div>;
  }

  const completion = summary?.profileCompletion ?? 0;
  const firstName = (candidate?.fullName || 'there').split(' ')[0];

  const profileNudges = [
    !candidate?.photoUrl && !candidate?.avatarUrl
      ? { label: 'Add Photo', bonus: '+5%', to: '/candidate/profile' }
      : null,
    !candidate?.skills?.length
      ? { label: 'Add Skills', bonus: '+10%', to: '/candidate/profile' }
      : null,
    !candidate?.preferredRoles && !candidate?.preferredLocations
      ? { label: 'Add Preferences', bonus: '+5%', to: '/candidate/profile' }
      : null,
    !candidate?.headline && !candidate?.currentDesignation
      ? { label: 'Add Headline', bonus: '+5%', to: '/candidate/profile' }
      : null,
  ]
    .filter(Boolean)
    .slice(0, 2);

  const recommended = (summary?.recommendedJobs || []).filter(
    (j) => roleFilter === 'All' || j.workMode === roleFilter
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {toast && (
        <div
          style={{
            position: 'fixed',
            bottom: 24,
            right: 24,
            zIndex: 90,
            background: '#172033',
            color: '#FFFFFF',
            padding: '10px 16px',
            borderRadius: 10,
            fontSize: 13,
            fontWeight: 600,
            boxShadow: 'var(--cp-shadow-md)',
          }}
        >
          {toast}
        </div>
      )}

      {/* 1. CLEAN GREETING + INLINE JOB SEARCH BAR */}
      <div style={{ textAlign: 'center', padding: '12px 4px 4px' }}>
        <h1 style={{ fontSize: 26, fontWeight: 800, color: 'var(--cp-text)', marginBottom: 14 }}>
          Welcome back, {firstName}
        </h1>
        <form
          onSubmit={handleDashboardSearch}
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: 8,
            maxWidth: 880,
            margin: '0 auto',
            padding: '7px 8px 7px 16px',
            background: '#FFFFFF',
            border: '1px solid var(--cp-border)',
            borderRadius: 9999,
            boxShadow: '0 8px 24px rgba(15, 23, 42, 0.06)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: '1.6 1 200px', minWidth: 0 }}>
            <Search size={16} color="var(--cp-text-muted)" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by skills, company or job title"
              aria-label="Search jobs by skills, company or job title"
              style={{ border: 'none', outline: 'none', width: '100%', fontSize: 13.5, background: 'transparent', color: 'var(--cp-text)' }}
            />
          </div>
          <div style={{ width: 1, height: 22, background: 'var(--cp-border)' }} />
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: '1 1 130px', minWidth: 0 }}>
            <MapPin size={16} color="var(--cp-text-muted)" />
            <input
              type="text"
              value={searchLocation}
              onChange={(e) => setSearchLocation(e.target.value)}
              placeholder="Location"
              aria-label="Location"
              style={{ border: 'none', outline: 'none', width: '100%', fontSize: 13.5, background: 'transparent', color: 'var(--cp-text)' }}
            />
          </div>
          <div style={{ width: 1, height: 22, background: 'var(--cp-border)' }} />
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flex: '0.9 1 120px', minWidth: 0 }}>
            <Briefcase size={15} color="var(--cp-text-muted)" />
            <select
              value={searchExp}
              onChange={(e) => setSearchExp(e.target.value)}
              aria-label="Experience"
              style={{ border: 'none', outline: 'none', width: '100%', fontSize: 13.5, background: 'transparent', color: 'var(--cp-text-muted)', cursor: 'pointer' }}
            >
              <option value="">Experience</option>
              <option value="0">Fresher (0 Years)</option>
              {Array.from({ length: 50 }, (_, i) => i + 1).map((yr) => (
                <option key={yr} value={String(yr)}>
                  {yr} {yr === 1 ? 'Year' : 'Years'}
                </option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            className="cp-btn cp-btn-primary"
            style={{ borderRadius: 9999, padding: '10px 22px', whiteSpace: 'nowrap' }}
          >
            Search
          </button>
        </form>
      </div>

      {/* 2. SINGLE CONSOLIDATED PROFILE STATUS & ANALYTICS STRIP */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 14 }}>
        <div
          className="cp-card"
          style={{
            padding: '14px 18px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span
              style={{
                padding: '7px 13px',
                borderRadius: 12,
                background: 'var(--cp-mint)',
                color: 'var(--cp-secondary)',
                fontWeight: 800,
                fontSize: 15,
              }}
            >
              {completion}%
            </span>
            <div>
              <div style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--cp-text)' }}>
                {completion >= 100 ? 'Profile complete' : 'Boost your profile visibility'}
              </div>
              <div style={{ fontSize: 12, color: 'var(--cp-text-muted)' }}>
                {completion >= 100 ? 'Recruiters can see your full profile.' : 'Finish quick steps to rank higher.'}
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {profileNudges.map((nudge) => (
              <button
                key={nudge.label}
                type="button"
                className="cp-btn cp-btn-secondary cp-btn-sm"
                onClick={() => navigate(nudge.to)}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 5, borderRadius: 10 }}
              >
                <span style={{ color: 'var(--cp-secondary)', fontWeight: 700, fontSize: 11 }}>{nudge.bonus}</span>
                <span>{nudge.label}</span>
                <ArrowRight size={12} />
              </button>
            ))}
            {completion < 100 && profileNudges.length === 0 && (
              <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => navigate('/candidate/profile')}>
                Edit Profile <ArrowRight size={12} />
              </button>
            )}
          </div>
        </div>

        <div
          className="cp-card"
          style={{
            padding: '14px 18px',
            display: 'grid',
            gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
            gap: 10,
            alignItems: 'center',
            textAlign: 'center',
          }}
        >
          <div>
            <div style={{ fontSize: 18, fontWeight: 800, color: 'var(--cp-text)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <Eye size={14} color="var(--cp-primary)" /> {summary?.profileViews ?? 0}
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--cp-text-muted)' }}>Views</div>
          </div>
          <button type="button" onClick={() => navigate('/candidate/applications')} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>
            <div style={{ fontSize: 18, fontWeight: 800, color: 'var(--cp-primary)' }}>{summary?.totalApplications ?? 0}</div>
            <div style={{ fontSize: 11.5, color: 'var(--cp-text-muted)' }}>Applied</div>
          </button>
          <button type="button" onClick={() => navigate('/candidate/jobs')} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>
            <div style={{ fontSize: 18, fontWeight: 800, color: 'var(--cp-text)' }}>{summary?.savedJobsCount ?? 0}</div>
            <div style={{ fontSize: 11.5, color: 'var(--cp-text-muted)' }}>Saved</div>
          </button>
          <button type="button" onClick={() => navigate('/candidate/interviews')} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>
            <div style={{ fontSize: 18, fontWeight: 800, color: 'var(--cp-secondary)' }}>{summary?.upcomingInterviewsCount ?? 0}</div>
            <div style={{ fontSize: 11.5, color: 'var(--cp-text-muted)' }}>Interviews</div>
          </button>
        </div>
      </div>

      {/* 3. RECOMMENDED JOBS */}
      <div className="cp-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
          <div>
            <span style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--cp-primary)', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Sparkles size={13} /> RECOMMENDED FOR YOU
            </span>
            <h2 style={{ fontSize: 19, fontWeight: 700, marginTop: 2 }}>Jobs matching your profile</h2>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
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
            <button
              type="button"
              onClick={() => navigate('/candidate/jobs')}
              style={{ background: 'none', border: 'none', color: 'var(--cp-primary)', fontWeight: 600, fontSize: 13, cursor: 'pointer', marginLeft: 4 }}
            >
              View all →
            </button>
          </div>
        </div>

        <div style={{ position: 'relative' }}>
          <button
            type="button"
            aria-label="Scroll jobs left"
            onClick={() => rolesStripRef.current?.scrollBy({ left: -300, behavior: 'smooth' })}
            style={{ position: 'absolute', left: -12, top: '50%', transform: 'translateY(-50%)', zIndex: 5, width: 32, height: 32, borderRadius: '50%', background: '#171B3A', color: '#FFFFFF', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', boxShadow: '0 4px 12px rgba(23,27,58,0.2)' }}
          >
            <ChevronLeft size={16} />
          </button>
          <div
            ref={rolesStripRef}
            style={{ display: 'flex', gap: 14, overflowX: 'auto', paddingBottom: 6, scrollSnapType: 'x mandatory', scrollBehavior: 'smooth' }}
          >
            {recommended.length === 0 ? (
              <p style={{ fontSize: 13.5, color: 'var(--cp-text-muted)', padding: '12px 4px' }}>
                No jobs found for this work mode right now.
              </p>
            ) : (
              recommended.map((job) => (
                <div
                  key={job.id}
                  style={{
                    minWidth: 268,
                    flex: '0 0 268px',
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
                    <div
                      onClick={() => navigate(`/candidate/jobs/${job.id}`)}
                      style={{ fontWeight: 700, fontSize: 15.5, color: '#0F172A', marginBottom: 2, cursor: 'pointer' }}
                    >
                      {job.title}
                    </div>
                    <div style={{ fontSize: 12.5, color: 'var(--cp-text-muted)', marginBottom: 10 }}>
                      {job.company} • {job.location}
                    </div>
                    <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--cp-text)', marginBottom: 8 }}>{job.salary}</div>
                    <div style={{ fontSize: 12, color: 'var(--cp-text-muted)', lineHeight: 1.45 }}>
                      {(job.skills || []).slice(0, 4).join(', ')}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <button
                      type="button"
                      className="cp-btn cp-btn-secondary cp-btn-sm"
                      style={{ borderRadius: 999, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                      onClick={() => handleQuickSave(job.id)}
                    >
                      <Bookmark size={13} fill={savedIds[job.id] ? 'var(--cp-primary)' : 'none'} />
                      {savedIds[job.id] ? 'Saved' : 'Save'}
                    </button>
                    {appliedIds[job.id] ? (
                      <span
                        style={{
                          flex: 1,
                          textAlign: 'center',
                          borderRadius: 999,
                          padding: '7px 12px',
                          fontSize: 12.5,
                          fontWeight: 700,
                          background: 'var(--cp-mint)',
                          color: 'var(--cp-secondary)',
                        }}
                      >
                        Applied ✓
                      </span>
                    ) : (
                      <button
                        type="button"
                        className="cp-btn cp-btn-primary cp-btn-sm"
                        disabled={applyingId === job.id}
                        style={{ flex: 1, borderRadius: 999, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}
                        onClick={() => handleQuickApply(job)}
                      >
                        <Zap size={13} /> {applyingId === job.id ? 'Applying...' : 'Quick Apply'}
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
          <button
            type="button"
            aria-label="Scroll jobs right"
            onClick={() => rolesStripRef.current?.scrollBy({ left: 300, behavior: 'smooth' })}
            style={{ position: 'absolute', right: -12, top: '50%', transform: 'translateY(-50%)', zIndex: 5, width: 32, height: 32, borderRadius: '50%', background: '#171B3A', color: '#FFFFFF', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', boxShadow: '0 4px 12px rgba(23,27,58,0.2)' }}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      {/* 4. RECENT APPLICATIONS + ATS RESUME SCANNER */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 }}>
        <div className="cp-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <h2 style={{ fontSize: 16, fontWeight: 700 }}>Recent Applications</h2>
            <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => navigate('/candidate/applications')}>
              View All <ArrowRight size={13} />
            </button>
          </div>
          {(summary?.recentApplications || []).length === 0 ? (
            <p style={{ fontSize: 13.5, color: 'var(--cp-text-muted)' }}>
              You haven&apos;t applied to any jobs yet. Use Quick Apply above to get started.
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

        <div className="cp-card" style={{ background: 'linear-gradient(135deg, #F4EAFE 0%, #E6F7F3 100%)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 12 }}>
          <div>
            <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 6 }}>ATS Resume Scanner</h2>
            <p style={{ fontSize: 13.5, color: 'var(--cp-text-muted)' }}>
              Check your resume keyword match score against any job description before applying.
            </p>
          </div>
          <button type="button" className="cp-btn cp-btn-primary cp-btn-sm" style={{ alignSelf: 'flex-start' }} onClick={() => navigate('/candidate/resume')}>
            Open Resume Tools <ArrowRight size={13} />
          </button>
        </div>
      </div>

      {/* 5. FEATURED COMPANIES */}
      {(() => {
        const BRAND_COLORS = {
          infosys: { bg: '#007CC3', color: '#FFFFFF', label: 'IN' },
          tcs: { bg: '#6900C7', color: '#FFFFFF', label: 'TCS' },
          wipro: { bg: '#341C53', color: '#FFFFFF', label: 'W' },
          accenture: { bg: '#A100FF', color: '#FFFFFF', label: '>' },
          cognizant: { bg: '#0033A0', color: '#FFFFFF', label: 'C' },
          flipkart: { bg: '#2874F0', color: '#FFE500', label: 'Fk' },
          swiggy: { bg: '#FC8019', color: '#FFFFFF', label: 'S' },
          phonepe: { bg: '#5F259F', color: '#FFFFFF', label: 'Pe' },
          zoho: { bg: '#E42527', color: '#FFFFFF', label: 'Z' },
          uber: { bg: '#111827', color: '#FFFFFF', label: 'U' },
          bigbasket: { bg: '#84C225', color: '#FFFFFF', label: 'bb' },
        };
        const getBrandStyle = (name = '') => {
          const lower = name.toLowerCase();
          const key = Object.keys(BRAND_COLORS).find((k) => lower.includes(k));
          if (key) return BRAND_COLORS[key];
          const initials = name
            .split(/\s+/)
            .filter(Boolean)
            .slice(0, 2)
            .map((p) => p[0].toUpperCase())
            .join('') || 'JN';
          return { bg: 'linear-gradient(135deg, #6D28D9, #4F46E5)', color: '#FFFFFF', label: initials };
        };
        const baseCompanies =
          featuredCompanies.length > 0
            ? featuredCompanies.map((c) => ({ id: c.id, name: c.name, logoUrl: c.logoUrl || c.logo || '' }))
            : [
                { id: 'infosys', name: 'Infosys' },
                { id: 'tcs', name: 'TCS Digital' },
                { id: 'wipro', name: 'Wipro' },
                { id: 'accenture', name: 'Accenture' },
                { id: 'cognizant', name: 'Cognizant' },
                { id: 'flipkart', name: 'Flipkart' },
                { id: 'swiggy', name: 'Swiggy' },
                { id: 'phonepe', name: 'PhonePe' },
                { id: 'zoho', name: 'Zoho' },
                { id: 'uber', name: 'Uber' },
              ];
        const displayCompanies = [...baseCompanies, ...baseCompanies.map((c, i) => ({ ...c, id: `${c.id}-dup-${i}` }))];
        return (
          <div className="cp-card" style={{ padding: '20px 22px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h2 style={{ fontSize: 17, fontWeight: 700, margin: 0, color: 'var(--cp-text)' }}>
                Featured Companies
              </h2>
              <button
                type="button"
                onClick={() => navigate('/candidate/companies')}
                style={{ background: 'none', border: 'none', color: 'var(--cp-primary)', fontWeight: 600, fontSize: 13, cursor: 'pointer' }}
              >
                View all →
              </button>
            </div>
            <div
              style={{ position: 'relative' }}
              onMouseEnter={() => setPauseCompaniesScroll(true)}
              onMouseLeave={() => setPauseCompaniesScroll(false)}
            >
              <button
                type="button"
                aria-label="Scroll companies left"
                onClick={() => companiesStripRef.current?.scrollBy({ left: -260, behavior: 'smooth' })}
                style={{ position: 'absolute', left: -12, top: '50%', transform: 'translateY(-50%)', zIndex: 5, width: 30, height: 30, borderRadius: '50%', background: '#FFFFFF', color: 'var(--cp-text)', border: '1px solid var(--cp-border)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', boxShadow: '0 2px 8px rgba(15,23,42,0.08)' }}
              >
                <ChevronLeft size={15} />
              </button>
              <div
                ref={companiesStripRef}
                style={{ display: 'flex', gap: 12, overflowX: 'auto', padding: '4px 6px', scrollBehavior: 'smooth', scrollbarWidth: 'none' }}
              >
                {displayCompanies.map((comp) => {
                  const brand = getBrandStyle(comp.name);
                  return (
                    <button
                      key={comp.id}
                      type="button"
                      onClick={() => navigate(`/candidate/jobs?q=${encodeURIComponent(comp.name)}`)}
                      style={{
                        flex: '0 0 auto',
                        minWidth: 162,
                        padding: '12px 16px',
                        borderRadius: 12,
                        background: '#FFFFFF',
                        border: '1px solid var(--cp-border)',
                        boxShadow: '0 2px 8px rgba(15, 23, 42, 0.04)',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 10,
                        fontSize: 14,
                        fontWeight: 700,
                        color: 'var(--cp-text)',
                        cursor: 'pointer',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {comp.logoUrl ? (
                        <img
                          src={comp.logoUrl}
                          alt={comp.name}
                          style={{ width: 30, height: 30, borderRadius: 8, objectFit: 'contain', background: '#F8FAFC', flexShrink: 0 }}
                        />
                      ) : (
                        <span
                          style={{
                            width: 30,
                            height: 30,
                            borderRadius: 8,
                            background: brand.bg,
                            color: brand.color,
                            fontSize: brand.label.length > 2 ? 10 : 12,
                            fontWeight: 800,
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                          }}
                        >
                          {brand.label}
                        </span>
                      )}
                      <span>{comp.name}</span>
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                aria-label="Scroll companies right"
                onClick={() => companiesStripRef.current?.scrollBy({ left: 260, behavior: 'smooth' })}
                style={{ position: 'absolute', right: -12, top: '50%', transform: 'translateY(-50%)', zIndex: 5, width: 30, height: 30, borderRadius: '50%', background: '#FFFFFF', color: 'var(--cp-text)', border: '1px solid var(--cp-border)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', boxShadow: '0 2px 8px rgba(15,23,42,0.08)' }}
              >
                <ChevronRight size={15} />
              </button>
            </div>
          </div>
        );
      })()}

      {/* 6. DAILY QUIZ CHALLENGE */}
      {quizzes.length > 0 && (
        <div
          className="cp-card jn-grid-dashboard-quiz"
          style={{ background: 'linear-gradient(135deg, #F4EAFE 0%, #FFFFFF 45%, #F4EAFE 100%)', padding: 20, gap: 20 }}
        >
          <div>
            <div style={{ fontSize: 12, fontWeight: 800, color: 'var(--cp-primary)', letterSpacing: '0.04em', marginBottom: 6 }}>
              DAILY QUIZ CHALLENGE
            </div>
            <h2 style={{ fontSize: 18, fontWeight: 700, color: 'var(--cp-text)', marginBottom: 6 }}>
              Practice essential skills in minutes
            </h2>
            <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => navigate('/candidate/interviews')}>
              Explore quizzes
            </button>
          </div>

          <div style={{ position: 'relative', minWidth: 0 }}>
            <button
              type="button"
              aria-label="Scroll quizzes left"
              onClick={() => quizStripRef.current?.scrollBy({ left: -240, behavior: 'smooth' })}
              style={{ position: 'absolute', left: -12, top: '50%', transform: 'translateY(-50%)', zIndex: 5, width: 32, height: 32, borderRadius: '50%', background: '#171B3A', color: '#FFFFFF', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', boxShadow: '0 4px 12px rgba(23,27,58,0.2)' }}
            >
              <ChevronLeft size={16} />
            </button>
            <div ref={quizStripRef} style={{ display: 'flex', alignItems: 'stretch', gap: 12, overflowX: 'auto', paddingBottom: 4, scrollBehavior: 'smooth', scrollbarWidth: 'none' }}>
              {quizzes.map((q) => (
                <div
                  key={q.id}
                  style={{
                    minWidth: 224,
                    flex: '0 0 224px',
                    background: '#FFFFFF',
                    border: '1px solid var(--cp-border)',
                    borderRadius: 14,
                    padding: 14,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: 10,
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 14.5, marginBottom: 6 }}>{q.title}</div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                      {(q.tags || []).slice(0, 3).map((t) => (
                        <span key={t} className="cp-badge cp-badge-neutral">{t}</span>
                      ))}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="cp-btn cp-btn-secondary cp-btn-sm"
                    onClick={() => navigate(`/candidate/quiz/${encodeURIComponent(q.title)}`)}
                  >
                    Start now
                  </button>
                </div>
              ))}
            </div>
            <button
              type="button"
              aria-label="Scroll quizzes right"
              onClick={() => quizStripRef.current?.scrollBy({ left: 240, behavior: 'smooth' })}
              style={{ position: 'absolute', right: -10, top: '50%', transform: 'translateY(-50%)', zIndex: 5, width: 32, height: 32, borderRadius: '50%', background: '#171B3A', color: '#FFFFFF', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', boxShadow: '0 4px 12px rgba(23,27,58,0.2)' }}
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
