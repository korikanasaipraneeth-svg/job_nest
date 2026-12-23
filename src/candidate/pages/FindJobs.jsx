import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  Bookmark,
  CheckCircle2,
  MapPin,
  Briefcase,
  Wallet,
  Building2,
  ThumbsUp,
  MessageSquare,
  Share2,
  Sparkles,
  X,
  FileText,
  Send,
  SlidersHorizontal,
  ExternalLink,
  Clock,
  Users,
  TrendingUp,
  AlertCircle,
} from 'lucide-react';
import { useCandidateAuth } from '../context/CandidateAuthContext';

function computeJobMatchDetails(candidate, job) {
  if (!candidate) {
    return { score: null, matchedSkills: [], missingSkills: job.skills || [], locMatch: false };
  }
  const candSkills = new Set(
    (candidate.skills || []).map((s) => String(s).trim().toLowerCase()).filter(Boolean)
  );
  const jobSkills = (job.skills || []).map((s) => String(s).trim()).filter(Boolean);
  const matchedSkills = jobSkills.filter((s) => candSkills.has(s.toLowerCase()));
  const missingSkills = jobSkills.filter((s) => !candSkills.has(s.toLowerCase()));
  const skillScore = jobSkills.length ? matchedSkills.length / jobSkills.length : 0.5;

  const candRole = String(
    candidate.headline || candidate.preferredRoles || candidate.currentDesignation || ''
  ).toLowerCase();
  const jobTitle = String(job.title || '').toLowerCase();
  const roleWords = candRole.split(/\W+/).filter((w) => w.length > 2);
  const roleMatch = roleWords.some((w) => jobTitle.includes(w)) ? 1 : 0;

  const candLoc = String(candidate.location || '').toLowerCase().split(',')[0].trim();
  const jobLoc = String(job.location || '').toLowerCase();
  const locMatch = jobLoc.includes('remote') || (Boolean(candLoc) && jobLoc.includes(candLoc));
  const locScore = locMatch ? 1 : 0.25;

  const total = Math.round((skillScore * 0.55 + roleMatch * 0.25 + locScore * 0.2) * 100);
  return {
    score: Math.min(99, Math.max(45, total)),
    matchedSkills,
    missingSkills,
    locMatch,
  };
}

function getInitials(name = '') {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('') || 'JN';
}

