import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  Bookmark,
  Briefcase,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  MapPin,
  Pencil,
  Search,
  Sparkles,
  TrendingUp,
  Users,
  Wallet,
  X,
  Zap,
} from 'lucide-react';
import { useCandidateAuth } from '../context/CandidateAuthContext';
import ApplicationWizardModal from '../components/ApplicationWizardModal';
import { syncJobPostingJsonLd } from '../../utils/jobSeo';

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
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0].toUpperCase())
      .join('') || 'JN'
  );
}

const JOB_TABS = [
  { id: 'search', label: 'Search results' },
  { id: 'recommended', label: 'Recommended jobs' },
  { id: 'saved', label: 'Saved jobs' },
  { id: 'applied', label: 'Applied jobs' },
];

export default function FindJobs() {
  const { apiFetch, candidate } = useCandidateAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialQuery = searchParams.get('q') || '';
  const initialLoc = searchParams.get('loc') || '';
  const initialExp = searchParams.get('exp') || 'All';

  const [jobs, setJobs] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [applications, setApplications] = useState([]);
  const [resumes, setResumes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Top Tab Switcher
  const [activeTab, setActiveTab] = useState(
    initialQuery || initialLoc || initialExp !== 'All' ? 'search' : 'recommended'
  );

  // Search & Filters
  const [query, setQuery] = useState(initialQuery);
  const [locationQuery, setLocationQuery] = useState(initialLoc);
  const [workMode, setWorkMode] = useState('All');
  const [empType, setEmpType] = useState('All');
  const [expFilter, setExpFilter] = useState(initialExp);
  const [minSalaryLpa, setMinSalaryLpa] = useState('0');
  const [industryFilter, setIndustryFilter] = useState('All');
  const [freshnessDays, setFreshnessDays] = useState('All');
  const [sortBy, setSortBy] = useState('match');

  // Bulk Quick Apply selection
  const [selectedJobIds, setSelectedJobIds] = useState([]);
  const [bulkApplying, setBulkApplying] = useState(false);
  const [quickApplyingId, setQuickApplyingId] = useState('');

  // Pagination (10 jobs per page)
  const PAGE_SIZE = 10;
  const [currentPage, setCurrentPage] = useState(1);

  // Modals & feedback
  const [detailJob, setDetailJob] = useState(null);
  const [applyModalJob, setApplyModalJob] = useState(null);
  const [nowMs] = useState(() => Date.now());
  const [toast, setToast] = useState({ type: '', text: '' });

  const showToast = (text, type = 'success') => {
    setToast({ type, text });
    setTimeout(() => setToast({ type: '', text: '' }), 3500);
  };

  const loadAll = useCallback(async () => {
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
      setResumes(resRes.resumes || []);
    } catch (err) {
      setError(err.message || 'Failed to load jobs.');
    } finally {
      setLoading(false);
    }
  }, [apiFetch]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    syncJobPostingJsonLd(detailJob);
    return () => syncJobPostingJsonLd(null);
  }, [detailJob]);

  const appliedJobIds = useMemo(
    () => new Set(applications.filter((a) => a.status !== 'Withdrawn').map((a) => a.jobId)),
    [applications]
  );

  const enrichedAll = useMemo(() => {
    return jobs.map((j) => {
      const match = computeJobMatchDetails(candidate, j);
      const comp = companies.find((c) => c.id === j.companyId || c.name === j.company);
      const postedMs = j.postedAt ? new Date(j.postedAt).getTime() : 0;
      const isEarly = postedMs > 0 && nowMs - postedMs <= 7 * 24 * 60 * 60 * 1000;
      return {
        ...j,
        matchScore: match.score,
        matchedSkills: match.matchedSkills,
        missingSkills: match.missingSkills,
        locMatch: match.locMatch,
        companyObj: comp || null,
        hasApplied: appliedJobIds.has(j.id),
        isEarly,
      };
    });
  }, [jobs, companies, candidate, appliedJobIds, nowMs]);

  const filteredJobs = useMemo(() => {
    return enrichedAll
      .filter((j) => {
        if (activeTab === 'saved' && !j.isSaved) return false;
        if (activeTab === 'applied' && !j.hasApplied) return false;

        const q = query.trim().toLowerCase();
        const matchesQ =
          !q ||
          j.title.toLowerCase().includes(q) ||
          j.company.toLowerCase().includes(q) ||
          j.location.toLowerCase().includes(q) ||
          (j.skills || []).some((s) => s.toLowerCase().includes(q));
        const loc = locationQuery.trim().toLowerCase();
        const matchesLoc =
          !loc ||
          String(j.location || '').toLowerCase().includes(loc) ||
          String(j.workMode || '').toLowerCase().includes(loc);
        const matchesMode = workMode === 'All' || j.workMode === workMode;
        const matchesType = empType === 'All' || j.employmentType === empType;
        const matchesIndustry = industryFilter === 'All' || (j.industry || '') === industryFilter;

        let matchesExp = true;
        if (expFilter !== 'All') {
          const expText = String(j.experience || '').toLowerCase();
          const nums = [...expText.matchAll(/(\d+)/g)].map((m) => Number(m[1]));
          const minYrs = nums.length ? nums[0] : 0;
          const maxYrs = nums.length > 1 ? nums[1] : expText.includes('+') ? 50 : minYrs;
          if (expFilter === '0' || expFilter === 'fresher') {
            matchesExp = minYrs <= 1 || expText.includes('fresher') || expText.includes('intern');
          } else if (/^\d+$/.test(expFilter)) {
            const targetYr = Number(expFilter);
            matchesExp = targetYr >= minYrs && targetYr <= maxYrs;
          }
        }

        let matchesSalary = true;
        const minLpa = Number(minSalaryLpa) || 0;
        if (minLpa > 0) {
          const salText = String(j.salary || '');
          const nums = [...salText.matchAll(/(\d+(?:\.\d+)?)\s*l/gi)].map((m) => Number(m[1]));
          const maxJobLpa = nums.length ? Math.max(...nums) : 0;
          matchesSalary = maxJobLpa >= minLpa;
        }

        let matchesFreshness = true;
        if (freshnessDays !== 'All' && j.postedAt) {
          const cutoffMs = nowMs - Number(freshnessDays) * 24 * 60 * 60 * 1000;
          matchesFreshness = new Date(j.postedAt).getTime() >= cutoffMs;
        }

        return matchesQ && matchesLoc && matchesMode && matchesType && matchesIndustry && matchesExp && matchesSalary && matchesFreshness;
      })
      .sort((a, b) => {
        if (sortBy === 'newest') {
          return String(b.postedAt || '').localeCompare(String(a.postedAt || ''));
        }
        return (b.matchScore || 0) - (a.matchScore || 0);
      });
  }, [enrichedAll, activeTab, query, locationQuery, workMode, empType, expFilter, minSalaryLpa, industryFilter, freshnessDays, sortBy, nowMs]);

  const totalPages = Math.max(1, Math.ceil(filteredJobs.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedJobs = useMemo(
    () => filteredJobs.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [filteredJobs, safePage]
  );

  const selectableJobs = useMemo(
    () =>
      [...filteredJobs]
        .filter((j) => !j.hasApplied)
        .sort((a, b) => (b.matchScore || 0) - (a.matchScore || 0))
        .slice(0, 15),
    [filteredJobs]
  );

  const allSelected =
    selectableJobs.length > 0 && selectableJobs.every((j) => selectedJobIds.includes(j.id));

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedJobIds([]);
    } else {
      setSelectedJobIds(selectableJobs.map((j) => j.id));
      showToast(`Selected top ${selectableJobs.length} matched job(s).`);
    }
  };

  const toggleSelectJob = (jobId) => {
    setSelectedJobIds((prev) => {
      if (prev.includes(jobId)) return prev.filter((id) => id !== jobId);
      if (prev.length >= 15) {
        showToast('You can select up to 15 jobs for bulk quick apply.', 'error');
        return prev;
      }
      return [...prev, jobId];
    });
  };

  const industries = useMemo(
    () => ['All', ...Array.from(new Set(jobs.map((j) => j.industry).filter(Boolean)))],
    [jobs]
  );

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

  const handleQuickApply = async (job) => {
    setQuickApplyingId(job.id);
    try {
      const defaultResume = resumes.find((r) => r.isDefault) || resumes[0];
      const res = await apiFetch('/api/candidate/applications', {
        method: 'POST',
        body: JSON.stringify({
          jobId: job.id,
          resumeId: defaultResume?.id || '',
          coverLetter: `Quick application submitted via JobNest using profile (${candidate?.fullName || 'Candidate'}).`,
        }),
      });
      if (res.application) {
        setApplications((prev) => [res.application, ...prev]);
      } else {
        await loadAll();
      }
      setSelectedJobIds((prev) => prev.filter((id) => id !== job.id));
      showToast(`1-Tap applied to ${job.title} at ${job.company}!`);
    } catch (err) {
      showToast(err.message || 'Quick apply failed. Try the full application form.', 'error');
    } finally {
      setQuickApplyingId('');
    }
  };

  const handleBulkQuickApply = async () => {
    if (!selectedJobIds.length) return;
    setBulkApplying(true);
    const defaultResume = resumes.find((r) => r.isDefault) || resumes[0];
    let okCount = 0;
    const newApps = [];

    for (const id of selectedJobIds) {
      try {
        const res = await apiFetch('/api/candidate/applications', {
          method: 'POST',
          body: JSON.stringify({
            jobId: id,
            resumeId: defaultResume?.id || '',
            coverLetter: `Bulk quick apply via JobNest (${candidate?.fullName || 'Candidate'}).`,
          }),
        });
        if (res.application) newApps.push(res.application);
        okCount += 1;
      } catch {
        // Ignore already-applied / closed jobs in batch
      }
    }

    if (newApps.length) {
      setApplications((prev) => [...newApps, ...prev]);
    } else {
      await loadAll();
    }
    setSelectedJobIds([]);
    setBulkApplying(false);
    showToast(`Applied to ${okCount} job(s) successfully!`);
  };

  const clearFilters = () => {
    setQuery('');
    setLocationQuery('');
    setWorkMode('All');
    setEmpType('All');
    setExpFilter('All');
    setMinSalaryLpa('0');
    setIndustryFilter('All');
    setFreshnessDays('All');
    setSortBy('match');
    setCurrentPage(1);
  };

  const goToPage = (p) => {
    const next = Math.max(1, Math.min(totalPages, p));
    setCurrentPage(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const hasActiveFilters =
    Boolean(query) ||
    Boolean(locationQuery) ||
    workMode !== 'All' ||
    empType !== 'All' ||
    expFilter !== 'All' ||
    minSalaryLpa !== '0' ||
    industryFilter !== 'All' ||
    freshnessDays !== 'All';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {toast.text && (
        <div
          style={{
            position: 'fixed',
            bottom: 24,
            right: 24,
            zIndex: 90,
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

      {/* 1. CLEAN PILL TAB SWITCHER (foundit-style) */}
      <div style={{ display: 'flex', justifyContent: 'center' }}>
        <div
          style={{
            display: 'inline-flex',
            flexWrap: 'wrap',
            gap: 4,
            padding: 5,
            background: '#FFFFFF',
            border: '1px solid var(--cp-border)',
            borderRadius: 999,
            boxShadow: 'var(--cp-shadow)',
          }}
        >
          {JOB_TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id);
                  setSelectedJobIds([]);
                  setCurrentPage(1);
                }}
                style={{
                  padding: '8px 18px',
                  borderRadius: 999,
                  border: 'none',
                  background: isActive ? '#17152B' : 'transparent',
                  color: isActive ? '#FFFFFF' : 'var(--cp-text)',
                  fontSize: 13.5,
                  fontWeight: isActive ? 700 : 500,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  transition: 'background 0.15s ease, color 0.15s ease',
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. 3-COLUMN LAYOUT: STICKY LEFT FILTERS | SCROLLING JOBS | STICKY RIGHT SIDEBAR */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(235px, 260px) minmax(0, 1fr) minmax(240px, 276px)',
          gap: 18,
          alignItems: 'start',
        }}
        className="jobs-feed-grid"
      >
        {/* LEFT SIDEBAR: STICKY SEARCH & FILTERS (fits viewport cleanly, scrolls internally if tiny) */}
        <aside
          className="cp-card"
          style={{
            position: 'sticky',
            top: 80,
            alignSelf: 'start',
            maxHeight: 'calc(100vh - 96px)',
            overflowY: 'auto',
            padding: 14,
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
            scrollbarWidth: 'thin',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--cp-text)' }}>Search &amp; Filters</span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                style={{ background: 'none', border: 'none', color: 'var(--cp-primary)', fontSize: 12, fontWeight: 600, cursor: 'pointer', padding: 0 }}
              >
                Clear All
              </button>
            )}
          </div>

          <div className="cp-input-wrap">
            <Search size={14} className="cp-input-icon" />
            <input
              className="cp-input has-icon"
              style={{ height: 34, fontSize: 12.5 }}
              placeholder="Skills, company, title..."
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                if (e.target.value.trim()) setActiveTab('search');
              }}
            />
          </div>

          <div>
            <label className="cp-label" style={{ fontSize: 11.5, marginBottom: 3 }}>Location</label>
            <input
              className="cp-input"
              style={{ height: 34, fontSize: 12.5 }}
              placeholder="City or Remote..."
              value={locationQuery}
              onChange={(e) => {
                setLocationQuery(e.target.value);
                setCurrentPage(1);
                if (e.target.value.trim()) setActiveTab('search');
              }}
            />
          </div>

          <div>
            <label className="cp-label" style={{ fontSize: 11.5, marginBottom: 3 }}>Work Mode</label>
            <select className="cp-select" style={{ height: 34, fontSize: 12.5 }} value={workMode} onChange={(e) => setWorkMode(e.target.value)}>
              <option value="All">All Work Modes</option>
              <option value="Remote">Remote</option>
              <option value="Hybrid">Hybrid</option>
              <option value="On-site">On-site</option>
            </select>
          </div>

          <div>
            <label className="cp-label" style={{ fontSize: 11.5, marginBottom: 3 }}>Job Type</label>
            <select className="cp-select" style={{ height: 34, fontSize: 12.5 }} value={empType} onChange={(e) => setEmpType(e.target.value)}>
              <option value="All">All Job Types</option>
              <option value="Full-time">Full-time</option>
              <option value="Internship">Internship</option>
              <option value="Part-time">Part-time</option>
              <option value="Contract">Contract</option>
            </select>
          </div>

          <div>
            <label className="cp-label" style={{ fontSize: 11.5, marginBottom: 3 }}>Experience</label>
            <select className="cp-select" style={{ height: 34, fontSize: 12.5 }} value={expFilter} onChange={(e) => setExpFilter(e.target.value)} aria-label="Filter by experience">
              <option value="All">Any Experience</option>
              <option value="0">Fresher (0 Years)</option>
              {Array.from({ length: 50 }, (_, i) => i + 1).map((yr) => (
                <option key={yr} value={String(yr)}>
                  {yr} {yr === 1 ? 'Year' : 'Years'}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="cp-label" style={{ fontSize: 11.5, marginBottom: 3 }}>Minimum Salary</label>
            <select className="cp-select" style={{ height: 34, fontSize: 12.5 }} value={minSalaryLpa} onChange={(e) => setMinSalaryLpa(e.target.value)} aria-label="Filter by minimum salary">
              <option value="0">Any Salary</option>
              <option value="5">₹5L+ / yr</option>
              <option value="10">₹10L+ / yr</option>
              <option value="15">₹15L+ / yr</option>
              <option value="20">₹20L+ / yr</option>
            </select>
          </div>

          <div>
            <label className="cp-label" style={{ fontSize: 11.5, marginBottom: 3 }}>Industry</label>
            <select className="cp-select" style={{ height: 34, fontSize: 12.5 }} value={industryFilter} onChange={(e) => setIndustryFilter(e.target.value)} aria-label="Filter by industry">
              {industries.map((ind) => (
                <option key={ind} value={ind}>{ind === 'All' ? 'All Industries' : ind}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="cp-label" style={{ fontSize: 11.5, marginBottom: 3 }}>Posted Date</label>
            <select className="cp-select" style={{ height: 34, fontSize: 12.5 }} value={freshnessDays} onChange={(e) => setFreshnessDays(e.target.value)} aria-label="Filter by posting freshness">
              <option value="All">Any Time</option>
              <option value="1">Last 24 Hours</option>
              <option value="7">Last 7 Days</option>
              <option value="30">Last 30 Days</option>
            </select>
          </div>

          <div>
            <label className="cp-label" style={{ fontSize: 11.5, marginBottom: 3 }}>Sort By</label>
            <select className="cp-select" style={{ height: 34, fontSize: 12.5 }} value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
              <option value="match">Best Match</option>
              <option value="newest">Newest First</option>
            </select>
          </div>
        </aside>

        {/* CENTER: SCROLLING JOB RESULTS */}
        <main style={{ display: 'flex', flexDirection: 'column', gap: 12, minWidth: 0 }}>
          {/* Result count + Select all bulk quick apply (solid opaque sticky bar, zero overlap!) */}
          <div
            style={{
              position: 'sticky',
              top: 64,
              zIndex: 20,
              background: 'var(--cp-bg)',
              padding: '10px 4px',
              marginTop: -6,
              borderBottom: '1px solid var(--cp-border)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 10,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--cp-text)' }}>
                Showing {filteredJobs.length} job{filteredJobs.length === 1 ? '' : 's'}
              </span>
              {selectableJobs.length > 0 && activeTab !== 'applied' && (
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: 13, color: 'var(--cp-text-muted)', cursor: 'pointer' }}>
                  <input type="checkbox" checked={allSelected} onChange={toggleSelectAll} />
                  <span>Select top matched (up to 15 quick apply jobs)</span>
                </label>
              )}
            </div>
            {selectedJobIds.length > 0 && (
              <button
                type="button"
                className="cp-btn cp-btn-primary cp-btn-sm"
                disabled={bulkApplying}
                onClick={handleBulkQuickApply}
                style={{ borderRadius: 999 }}
              >
                <Zap size={13} /> {bulkApplying ? 'Applying...' : `Quick Apply Selected (${selectedJobIds.length})`}
              </button>
            )}
          </div>

          {loading ? (
            <div className="cp-card" style={{ textAlign: 'center', padding: 36, color: '#667085' }}>
              Loading jobs...
            </div>
          ) : error ? (
            <div className="cp-alert cp-alert-error">
              <AlertCircle size={16} /> <span>{error}</span>
            </div>
          ) : filteredJobs.length === 0 ? (
            <div className="cp-card" style={{ textAlign: 'center', padding: 36 }}>
              <h3 style={{ margin: '0 0 6px', fontSize: 16, color: '#172033' }}>No matching jobs found</h3>
              <p style={{ margin: '0 0 14px', fontSize: 13, color: '#667085' }}>
                Try switching tabs or clearing your active filters.
              </p>
              <button type="button" className="cp-btn cp-btn-primary cp-btn-sm" onClick={() => { clearFilters(); setActiveTab('search'); }}>
                View All Jobs
              </button>
            </div>
          ) : (
            paginatedJobs.map((job) => {
              const isSelected = selectedJobIds.includes(job.id);
              return (
                <article
                  key={job.id}
                  className="cp-card"
                  onClick={() => navigate(`/candidate/jobs/${job.id}`)}
                  style={{
                    padding: '18px 20px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 10,
                    cursor: 'pointer',
                    borderColor: isSelected ? 'var(--cp-primary)' : undefined,
                    borderRadius: 16,
                    transition: 'border-color 0.15s ease, box-shadow 0.15s ease',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
                    <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start', minWidth: 0 }}>
                      {!job.hasApplied && activeTab !== 'applied' && (
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onClick={(e) => e.stopPropagation()}
                          onChange={() => toggleSelectJob(job.id)}
                          aria-label={`Select ${job.title}`}
                          style={{ marginTop: 5, flexShrink: 0, cursor: 'pointer' }}
                        />
                      )}
                      <div style={{ minWidth: 0 }}>
                        <h3 style={{ margin: 0, fontSize: 16.5, fontWeight: 700, color: '#17152B' }}>
                          {job.title}
                        </h3>
                        <div style={{ fontSize: 13.5, color: '#667085', marginTop: 2 }}>{job.company}</div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 7, fontSize: 13, color: '#475467' }}>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                            <MapPin size={14} color="#667085" /> {job.location}
                          </span>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                            <Briefcase size={13} color="#667085" /> {job.experience}
                          </span>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontWeight: 600, color: '#17152B' }}>
                            <Wallet size={13} color="#667085" /> {job.salary}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div
                      style={{
                        width: 46,
                        height: 46,
                        borderRadius: 12,
                        background: '#FAF5FF',
                        color: '#9333EA',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 700,
                        fontSize: 16,
                        flexShrink: 0,
                      }}
                    >
                      {getInitials(job.company)}
                    </div>
                  </div>

                  {/* Clean Single-Line Skills Summary */}
                  {(job.skills || []).length > 0 && (
                    <div
                      style={{
                        fontSize: 13,
                        color: '#475467',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      <span style={{ color: '#667085' }}>Skills: </span>
                      {(job.skills || []).join(', ')}
                    </div>
                  )}

                  {/* Badges (Keep Match Score + Early Applicant) */}
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                    {job.isEarly && (
                      <span
                        style={{
                          fontSize: 11.5,
                          fontWeight: 600,
                          padding: '3px 10px',
                          borderRadius: 6,
                          background: '#EBF5FB',
                          color: '#0B6B8A',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                        }}
                      >
                        <Clock size={12} /> Early Applicant
                      </span>
                    )}
                    {job.matchScore && (
                      <span
                        style={{
                          fontSize: 11.5,
                          fontWeight: 700,
                          padding: '3px 10px',
                          borderRadius: 6,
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

                  {/* Clean Minimal Footer Row: Posted Date | Save | Apply Now */}
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: 10,
                      marginTop: 2,
                    }}
                  >
                    <span style={{ fontSize: 12, color: '#667085' }}>
                      Posted {job.postedAt || 'recently'}
                    </span>

                    <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleToggleSave(job.id);
                        }}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6,
                          padding: '8px 18px',
                          borderRadius: 999,
                          border: 'none',
                          background: '#F4F5F7',
                          color: '#17152B',
                          fontSize: 13,
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}
                      >
                        <Bookmark size={14} fill={job.isSaved ? 'var(--cp-primary)' : 'none'} color={job.isSaved ? 'var(--cp-primary)' : '#17152B'} />
                        {job.isSaved ? 'Saved' : 'Save'}
                      </button>
                      {job.hasApplied ? (
                        <span
                          style={{
                            fontSize: 13,
                            fontWeight: 700,
                            padding: '8px 18px',
                            borderRadius: 999,
                            background: '#ECFDF3',
                            color: '#027A48',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 5,
                          }}
                        >
                          <CheckCircle2 size={14} /> Applied
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setApplyModalJob(job);
                          }}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 6,
                            padding: '8px 20px',
                            borderRadius: 999,
                            border: 'none',
                            background: '#F3E8FF',
                            color: '#6A00C7',
                            fontSize: 13,
                            fontWeight: 700,
                            cursor: 'pointer',
                          }}
                        >
                          <Zap size={13} /> Apply Now
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })
          )}

          {/* PILL PAGINATION (10 jobs per page) */}
          {!loading && !error && totalPages > 1 && (
            <nav
              aria-label="Pagination"
              style={{
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                gap: 8,
                padding: '18px 0 8px',
                flexWrap: 'wrap',
              }}
            >
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => goToPage(safePage - 1)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '9px 18px',
                  borderRadius: 999,
                  border: '1px solid var(--cp-border)',
                  background: safePage <= 1 ? '#F3F4F6' : '#FFFFFF',
                  color: safePage <= 1 ? '#9CA3AF' : '#17152B',
                  fontSize: 13.5,
                  fontWeight: 600,
                  cursor: safePage <= 1 ? 'not-allowed' : 'pointer',
                  boxShadow: '0 2px 6px rgba(15, 23, 42, 0.04)',
                }}
              >
                <ChevronLeft size={15} /> Prev
              </button>

              {Array.from({ length: totalPages }, (_, i) => i + 1)
                .filter((p) => p === 1 || p === totalPages || Math.abs(p - safePage) <= 1)
                .map((p, idx, arr) => {
                  const prevPage = arr[idx - 1];
                  const showDots = prevPage && p - prevPage > 1;
                  const isActive = p === safePage;
                  return (
                    <span key={p} style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                      {showDots && <span style={{ color: '#9CA3AF', fontSize: 13 }}>…</span>}
                      <button
                        type="button"
                        onClick={() => goToPage(p)}
                        aria-current={isActive ? 'page' : undefined}
                        style={{
                          width: 36,
                          height: 36,
                          borderRadius: '50%',
                          border: 'none',
                          background: isActive ? '#17152B' : 'transparent',
                          color: isActive ? '#FFFFFF' : '#17152B',
                          fontSize: 13.5,
                          fontWeight: isActive ? 700 : 500,
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        {p}
                      </button>
                    </span>
                  );
                })}

              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => goToPage(safePage + 1)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '9px 18px',
                  borderRadius: 999,
                  border: '1px solid var(--cp-border)',
                  background: safePage >= totalPages ? '#F3F4F6' : '#FFFFFF',
                  color: safePage >= totalPages ? '#9CA3AF' : '#17152B',
                  fontSize: 13.5,
                  fontWeight: 600,
                  cursor: safePage >= totalPages ? 'not-allowed' : 'pointer',
                  boxShadow: '0 2px 6px rgba(15, 23, 42, 0.04)',
                }}
              >
                Next <ChevronRight size={15} />
              </button>
            </nav>
          )}
        </main>

        {/* RIGHT SIDEBAR: STICKY Preferences + Trending Skills + Recent Apps */}
        <aside
          style={{
            position: 'sticky',
            top: 80,
            alignSelf: 'start',
            maxHeight: 'calc(100vh - 96px)',
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
            scrollbarWidth: 'thin',
          }}
        >
          <div className="cp-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
              <h3 style={{ margin: 0, fontSize: 14.5, fontWeight: 700, color: '#172033' }}>
                Make sure your preferences are correct!
              </h3>
              <Link to="/candidate/profile" aria-label="Edit preferences" style={{ color: 'var(--cp-primary)', flexShrink: 0 }}>
                <Pencil size={15} />
              </Link>
            </div>
            <div style={{ fontSize: 12.5 }}>
              <div style={{ color: '#667085', marginBottom: 2 }}>Preferred Role</div>
              <div style={{ fontWeight: 600, color: '#172033' }}>
                {candidate?.preferredRoles || candidate?.headline || 'Not set yet'}
              </div>
            </div>
            <div style={{ fontSize: 12.5 }}>
              <div style={{ color: '#667085', marginBottom: 2 }}>Preferred Location</div>
              <div style={{ fontWeight: 600, color: '#172033' }}>
                {candidate?.preferredLocations || candidate?.location || '—'}
              </div>
            </div>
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
                  onClick={() => {
                    setQuery(skill);
                    setActiveTab('search');
                  }}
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

      {/* Multi-Step Application Wizard Modal */}
      {applyModalJob && (
        <ApplicationWizardModal
          job={applyModalJob}
          candidate={candidate}
          resumes={resumes}
          onClose={() => setApplyModalJob(null)}
          onSuccess={(app) => {
            if (app) {
              setApplications((prev) => [app, ...prev]);
            } else {
              loadAll();
            }
            setApplyModalJob(null);
            setDetailJob(null);
            showToast(`Application submitted for ${applyModalJob.title}!`);
          }}
        />
      )}
    </div>
  );
}
