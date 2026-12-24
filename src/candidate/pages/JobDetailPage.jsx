import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  Bookmark,
  Briefcase,
  CheckCircle2,
  ChevronRight,
  Clock,
  Flag,
  MapPin,
  Sparkles,
  Wallet,
  Zap,
} from 'lucide-react';
import { useCandidateAuth } from '../context/CandidateAuthContext';
import ApplicationWizardModal from '../components/ApplicationWizardModal';
import { syncJobPostingJsonLd } from '../../utils/jobSeo';

function getInitials(name = '') {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0].toUpperCase())
      .join('') || 'JN'
  );
}

function computeMatch(candidate, job) {
  if (!candidate || !job) return { score: null, matchedSkills: [], missingSkills: job?.skills || [] };
  const candSkills = new Set(
    (candidate.skills || []).map((s) => String(s).trim().toLowerCase()).filter(Boolean)
  );
  const jobSkills = (job.skills || []).map((s) => String(s).trim()).filter(Boolean);
  const matchedSkills = jobSkills.filter((s) => candSkills.has(s.toLowerCase()));
  const missingSkills = jobSkills.filter((s) => !candSkills.has(s.toLowerCase()));
  const skillScore = jobSkills.length ? matchedSkills.length / jobSkills.length : 0.5;
  const candLoc = String(candidate.location || '').toLowerCase().split(',')[0].trim();
  const jobLoc = String(job.location || '').toLowerCase();
  const locScore = jobLoc.includes('remote') || (candLoc && jobLoc.includes(candLoc)) ? 1 : 0.25;
  const score = Math.min(99, Math.max(45, Math.round((skillScore * 0.75 + locScore * 0.25) * 100)));
  return { score, matchedSkills, missingSkills };
}