export default function FindJobs() {
  const { apiFetch, candidate } = useCandidateAuth();
  const [jobs, setJobs] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [applications, setApplications] = useState([]);
  const [resumes, setResumes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Search & Filters
  const [query, setQuery] = useState('');
  const [workMode, setWorkMode] = useState('All');
  const [empType, setEmpType] = useState('All');
  const [savedOnly, setSavedOnly] = useState(false);
  const [sortBy, setSortBy] = useState('match');

  // Social interactions (optimistic/local + backend)
  const [likedJobs, setLikedJobs] = useState({});
  const [openComments, setOpenComments] = useState({});
  const [commentInputs, setCommentInputs] = useState({});
  const [jobComments, setJobComments] = useState({});

  // Job Details & Application Modal
  const [detailJob, setDetailJob] = useState(null);
  const [applyModalJob, setApplyModalJob] = useState(null);
  const [selectedResumeId, setSelectedResumeId] = useState('');
  const [coverLetter, setCoverLetter] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState({ type: '', text: '' });

  const showToast = (text, type = 'success') => {
    setToast({ type, text });
    setTimeout(() => setToast({ type: '', text: '' }), 3500);
  };

  const loadAll = async () => {
    setLoading(true);
    setError('');
    try {
      const [jobsRes, compRes, appRes, resRes] = await Promise.all([
        apiFetch('/api/candidate/jobs'),
        apiFetch('/api/candidate/companies').catch(() => ({ companies: [] })),
        apiFetch('/api/candidate/applications').catch(() => ({ applications: [] })),
        apiFetch('/api/candidate/resumes').catch(() => ({ resumes: [] })),
      ]);
      setJobs(jobsRes.jobs || []);
      setCompanies(compRes.companies || []);
      setApplications(appRes.applications || []);
      const resList = resRes.resumes || [];
      setResumes(resList);
      if (resList.length && !selectedResumeId) {
        setSelectedResumeId(resList[0].id);
      }
    } catch (err) {
      setError(err.message || 'Failed to load jobs feed.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [apiFetch]);

  const appliedJobIds = useMemo(
    () => new Set(applications.filter((a) => a.status !== 'Withdrawn').map((a) => a.jobId)),
    [applications]
  );

  const enrichedJobs = useMemo(() => {
    return jobs
      .map((j) => {
        const match = computeJobMatchDetails(candidate, j);
        const comp = companies.find((c) => c.id === j.companyId || c.name === j.company);
        return {
          ...j,
          matchScore: match.score,
          matchedSkills: match.matchedSkills,
          missingSkills: match.missingSkills,
          locMatch: match.locMatch,
          companyObj: comp || null,
          isFollowed: Boolean(comp?.isFollowing),
          hasApplied: appliedJobIds.has(j.id),
        };
      })
      .filter((j) => {
        const q = query.trim().toLowerCase();
        const matchesQ =
          !q ||
          j.title.toLowerCase().includes(q) ||
          j.company.toLowerCase().includes(q) ||
          j.location.toLowerCase().includes(q) ||
          (j.skills || []).some((s) => s.toLowerCase().includes(q));
        const matchesMode = workMode === 'All' || j.workMode === workMode;
        const matchesType = empType === 'All' || j.employmentType === empType;
        const matchesSaved = !savedOnly || Boolean(j.isSaved);
        return matchesQ && matchesMode && matchesType && matchesSaved;
      })
      .sort((a, b) => {
        if (sortBy === 'newest') {
          return String(b.postedAt || '').localeCompare(String(a.postedAt || ''));
        }
        return (b.matchScore || 0) - (a.matchScore || 0);
      });
  }, [jobs, companies, candidate, appliedJobIds, query, workMode, empType, savedOnly, sortBy]);

  const trendingSkills = useMemo(() => {
    const counts = {};
    jobs.forEach((j) => {
      (j.skills || []).forEach((s) => {
        counts[s] = (counts[s] || 0) + 1;
      });
    });
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([skill]) => skill);
  }, [jobs]);

  const handleToggleSave = async (jobId) => {
    try {
      await apiFetch(`/api/candidate/saved-jobs/${jobId}`, { method: 'POST' });
      setJobs((prev) => prev.map((j) => (j.id === jobId ? { ...j, isSaved: !j.isSaved } : j)));
      showToast('Updated saved jobs.');
    } catch (err) {
      showToast(err.message || 'Could not update saved job.', 'error');
    }
  };

  const handleToggleFollow = async (companyId, companyName) => {
    if (!companyId) {
      showToast(`Followed ${companyName} updates.`);
      return;
    }
    try {
      await apiFetch(`/api/candidate/companies/${companyId}/toggle-follow`, { method: 'POST' });
      setCompanies((prev) =>
        prev.map((c) => (c.id === companyId ? { ...c, isFollowing: !c.isFollowing } : c))
      );
      showToast(`Updated follow status for ${companyName}.`);
    } catch (err) {
      showToast(err.message || 'Could not update follow status.', 'error');
    }
  };

  const handleSubmitApplication = async (e) => {
    e.preventDefault();
    if (!applyModalJob) return;
    setSubmitting(true);
    try {
      await apiFetch('/api/candidate/applications', {
        method: 'POST',
        body: JSON.stringify({
          jobId: applyModalJob.id,
          resumeId: selectedResumeId || undefined,
          coverLetter: coverLetter.trim() || undefined,
        }),
      });
      showToast(`Application submitted for ${applyModalJob.title}!`);
      setApplyModalJob(null);
      setDetailJob(null);
      setCoverLetter('');
      loadAll();
    } catch (err) {
      showToast(err.message || 'Failed to submit application.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddComment = (jobId) => {
    const text = (commentInputs[jobId] || '').trim();
    if (!text) return;
    setJobComments((prev) => ({
      ...prev,
      [jobId]: [
        ...(prev[jobId] || []),
        {
          id: Date.now(),
          author: candidate?.fullName || 'You',
          text,
          time: 'Just now',
        },
      ],
    }));
    setCommentInputs((prev) => ({ ...prev, [jobId]: '' }));
  };

  const clearFilters = () => {
    setQuery('');
    setWorkMode('All');
    setEmpType('All');
    setSavedOnly(false);
    setSortBy('match');
  };

  const savedCount = jobs.filter((j) => j.isSaved).length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {toast.text && (
        <div className={`cp-alert ${toast.type === 'error' ? 'cp-alert-error' : 'cp-alert-success'}`}>
          {toast.type === 'error' ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}
          <span>{toast.text}</span>
        </div>
      )}

      {/* Search & Filter Header */}
      <div className="cp-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
          <div className="cp-input-wrap" style={{ flex: 1, minWidth: 240 }}>
            <Search size={16} className="cp-input-icon" />
            <input
              className="cp-input has-icon"
              placeholder="Search jobs by title, skill, company, or city..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <select className="cp-select" style={{ width: 145 }} value={workMode} onChange={(e) => setWorkMode(e.target.value)}>
            <option value="All">All Work Modes</option>
            <option value="Remote">Remote</option>
            <option value="Hybrid">Hybrid</option>
            <option value="On-site">On-site</option>
          </select>
          <select className="cp-select" style={{ width: 145 }} value={empType} onChange={(e) => setEmpType(e.target.value)}>
            <option value="All">All Job Types</option>
            <option value="Full-time">Full-time</option>
            <option value="Internship">Internship</option>
            <option value="Part-time">Part-time</option>
            <option value="Contract">Contract</option>
          </select>
          <select className="cp-select" style={{ width: 150 }} value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
            <option value="match">Sort: Best Match</option>
            <option value="newest">Sort: Newest</option>
          </select>
          {(query || workMode !== 'All' || empType !== 'All' || savedOnly) && (
            <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={clearFilters}>
              Clear All
            </button>
          )}
        </div>
      </div>

      {/* Three-Column LinkedIn-Style Feed Layout */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(220px, 260px) minmax(0, 1fr) minmax(240px, 280px)',
          gap: 18,
          alignItems: 'start',
        }}
        className="jobs-feed-grid"
      >
        {/* LEFT SIDEBAR: Profile Summary & Quick Filters */}
        <aside style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="cp-card" style={{ padding: 0, overflow: 'hidden' }}>
            <div style={{ height: 56, background: 'linear-gradient(135deg, #7000C8 0%, #9D4EDD 100%)' }} />
            <div style={{ padding: '0 16px 16px', marginTop: -26 }}>
              <div
                style={{
                  width: 52,
                  height: 52,
                  borderRadius: '50%',
                  background: '#fff',
                  border: '3px solid #fff',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 700,
                  color: '#7000C8',
                  fontSize: 18,
                }}
              >
                {getInitials(candidate?.fullName || 'Candidate')}
              </div>
              <h3 style={{ margin: '10px 0 2px', fontSize: 15, fontWeight: 700, color: '#172033' }}>
                {candidate?.fullName || 'JobNest Candidate'}
              </h3>
              <p style={{ margin: 0, fontSize: 12, color: '#667085' }}>
                {candidate?.headline || candidate?.preferredRoles || 'Open to new opportunities'}
              </p>
              <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid var(--cp-border)', fontSize: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <span style={{ color: '#667085' }}>Saved Jobs</span>
                  <strong style={{ color: '#7000C8' }}>{savedCount}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <span style={{ color: '#667085' }}>Applications</span>
                  <strong style={{ color: '#172033' }}>{applications.length}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#667085' }}>Profile Match</span>
                  <strong style={{ color: '#059669' }}>Active</strong>
                </div>
              </div>
            </div>
          </div>

          <div className="cp-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: '#172033', display: 'flex', alignItems: 'center', gap: 6 }}>
              <SlidersHorizontal size={14} /> Quick Filters
            </div>
            <button
              type="button"
              className={`cp-btn cp-btn-sm ${savedOnly ? 'cp-btn-primary' : 'cp-btn-secondary'}`}
              style={{ justifyContent: 'flex-start' }}
              onClick={() => setSavedOnly((v) => !v)}
            >
              <Bookmark size={14} /> Saved Jobs ({savedCount})
            </button>
            <button
              type="button"
              className={`cp-btn cp-btn-sm ${workMode === 'Remote' ? 'cp-btn-primary' : 'cp-btn-secondary'}`}
              style={{ justifyContent: 'flex-start' }}
              onClick={() => setWorkMode(workMode === 'Remote' ? 'All' : 'Remote')}
            >
              <MapPin size={14} /> Remote Only
            </button>
            <button
              type="button"
              className={`cp-btn cp-btn-sm ${empType === 'Internship' ? 'cp-btn-primary' : 'cp-btn-secondary'}`}
              style={{ justifyContent: 'flex-start' }}
              onClick={() => setEmpType(empType === 'Internship' ? 'All' : 'Internship')}
            >
              <Briefcase size={14} /> Internships
            </button>
          </div>
        </aside>

        {/* CENTER FEED: Vertical Social Recruitment Posts */}
        <main style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {loading ? (
            <div className="cp-card" style={{ textAlign: 'center', padding: 36, color: '#667085' }}>
              Loading personalized job feed...
            </div>
          ) : error ? (
            <div className="cp-alert cp-alert-error">
              <AlertCircle size={16} /> <span>{error}</span>
            </div>
          ) : enrichedJobs.length === 0 ? (
            <div className="cp-card" style={{ textAlign: 'center', padding: 36 }}>
              <h3 style={{ margin: '0 0 6px', fontSize: 16, color: '#172033' }}>No matching jobs found</h3>
              <p style={{ margin: '0 0 14px', fontSize: 13, color: '#667085' }}>
                Try adjusting your search keywords or clearing active filters.
              </p>
              <button type="button" className="cp-btn cp-btn-primary cp-btn-sm" onClick={clearFilters}>
                Reset Filters
              </button>
            </div>
          ) : (
            enrichedJobs.map((job) => {
              const isLiked = Boolean(likedJobs[job.id]);
              const comments = jobComments[job.id] || [];
              return (
                <article key={job.id} className="cp-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {/* Post Header */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                    <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                      <div
                        style={{
                          width: 44,
                          height: 44,
                          borderRadius: 10,
                          background: '#F6EDFF',
                          color: '#7000C8',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontWeight: 700,
                          fontSize: 15,
                          flexShrink: 0,
                        }}
                      >
                        {getInitials(job.company)}
                      </div>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                          <span style={{ fontWeight: 700, fontSize: 14, color: '#172033' }}>{job.company}</span>
                          <CheckCircle2 size={14} color="#7000C8" />
                          {job.matchScore && (
                            <span
                              style={{
                                fontSize: 11,
                                fontWeight: 700,
                                padding: '2px 8px',
                                borderRadius: 999,
                                background: '#F6EDFF',
                                color: '#7000C8',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 4,
                              }}
                            >
                              <Sparkles size={11} /> {job.matchScore}% Match
                            </span>
                          )}
                        </div>
                        <div style={{ fontSize: 12, color: '#667085', display: 'flex', alignItems: 'center', gap: 6, marginTop: 2 }}>
                          <span>{job.industry || 'Hiring'}</span>
                          <span>•</span>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                            <Clock size={11} /> {job.postedAt || 'Recent'}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <button
                        type="button"
                        className="cp-btn cp-btn-secondary cp-btn-sm"
                        onClick={() => handleToggleFollow(job.companyObj?.id, job.company)}
                      >
                        {job.isFollowed ? 'Following' : '+ Follow'}
                      </button>
                      <button
                        type="button"
                        className="cp-btn cp-btn-secondary cp-btn-sm"
                        title={job.isSaved ? 'Remove from saved' : 'Save job'}
                        onClick={() => handleToggleSave(job.id)}
                      >
                        <Bookmark size={14} fill={job.isSaved ? 'var(--cp-primary)' : 'none'} />
                      </button>
                    </div>
                  </div>

                  {/* Announcement & Job Card Body */}
                  <div>
                    <p style={{ margin: '0 0 10px', fontSize: 13.5, color: '#344054', lineHeight: 1.5 }}>
                      {job.description}
                    </p>
                    <div
                      style={{
                        border: '1px solid var(--cp-border)',
                        borderRadius: 12,
                        padding: 14,
                        background: '#FAFAFC',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10, flexWrap: 'wrap' }}>
                        <div>
                          <h3
                            style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#172033', cursor: 'pointer' }}
                            onClick={() => setDetailJob(job)}
                          >
                            {job.title}
                          </h3>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 6, fontSize: 12.5, color: '#475467' }}>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                              <MapPin size={13} /> {job.location} ({job.workMode})
                            </span>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                              <Briefcase size={13} /> {job.experience} • {job.employmentType}
                            </span>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontWeight: 600, color: '#172033' }}>
                              <Wallet size={13} /> {job.salary}
                            </span>
                          </div>
                        </div>

                        <div style={{ display: 'flex', gap: 8 }}>
                          <button
                            type="button"
                            className="cp-btn cp-btn-secondary cp-btn-sm"
                            onClick={() => setDetailJob(job)}
                          >
                            View Details
                          </button>
                          {job.hasApplied ? (
                            <span
                              style={{
                                fontSize: 12,
                                fontWeight: 700,
                                padding: '6px 12px',
                                borderRadius: 8,
                                background: '#ECFDF3',
                                color: '#027A48',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 4,
                              }}
                            >
                              <CheckCircle2 size={14} /> Applied
                            </span>
                          ) : (
                            <button
                              type="button"
                              className="cp-btn cp-btn-primary cp-btn-sm"
                              onClick={() => setApplyModalJob(job)}
                            >
                              Apply Now
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Skills */}
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
                        {(job.skills || []).map((skill) => {
                          const isMatched = job.matchedSkills.includes(skill);
                          return (
                            <span
                              key={skill}
                              style={{
                                fontSize: 11.5,
                                padding: '3px 9px',
                                borderRadius: 999,
                                background: isMatched ? '#F6EDFF' : '#fff',
                                color: isMatched ? '#7000C8' : '#475467',
                                border: `1px solid ${isMatched ? '#D8B4FE' : 'var(--cp-border)'}`,
                                fontWeight: isMatched ? 600 : 500,
                              }}
                            >
                              {skill}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Social Action Bar */}
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      paddingTop: 8,
                      borderTop: '1px solid var(--cp-border)',
                      gap: 8,
                    }}
                  >
                    <button
                      type="button"
                      className="cp-btn cp-btn-secondary cp-btn-sm"
                      style={{ flex: 1, justifyContent: 'center', color: isLiked ? '#7000C8' : undefined }}
                      onClick={() => setLikedJobs((prev) => ({ ...prev, [job.id]: !prev[job.id] }))}
                    >
                      <ThumbsUp size={14} /> {isLiked ? 'Liked' : 'Like'}
                    </button>
                    <button
                      type="button"
                      className="cp-btn cp-btn-secondary cp-btn-sm"
                      style={{ flex: 1, justifyContent: 'center' }}
                      onClick={() => setOpenComments((prev) => ({ ...prev, [job.id]: !prev[job.id] }))}
                    >
                      <MessageSquare size={14} /> Comment {comments.length > 0 ? `(${comments.length})` : ''}
                    </button>
                    <button
                      type="button"
                      className="cp-btn cp-btn-secondary cp-btn-sm"
                      style={{ flex: 1, justifyContent: 'center' }}
                      onClick={() => {
                        navigator.clipboard?.writeText(`${window.location.origin}/candidate/jobs?q=${encodeURIComponent(job.title)}`);
                        showToast('Job link copied to clipboard!');
                      }}
                    >
                      <Share2 size={14} /> Share
                    </button>
                  </div>

                  {/* Expandable Comments */}
                  {openComments[job.id] && (
                    <div style={{ paddingTop: 8, borderTop: '1px dashed var(--cp-border)', display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <input
                          className="cp-input"
                          placeholder="Ask a question or leave a comment..."
                          value={commentInputs[job.id] || ''}
                          onChange={(e) => setCommentInputs((prev) => ({ ...prev, [job.id]: e.target.value }))}
                          onKeyDown={(e) => e.key === 'Enter' && handleAddComment(job.id)}
                        />
                        <button type="button" className="cp-btn cp-btn-primary cp-btn-sm" onClick={() => handleAddComment(job.id)}>
                          <Send size={13} />
                        </button>
                      </div>
                      {comments.map((c) => (
                        <div key={c.id} style={{ fontSize: 12.5, background: '#F8F9FC', padding: '8px 10px', borderRadius: 8 }}>
                          <strong>{c.author}</strong> <span style={{ color: '#667085', fontSize: 11 }}>• {c.time}</span>
                          <div style={{ marginTop: 2, color: '#344054' }}>{c.text}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </article>
              );
            })
          )}
        </main>

        {/* RIGHT SIDEBAR: Companies, Trending Skills & Recent Activity */}
        <aside style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="cp-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ fontSize: 13.5, fontWeight: 700, color: '#172033', display: 'flex', alignItems: 'center', gap: 6 }}>
              <Building2 size={15} color="#7000C8" /> Recommended Companies
            </div>
            {companies.slice(0, 4).map((c) => (
              <div key={c.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: '#172033', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {c.name}
                  </div>
                  <div style={{ fontSize: 11.5, color: '#667085' }}>{c.industry || 'Enterprise'}</div>
                </div>
                <button
                  type="button"
                  className="cp-btn cp-btn-secondary cp-btn-sm"
                  onClick={() => handleToggleFollow(c.id, c.name)}
                >
                  {c.isFollowing ? 'Following' : 'Follow'}
                </button>
              </div>
            ))}
            <Link to="/candidate/companies" style={{ fontSize: 12, fontWeight: 600, color: '#7000C8', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              View all companies <ExternalLink size={12} />
            </Link>
          </div>

          <div className="cp-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ fontSize: 13.5, fontWeight: 700, color: '#172033', display: 'flex', alignItems: 'center', gap: 6 }}>
              <TrendingUp size={15} color="#7000C8" /> Trending Skills
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {trendingSkills.map((skill) => (
                <button
                  key={skill}
                  type="button"
                  onClick={() => setQuery(skill)}
                  style={{
                    fontSize: 11.5,
                    padding: '4px 10px',
                    borderRadius: 999,
                    border: '1px solid var(--cp-border)',
                    background: query.toLowerCase() === skill.toLowerCase() ? '#F6EDFF' : '#fff',
                    color: query.toLowerCase() === skill.toLowerCase() ? '#7000C8' : '#344054',
                    cursor: 'pointer',
                  }}
                >
                  {skill}
                </button>
              ))}
            </div>
          </div>

          <div className="cp-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ fontSize: 13.5, fontWeight: 700, color: '#172033', display: 'flex', alignItems: 'center', gap: 6 }}>
              <Users size={15} color="#7000C8" /> Recent Applications
            </div>
            {applications.length === 0 ? (
              <p style={{ margin: 0, fontSize: 12, color: '#667085' }}>No applications submitted yet.</p>
            ) : (
              applications.slice(0, 3).map((app) => (
                <div key={app.id} style={{ fontSize: 12, paddingBottom: 8, borderBottom: '1px solid var(--cp-border)' }}>
                  <div style={{ fontWeight: 600, color: '#172033' }}>{app.jobTitle || 'Role'}</div>
                  <div style={{ color: '#667085', display: 'flex', justifyContent: 'space-between', marginTop: 2 }}>
                    <span>{app.company || 'Company'}</span>
                    <span style={{ color: '#7000C8', fontWeight: 600 }}>{app.status}</span>
                  </div>
                </div>
              ))
            )}
            <Link to="/candidate/applications" style={{ fontSize: 12, fontWeight: 600, color: '#7000C8', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              Track all applications <ExternalLink size={12} />
            </Link>
          </div>
        </aside>
      </div>

      {/* Job Details Modal */}
      {detailJob && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.55)',
            zIndex: 60,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          }}
          onClick={() => setDetailJob(null)}
        >
          <div
            className="cp-card"
            style={{ maxWidth: 680, width: '100%', maxHeight: '88vh', overflowY: 'auto', position: 'relative' }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setDetailJob(null)}
              style={{ position: 'absolute', top: 14, right: 14, background: 'none', border: 'none', cursor: 'pointer' }}
            >
              <X size={20} color="#667085" />
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
              <div style={{ width: 48, height: 48, borderRadius: 12, background: '#F6EDFF', color: '#7000C8', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700 }}>
                {getInitials(detailJob.company)}
              </div>
              <div>
                <h2 style={{ margin: 0, fontSize: 20, fontWeight: 700, color: '#172033' }}>{detailJob.title}</h2>
                <div style={{ fontSize: 13, color: '#667085' }}>
                  {detailJob.company} • {detailJob.location} ({detailJob.workMode})
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginBottom: 16, fontSize: 13, color: '#344054' }}>
              <span><strong>Salary:</strong> {detailJob.salary}</span>
              <span><strong>Experience:</strong> {detailJob.experience}</span>
              <span><strong>Type:</strong> {detailJob.employmentType}</span>
              {detailJob.deadline && <span><strong>Deadline:</strong> {detailJob.deadline}</span>}
            </div>

            {detailJob.matchScore && (
              <div style={{ background: '#F6EDFF', borderRadius: 10, padding: 12, marginBottom: 16, fontSize: 12.5 }}>
                <strong style={{ color: '#7000C8' }}>Intelligent Match: {detailJob.matchScore}%</strong>
                <div style={{ marginTop: 4, color: '#344054' }}>
                  Matched Skills: {detailJob.matchedSkills.length ? detailJob.matchedSkills.join(', ') : 'None yet'}
                  {detailJob.missingSkills.length > 0 && ` • To Improve: ${detailJob.missingSkills.join(', ')}`}
                </div>
              </div>
            )}

            <h4 style={{ margin: '0 0 6px', fontSize: 14, color: '#172033' }}>Job Description</h4>
            <p style={{ margin: '0 0 14px', fontSize: 13.5, color: '#475467', lineHeight: 1.6 }}>{detailJob.description}</p>

            {Array.isArray(detailJob.responsibilities) && detailJob.responsibilities.length > 0 && (
              <>
                <h4 style={{ margin: '0 0 6px', fontSize: 14, color: '#172033' }}>Responsibilities</h4>
                <ul style={{ margin: '0 0 16px', paddingLeft: 18, fontSize: 13.5, color: '#475467', lineHeight: 1.6 }}>
                  {detailJob.responsibilities.map((r, idx) => (
                    <li key={idx}>{r}</li>
                  ))}
                </ul>
              </>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, paddingTop: 12, borderTop: '1px solid var(--cp-border)' }}>
              <button type="button" className="cp-btn cp-btn-secondary" onClick={() => handleToggleSave(detailJob.id)}>
                <Bookmark size={14} fill={detailJob.isSaved ? 'var(--cp-primary)' : 'none'} /> {detailJob.isSaved ? 'Saved' : 'Save Job'}
              </button>
              {detailJob.hasApplied ? (
                <span className="cp-btn cp-btn-secondary" style={{ color: '#027A48', borderColor: '#A6F4C5' }}>
                  <CheckCircle2 size={14} /> Already Applied
                </span>
              ) : (
                <button type="button" className="cp-btn cp-btn-primary" onClick={() => setApplyModalJob(detailJob)}>
                  Apply Now
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Application Submission Modal */}
      {applyModalJob && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.6)',
            zIndex: 70,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          }}
          onClick={() => setApplyModalJob(null)}
        >
          <form
            className="cp-card"
            style={{ maxWidth: 520, width: '100%', position: 'relative', display: 'flex', flexDirection: 'column', gap: 14 }}
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSubmitApplication}
          >
            <button
              type="button"
              onClick={() => setApplyModalJob(null)}
              style={{ position: 'absolute', top: 14, right: 14, background: 'none', border: 'none', cursor: 'pointer' }}
            >
              <X size={20} color="#667085" />
            </button>
            <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: '#172033' }}>
              Apply to {applyModalJob.title}
            </h3>
            <div style={{ fontSize: 13, color: '#667085' }}>{applyModalJob.company} • {applyModalJob.location}</div>

            <div>
              <label style={{ display: 'block', fontSize: 12.5, fontWeight: 600, marginBottom: 6 }}>
                <FileText size={13} style={{ verticalAlign: 'middle', marginRight: 4 }} /> Select Resume
              </label>
              {resumes.length > 0 ? (
                <select className="cp-select" value={selectedResumeId} onChange={(e) => setSelectedResumeId(e.target.value)}>
                  {resumes.map((r) => (
                    <option key={r.id} value={r.id}>{r.title || r.fileName || 'Resume'}</option>
                  ))}
                </select>
              ) : (
                <div style={{ fontSize: 12, color: '#667085', background: '#F8F9FC', padding: 10, borderRadius: 8 }}>
                  Your candidate profile will be submitted. You can also upload resumes in <Link to="/candidate/resumes">Resume Tools</Link>.
                </div>
              )}
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 12.5, fontWeight: 600, marginBottom: 6 }}>
                Cover Letter (Optional)
              </label>
              <textarea
                className="cp-input"
                rows={4}
                placeholder="Share why you are a great fit for this role..."
                value={coverLetter}
                onChange={(e) => setCoverLetter(e.target.value)}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button type="button" className="cp-btn cp-btn-secondary" onClick={() => setApplyModalJob(null)}>
                Cancel
              </button>
              <button type="submit" className="cp-btn cp-btn-primary" disabled={submitting}>
                {submitting ? 'Submitting...' : 'Confirm & Submit Application'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