export default function JobDetailPage() {
  const { jobId } = useParams();
  const navigate = useNavigate();
  const { apiFetch, candidate } = useCandidateAuth();

  const [jobs, setJobs] = useState([]);
  const [applications, setApplications] = useState([]);
  const [resumes, setResumes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showStickyBar, setShowStickyBar] = useState(false);
  const [applyModalOpen, setApplyModalOpen] = useState(false);
  const [quickApplying, setQuickApplying] = useState(false);
  const [toast, setToast] = useState({ type: '', text: '' });

  const showToast = (text, type = 'success') => {
    setToast({ type, text });
    setTimeout(() => setToast({ type: '', text: '' }), 3200);
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [jobsRes, appRes, resRes] = await Promise.all([
        apiFetch('/api/candidate/jobs'),
        apiFetch('/api/candidate/applications').catch(() => ({ applications: [] })),
        apiFetch('/api/candidate/resumes').catch(() => ({ resumes: [] })),
      ]);
      setJobs(jobsRes.jobs || []);
      setApplications(appRes.applications || []);
      setResumes(resRes.resumes || []);
    } finally {
      setLoading(false);
    }
  }, [apiFetch]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    const onScroll = () => setShowStickyBar(window.scrollY > 240);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const job = useMemo(() => jobs.find((j) => j.id === jobId) || null, [jobs, jobId]);

  useEffect(() => {
    syncJobPostingJsonLd(job);
    return () => syncJobPostingJsonLd(null);
  }, [job]);

  const appliedJobIds = useMemo(
    () => new Set(applications.filter((a) => a.status !== 'Withdrawn').map((a) => a.jobId)),
    [applications]
  );

  const match = useMemo(() => computeMatch(candidate, job), [candidate, job]);

  const similarJobs = useMemo(() => {
    if (!job) return [];
    const jobSkills = new Set((job.skills || []).map((s) => s.toLowerCase()));
    return jobs
      .filter((j) => j.id !== job.id)
      .map((j) => {
        const overlap = (j.skills || []).filter((s) => jobSkills.has(s.toLowerCase())).length;
        const sameInd = j.industry && j.industry === job.industry ? 1 : 0;
        return { ...j, simScore: overlap * 2 + sameInd };
      })
      .sort((a, b) => b.simScore - a.simScore)
      .slice(0, 4);
  }, [jobs, job]);

  const hasApplied = job ? appliedJobIds.has(job.id) : false;

  const handleToggleSave = async (targetId) => {
    try {
      await apiFetch(`/api/candidate/saved-jobs/${targetId}`, { method: 'POST' });
      setJobs((prev) => prev.map((j) => (j.id === targetId ? { ...j, isSaved: !j.isSaved } : j)));
      showToast('Updated saved jobs.');
    } catch (err) {
      showToast(err?.message || 'Could not update saved job.', 'error');
    }
  };

  const handleQuickApply = async () => {
    if (!job) return;
    setQuickApplying(true);
    try {
      const defaultResume = resumes.find((r) => r.isDefault) || resumes[0];
      const res = await apiFetch('/api/candidate/applications', {
        method: 'POST',
        body: JSON.stringify({
          jobId: job.id,
          resumeId: defaultResume?.id || '',
          coverLetter: `Quick application submitted via JobNest (${candidate?.fullName || 'Candidate'}).`,
        }),
      });
      if (res.application) {
        setApplications((prev) => [res.application, ...prev]);
      } else {
        await loadData();
      }
      showToast(`Applied to ${job.title} at ${job.company}!`);
    } catch (err) {
      showToast(err?.message || 'Could not submit quick application.', 'error');
    } finally {
      setQuickApplying(false);
    }
  };

  if (loading) {
    return <div className="cp-card" style={{ padding: 36, textAlign: 'center', color: 'var(--cp-text-muted)' }}>Loading job details...</div>;
  }

  if (!job) {
    return (
      <div className="cp-card" style={{ padding: 40, textAlign: 'center' }}>
        <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 8 }}>Job not found</h2>
        <p style={{ fontSize: 13.5, color: 'var(--cp-text-muted)', marginBottom: 16 }}>
          This job listing may have been closed or removed.
        </p>
        <button type="button" className="cp-btn cp-btn-primary" onClick={() => navigate('/candidate/jobs')}>
          Browse All Jobs
        </button>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {toast.text && (
        <div
          style={{
            position: 'fixed',
            bottom: 24,
            right: 24,
            zIndex: 95,
            padding: '10px 16px',
            borderRadius: 10,
            background: toast.type === 'error' ? 'var(--cp-error)' : '#172033',
            color: '#FFFFFF',
            fontSize: 13,
            fontWeight: 600,
            boxShadow: 'var(--cp-shadow-md)',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
          }}
        >
          {toast.type === 'error' ? <AlertCircle size={15} /> : <CheckCircle2 size={15} />}
          <span>{toast.text}</span>
        </div>
      )}

      {/* STICKY COMPACT ACTION BAR (pins beneath fixed 64px navbar) */}
      {showStickyBar && (
        <div
          style={{
            position: 'fixed',
            top: 64,
            left: 0,
            right: 0,
            zIndex: 45,
            background: '#FFFFFF',
            borderBottom: '1px solid var(--cp-border)',
            boxShadow: '0 4px 16px rgba(15, 23, 42, 0.06)',
          }}
        >
          <div style={{ maxWidth: 1200, margin: '0 auto', padding: '10px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
              <div style={{ width: 38, height: 38, borderRadius: 10, background: 'var(--cp-lavender)', color: 'var(--cp-primary)', fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                {getInitials(job.company)}
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontWeight: 700, fontSize: 15, color: 'var(--cp-text)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {job.title}
                </div>
                <div style={{ fontSize: 12.5, color: 'var(--cp-text-muted)' }}>{job.company} • {job.location}</div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => handleToggleSave(job.id)}>
                <Bookmark size={14} fill={job.isSaved ? 'var(--cp-primary)' : 'none'} /> {job.isSaved ? 'Saved' : 'Save'}
              </button>
              {hasApplied ? (
                <span style={{ fontSize: 12.5, fontWeight: 700, padding: '7px 14px', borderRadius: 999, background: 'var(--cp-mint)', color: 'var(--cp-secondary)' }}>
                  Applied ✓
                </span>
              ) : (
                <button type="button" className="cp-btn cp-btn-primary cp-btn-sm" onClick={() => setApplyModalOpen(true)} style={{ borderRadius: 999 }}>
                  Apply Now
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 0. BREADCRUMB */}
      <nav aria-label="Breadcrumb" style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5, color: 'var(--cp-text-muted)' }}>
        <Link to="/candidate/dashboard" style={{ color: 'var(--cp-text-muted)', textDecoration: 'none' }}>Home</Link>
        <ChevronRight size={13} />
        <Link to="/candidate/jobs" style={{ color: 'var(--cp-text-muted)', textDecoration: 'none' }}>Jobs</Link>
        <ChevronRight size={13} />
        <span style={{ color: 'var(--cp-text)', fontWeight: 600 }}>{job.title}</span>
      </nav>

      {/* 1. HERO JOB HEADER CARD */}
      <div className="cp-card" style={{ padding: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, flexWrap: 'wrap' }}>
          <div>
            <h1 style={{ fontSize: 24, fontWeight: 800, color: 'var(--cp-text)', margin: '0 0 4px' }}>{job.title}</h1>
            <div style={{ fontSize: 15, color: 'var(--cp-text-muted)', fontWeight: 500 }}>{job.company}</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, marginTop: 12, fontSize: 13.5, color: 'var(--cp-text)' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><Briefcase size={15} color="var(--cp-text-muted)" /> {job.experience}</span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><Wallet size={15} color="var(--cp-text-muted)" /> {job.salary}</span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><MapPin size={15} color="var(--cp-text-muted)" /> {job.location} ({job.workMode})</span>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
              <span style={{ fontSize: 11.5, fontWeight: 700, padding: '4px 10px', borderRadius: 999, background: 'var(--cp-mint)', color: 'var(--cp-secondary)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <Clock size={12} /> Early Applicant
              </span>
              {match.score && (
                <span style={{ fontSize: 11.5, fontWeight: 700, padding: '4px 10px', borderRadius: 999, background: 'var(--cp-lavender)', color: 'var(--cp-primary)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <Sparkles size={12} /> {match.score >= 70 ? 'Strong Match' : `${match.score}% Match`}
                </span>
              )}
              <span className="cp-badge cp-badge-neutral">{job.employmentType}</span>
            </div>
          </div>

          <div style={{ width: 58, height: 58, borderRadius: 14, background: 'var(--cp-lavender)', color: 'var(--cp-primary)', fontSize: 20, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            {getInitials(job.company)}
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginTop: 20, paddingTop: 16, borderTop: '1px solid var(--cp-border)' }}>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            {hasApplied ? (
              <span className="cp-btn cp-btn-secondary" style={{ color: 'var(--cp-secondary)', borderColor: 'var(--cp-secondary)', borderRadius: 999 }}>
                <CheckCircle2 size={15} /> Applied
              </span>
            ) : (
              <>
                <button type="button" className="cp-btn cp-btn-primary" onClick={() => setApplyModalOpen(true)} style={{ borderRadius: 999 }}>
                  Apply Now
                </button>
                <button type="button" className="cp-btn cp-btn-secondary" disabled={quickApplying} onClick={handleQuickApply} style={{ borderRadius: 999 }}>
                  <Zap size={14} /> {quickApplying ? 'Applying...' : '1-Tap Apply'}
                </button>
              </>
            )}
            <button type="button" className="cp-btn cp-btn-secondary" onClick={() => handleToggleSave(job.id)} style={{ borderRadius: 999 }}>
              <Bookmark size={14} fill={job.isSaved ? 'var(--cp-primary)' : 'none'} /> {job.isSaved ? 'Saved' : 'Save'}
            </button>
          </div>
          <span style={{ fontSize: 12.5, color: 'var(--cp-text-muted)' }}>
            Posted {job.postedAt || 'recently'} • Be among the early applicants
          </span>
        </div>
      </div>

      {/* 2. 2-COLUMN BODY: JOB DESCRIPTION + SIMILAR JOBS */}
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(260px, 320px)', gap: 18, alignItems: 'start' }} className="jobs-feed-grid">
        {/* LEFT: DESCRIPTION */}
        <article className="cp-card" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div>
            <h2 style={{ fontSize: 18, fontWeight: 700, margin: '0 0 10px' }}>Job Description</h2>
            <p style={{ fontSize: 14, color: '#344054', lineHeight: 1.7, margin: 0 }}>{job.description}</p>
          </div>

          {Array.isArray(job.responsibilities) && job.responsibilities.length > 0 && (
            <div>
              <h3 style={{ fontSize: 15.5, fontWeight: 700, margin: '0 0 10px' }}>Key Responsibilities</h3>
              <ul style={{ margin: 0, paddingLeft: 20, fontSize: 14, color: '#344054', lineHeight: 1.75 }}>
                {job.responsibilities.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
          )}

          <div>
            <h3 style={{ fontSize: 15.5, fontWeight: 700, margin: '0 0 10px' }}>Required Skills</h3>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {(job.skills || []).map((skill) => {
                const isMatched = match.matchedSkills.includes(skill);
                return (
                  <span
                    key={skill}
                    style={{
                      fontSize: 12.5,
                      padding: '5px 12px',
                      borderRadius: 999,
                      background: isMatched ? 'var(--cp-lavender)' : '#F8FAFC',
                      color: isMatched ? 'var(--cp-primary)' : '#475467',
                      border: `1px solid ${isMatched ? '#D8B4FE' : 'var(--cp-border)'}`,
                      fontWeight: isMatched ? 600 : 500,
                    }}
                  >
                    {skill}{isMatched ? ' ✓' : ''}
                  </span>
                );
              })}
            </div>
            {match.missingSkills.length > 0 && (
              <p style={{ fontSize: 12.5, color: 'var(--cp-text-muted)', marginTop: 10 }}>
                Skills to highlight or build: <strong>{match.missingSkills.join(', ')}</strong>
              </p>
            )}
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, paddingTop: 14, borderTop: '1px solid var(--cp-border)', fontSize: 12.5, color: 'var(--cp-text-muted)' }}>
            <span>Job ID: <strong>{job.id}</strong>{job.deadline ? ` • Apply by ${job.deadline}` : ''}</span>
            <Link to="/fraud-alert" style={{ color: 'var(--cp-text-muted)', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Flag size={13} /> Report Job
            </Link>
          </div>
        </article>

        {/* RIGHT: SIMILAR JOBS */}
        <aside className="cp-card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ margin: 0, fontSize: 15.5, fontWeight: 700 }}>Similar Jobs</h3>
            <Link to="/candidate/jobs" style={{ fontSize: 12.5, color: 'var(--cp-primary)', fontWeight: 600, textDecoration: 'none' }}>
              View All
            </Link>
          </div>
          {similarJobs.length === 0 ? (
            <p style={{ fontSize: 13, color: 'var(--cp-text-muted)', margin: 0 }}>No similar jobs right now.</p>
          ) : (
            similarJobs.map((sim) => (
              <div key={sim.id} style={{ padding: 14, border: '1px solid var(--cp-border)', borderRadius: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                  <div style={{ minWidth: 0 }}>
                    <div
                      onClick={() => navigate(`/candidate/jobs/${sim.id}`)}
                      style={{ fontWeight: 700, fontSize: 14, color: 'var(--cp-text)', cursor: 'pointer' }}
                    >
                      {sim.title}
                    </div>
                    <div style={{ fontSize: 12.5, color: 'var(--cp-text-muted)' }}>{sim.company}</div>
                  </div>
                  <div style={{ width: 32, height: 32, borderRadius: 8, background: 'var(--cp-lavender)', color: 'var(--cp-primary)', fontSize: 11, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    {getInitials(sim.company)}
                  </div>
                </div>
                <div style={{ fontSize: 12, color: '#475467', display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  <span>{sim.experience}</span>
                  <span>•</span>
                  <span>{sim.location}</span>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" style={{ flex: 1 }} onClick={() => handleToggleSave(sim.id)}>
                    <Bookmark size={12} fill={sim.isSaved ? 'var(--cp-primary)' : 'none'} /> {sim.isSaved ? 'Saved' : 'Save'}
                  </button>
                  <button type="button" className="cp-btn cp-btn-primary cp-btn-sm" style={{ flex: 1 }} onClick={() => navigate(`/candidate/jobs/${sim.id}`)}>
                    View
                  </button>
                </div>
              </div>
            ))
          )}
        </aside>
      </div>

      {applyModalOpen && (
        <ApplicationWizardModal
          job={job}
          candidate={candidate}
          resumes={resumes}
          onClose={() => setApplyModalOpen(false)}
          onSuccess={(app) => {
            if (app) {
              setApplications((prev) => [app, ...prev]);
            } else {
              loadData();
            }
            setApplyModalOpen(false);
            showToast(`Application submitted for ${job.title}!`);
          }}
        />
      )}
    </div>
  );
}
