import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Bookmark,
  Briefcase,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  MapPin,
  Search,
  Zap,
} from 'lucide-react';
import { ExperienceDropdown, LocationDropdown } from '../components/ui/SearchDropdowns';
import SiteFooter from '../components/SiteFooter';
import { getCompanyLogo } from '../utils/companyLogos';
import { useCandidateAuth } from '../candidate/context/CandidateAuthContext';

const PAGE_SIZE = 10;

function parseMinYears(expStr = '') {
  const s = String(expStr || '').toLowerCase();
  if (!s || s.includes('fresher') || s.includes('entry')) return 0;
  const match = s.match(/(\d+)/);
  return match ? Number(match[1]) : 0;
}

function parseMaxSalaryLpa(job) {
  if (typeof job.salaryMax === 'number' && job.salaryMax > 0) {
    return job.salaryMax > 200 ? Math.round(job.salaryMax / 100000) : job.salaryMax;
  }
  const s = String(job.salary || job.salaryRange || '').replace(/,/g, '');
  const nums = s.match(/\d+(\.\d+)?/g);
  if (!nums || !nums.length) return 0;
  const vals = nums.map(Number);
  const maxVal = Math.max(...vals);
  if (maxVal > 1000) return Math.round(maxVal / 100000);
  return maxVal;
}

function formatPostedAgo(dateStr) {
  if (!dateStr) return 'Recently posted';
  const diffMs = Date.now() - new Date(dateStr).getTime();
  if (Number.isNaN(diffMs) || diffMs < 0) return 'Recently posted';
  const mins = Math.floor(diffMs / 60000);
  if (mins < 60) return `Posted ${Math.max(1, mins)}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `Posted ${hrs} ${hrs === 1 ? 'hour' : 'hours'} ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `Posted ${days} ${days === 1 ? 'day' : 'days'} ago`;
  const months = Math.floor(days / 30);
  return `Posted ${months} ${months === 1 ? 'month' : 'months'} ago`;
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

function getJobTypeLabels(job) {
  const out = [];
  const raw = `${job.jobType || ''} ${job.employmentType || ''} ${job.workMode || ''} ${job.location || ''}`.toLowerCase();
  if (raw.includes('permanent') || raw.includes('full-time') || raw.includes('full time')) out.push('Permanent Job');
  if (raw.includes('contract')) out.push('Contract Job');
  if (raw.includes('remote') || raw.includes('work from home') || raw.includes('wfh')) out.push('Work From Home');
  if (raw.includes('part-time') || raw.includes('part time')) out.push('Part-Time');
  if (raw.includes('intern')) out.push('Internship');
  if (raw.includes('walk')) out.push('Walkin Job');
  if (!out.length) out.push('Permanent Job');
  return Array.from(new Set(out));
}

function FilterGroup({
  title,
  items,
  selected,
  onToggle,
  searchable = false,
  radio = false,
  defaultLimit = 5,
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [expanded, setExpanded] = useState(false);

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return items.filter((it) => !q || it.label.toLowerCase().includes(q));
  }, [items, searchTerm]);

  const visible = expanded ? filtered : filtered.slice(0, defaultLimit);

  return (
    <div style={{ padding: '14px 0', borderBottom: '1px solid #F1EFF6' }}>
      <div style={{ fontSize: 13.5, fontWeight: 700, color: '#17152B', marginBottom: 10 }}>
        {title}
      </div>
      {searchable && (
        <div style={{ marginBottom: 10 }}>
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={`Search ${title.replace(/\s*\(.*\)/, '')}`}
            style={{
              width: '100%',
              padding: '7px 11px',
              borderRadius: 8,
              border: '1px solid #E2DFEA',
              fontSize: 12.5,
              outline: 'none',
              color: '#17152B',
              boxSizing: 'border-box',
            }}
          />
        </div>
      )}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
        {visible.map((it) => {
          const isChecked = radio ? selected === it.value : selected.includes(it.value);
          return (
            <label
              key={it.value}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                fontSize: 13,
                color: isChecked ? '#6900C7' : '#3F3D56',
                fontWeight: isChecked ? 600 : 400,
                cursor: 'pointer',
              }}
            >
              <input
                type={radio ? 'radio' : 'checkbox'}
                name={radio ? title : undefined}
                checked={isChecked}
                onChange={() => onToggle(it.value)}
                style={{ accentColor: '#6900C7', cursor: 'pointer' }}
              />
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {it.label}
              </span>
              <span style={{ color: '#8A889E', fontSize: 12, marginLeft: 'auto', flexShrink: 0 }}>
                ({it.count})
              </span>
            </label>
          );
        })}
        {visible.length === 0 && (
          <div style={{ fontSize: 12, color: '#8A889E' }}>No matches</div>
        )}
      </div>
      {filtered.length > defaultLimit && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          style={{
            marginTop: 8,
            background: 'none',
            border: 'none',
            padding: 0,
            color: '#6900C7',
            fontSize: 12.5,
            fontWeight: 600,
            textDecoration: 'underline',
            cursor: 'pointer',
          }}
        >
          {expanded ? 'View less' : 'View more'}
        </button>
      )}
    </div>
  );
}

export default function PublicJobsPage() {
  const { candidate } = useCandidateAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();

  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Top bar inputs
  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [locQuery, setLocQuery] = useState(searchParams.get('loc') || '');
  const [expInput, setExpInput] = useState(searchParams.get('exp') || '');

  // Sidebar filters
  const [expRadio, setExpRadio] = useState(searchParams.get('exp') || '');
  const [selectedLocations, setSelectedLocations] = useState(
    searchParams.get('loc') ? [searchParams.get('loc')] : []
  );
  const [minSalary, setMinSalary] = useState(0);
  const [freshnessDays, setFreshnessDays] = useState('');
  const [selectedTypes, setSelectedTypes] = useState([]);
  const [selectedCompanies, setSelectedCompanies] = useState([]);
  const [selectedFunctions, setSelectedFunctions] = useState([]);
  const [selectedIndustries, setSelectedIndustries] = useState([]);
  const [selectedEducations, setSelectedEducations] = useState([]);
  const [selectedPostedBy, setSelectedPostedBy] = useState([]);

  // Quick Apply & selection
  const [quickApplyOnly, setQuickApplyOnly] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  const [page, setPage] = useState(1);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetch('/api/jobs')
      .then((r) => {
        if (!r.ok) throw new Error('Failed to load live jobs');
        return r.json();
      })
      .then((data) => {
        if (!cancelled) {
          setJobs(data.jobs || []);
          setError('');
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Unable to load jobs right now.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const redirectToLoginForAction = (targetPath) => {
    const next = encodeURIComponent(targetPath || `${location.pathname}${location.search}`);
    navigate(`/candidate/login?next=${next}`);
  };

  const handleApplyClick = (e, job) => {
    e.stopPropagation();
    if (!candidate) {
      redirectToLoginForAction(`/candidate/jobs/${job.id}`);
      return;
    }
    navigate(`/candidate/jobs/${job.id}`);
  };

  const handleSaveClick = (e, job) => {
    e.stopPropagation();
    if (!candidate) {
      redirectToLoginForAction(`${location.pathname}${location.search}`);
      return;
    }
    navigate(`/candidate/jobs/${job.id}`);
  };

  const handleBulkApply = () => {
    if (!candidate) {
      redirectToLoginForAction(`${location.pathname}${location.search}`);
      return;
    }
    navigate('/candidate/jobs');
  };

  const handleTopSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set('q', query.trim());
    if (locQuery.trim()) params.set('loc', locQuery.trim());
    if (expInput) params.set('exp', expInput);
    setSearchParams(params);
    setExpRadio(expInput);
    setSelectedLocations(locQuery.trim() ? [locQuery.trim()] : []);
    setPage(1);
  };

  const toggleArr = (setter, val) => {
    setter((prev) => (prev.includes(val) ? prev.filter((x) => x !== val) : [...prev, val]));
    setPage(1);
  };

  const clearAllFilters = () => {
    setQuery('');
    setLocQuery('');
    setExpInput('');
    setExpRadio('');
    setSelectedLocations([]);
    setMinSalary(0);
    setFreshnessDays('');
    setSelectedTypes([]);
    setSelectedCompanies([]);
    setSelectedFunctions([]);
    setSelectedIndustries([]);
    setSelectedEducations([]);
    setSelectedPostedBy([]);
    setQuickApplyOnly(false);
    setSelectedIds([]);
    setSearchParams({});
    setPage(1);
  };

  const hasActiveFilters = Boolean(
    query.trim() ||
      locQuery.trim() ||
      expRadio ||
      selectedLocations.length ||
      minSalary > 0 ||
      freshnessDays ||
      selectedTypes.length ||
      selectedCompanies.length ||
      selectedFunctions.length ||
      selectedIndustries.length ||
      selectedEducations.length ||
      selectedPostedBy.length ||
      quickApplyOnly
  );

  // Build dynamic facet counts from live jobs
  const facets = useMemo(() => {
    const locMap = {};
    const compMap = {};
    const typeMap = {};
    const funcMap = {};
    const indMap = {};
    const eduMap = {};
    const postedMap = { Company: 0, Consultant: 0 };
    const expMap = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    const freshMap = { 30: 0, 15: 0, 7: 0, 3: 0, 1: 0 };
    const now = Date.now();

    jobs.forEach((j) => {
      const city = String(j.location || '').split(',')[0].trim();
      if (city) locMap[city] = (locMap[city] || 0) + 1;
      const comp = String(j.company || '').trim();
      if (comp) compMap[comp] = (compMap[comp] || 0) + 1;
      getJobTypeLabels(j).forEach((t) => {
        typeMap[t] = (typeMap[t] || 0) + 1;
      });
      const fn = String(j.department || j.function || j.category || 'Engineering').trim();
      funcMap[fn] = (funcMap[fn] || 0) + 1;
      const ind = String(j.industry || 'IT / Software').trim();
      indMap[ind] = (indMap[ind] || 0) + 1;
      const edu = String(j.education || j.qualification || 'B.Tech / B.E').trim();
      eduMap[edu] = (eduMap[edu] || 0) + 1;

      const pb = String(j.postedBy || '').toLowerCase().includes('consult') ? 'Consultant' : 'Company';
      postedMap[pb] += 1;

      const yr = parseMinYears(j.experience);
      if (yr === 0) expMap[0] += 1;
      else if (yr === 1) expMap[1] += 1;
      else if (yr === 2) expMap[2] += 1;
      else if (yr === 3) expMap[3] += 1;
      else if (yr === 4) expMap[4] += 1;
      else expMap[5] += 1;

      const created = j.postedAt || j.createdAt;
      if (created) {
        const ageDays = (now - new Date(created).getTime()) / 86400000;
        [30, 15, 7, 3, 1].forEach((d) => {
          if (ageDays <= d) freshMap[d] += 1;
        });
      }
    });

    const toItems = (map) =>
      Object.entries(map)
        .sort((a, b) => b[1] - a[1])
        .map(([label, count]) => ({ value: label, label, count }));

    return {
      locations: toItems(locMap),
      companies: toItems(compMap),
      types: toItems(typeMap),
      functions: toItems(funcMap),
      industries: toItems(indMap),
      educations: toItems(eduMap),
      postedBy: [
        { value: 'Company', label: 'Company', count: postedMap.Company },
        { value: 'Consultant', label: 'Consultant', count: postedMap.Consultant },
      ],
      experience: [
        { value: '0', label: 'Fresher', count: expMap[0] },
        { value: '1', label: '1 yr', count: expMap[1] },
        { value: '2', label: '2 yrs', count: expMap[2] },
        { value: '3', label: '3 yrs', count: expMap[3] },
        { value: '4', label: '4 yrs', count: expMap[4] },
        { value: '5', label: '5+ yrs', count: expMap[5] },
      ],
      freshness: [
        { value: '30', label: 'Last 30 days', count: freshMap[30] },
        { value: '15', label: 'Last 15 days', count: freshMap[15] },
        { value: '7', label: 'Last 7 days', count: freshMap[7] },
        { value: '3', label: 'Last 3 days', count: freshMap[3] },
        { value: '1', label: 'Last 1 day', count: freshMap[1] },
      ],
    };
  }, [jobs]);

  const filteredJobs = useMemo(() => {
    const q = query.trim().toLowerCase();
    const lq = locQuery.trim().toLowerCase();
    const now = Date.now();

    return jobs.filter((j) => {
      if (q) {
        const hay = `${j.title || ''} ${j.company || ''} ${(j.skills || []).join(' ')} ${j.description || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (lq) {
        if (!String(j.location || '').toLowerCase().includes(lq)) return false;
      }
      if (selectedLocations.length) {
        const locStr = String(j.location || '').toLowerCase();
        if (!selectedLocations.some((l) => locStr.includes(l.toLowerCase()))) return false;
      }
      if (expRadio !== '') {
        const yr = parseMinYears(j.experience);
        const target = Number(expRadio);
        if (target === 5 ? yr < 5 : yr > target && target === 0 ? true : yr < target) {
          if (target === 0 && yr !== 0) return false;
          if (target >= 1 && target < 5 && Math.abs(yr - target) > 1 && yr !== target) return false;
        }
      }
      if (minSalary > 0) {
        const maxSal = parseMaxSalaryLpa(j);
        if (maxSal > 0 && maxSal < minSalary) return false;
      }
      if (freshnessDays) {
        const created = j.postedAt || j.createdAt;
        if (created) {
          const ageDays = (now - new Date(created).getTime()) / 86400000;
          if (ageDays > Number(freshnessDays)) return false;
        }
      }
      if (selectedTypes.length) {
        const types = getJobTypeLabels(j);
        if (!selectedTypes.some((t) => types.includes(t))) return false;
      }
      if (selectedCompanies.length) {
        if (!selectedCompanies.includes(String(j.company || '').trim())) return false;
      }
      if (selectedFunctions.length) {
        const fn = String(j.department || j.function || j.category || 'Engineering').trim();
        if (!selectedFunctions.includes(fn)) return false;
      }
      if (selectedIndustries.length) {
        const ind = String(j.industry || 'IT / Software').trim();
        if (!selectedIndustries.includes(ind)) return false;
      }
      if (selectedEducations.length) {
        const edu = String(j.education || j.qualification || 'B.Tech / B.E').trim();
        if (!selectedEducations.includes(edu)) return false;
      }
      if (selectedPostedBy.length) {
        const pb = String(j.postedBy || '').toLowerCase().includes('consult') ? 'Consultant' : 'Company';
        if (!selectedPostedBy.includes(pb)) return false;
      }
      if (quickApplyOnly && j.externalApplyUrl) return false;
      return true;
    });
  }, [
    jobs,
    query,
    locQuery,
    selectedLocations,
    expRadio,
    minSalary,
    freshnessDays,
    selectedTypes,
    selectedCompanies,
    selectedFunctions,
    selectedIndustries,
    selectedEducations,
    selectedPostedBy,
    quickApplyOnly,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredJobs.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageJobs = filteredJobs.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const toggleSelectAll = () => {
    const selectable = pageJobs.filter((j) => !j.externalApplyUrl).slice(0, 15).map((j) => j.id);
    const allSelected = selectable.length > 0 && selectable.every((id) => selectedIds.includes(id));
    setSelectedIds(allSelected ? [] : selectable);
  };

  return (
    <div style={{ minHeight: '100vh', background: '#FAF9FC', color: '#17152B' }}>
      <style>{`
        .pj-layout {
          max-width: 1200px;
          margin: 0 auto;
          padding: 22px 20px 60px;
          display: grid;
          grid-template-columns: 264px minmax(0, 1fr);
          gap: 22px;
          align-items: start;
        }
        .pj-sidebar {
          position: sticky;
          top: 76px;
          max-height: calc(100vh - 94px);
          overflow-y: auto;
        }
        @media (max-width: 860px) {
          .pj-layout {
            grid-template-columns: 1fr;
            padding: 16px 14px 48px;
          }
          .pj-sidebar {
            position: static;
            max-height: 360px;
          }
        }
        @media (max-width: 640px) {
          .pj-search-form {
            flex-direction: column !important;
            align-items: stretch !important;
            border-radius: 14px !important;
            padding: 10px 12px !important;
            gap: 6px !important;
          }
          .pj-search-form > div {
            flex: 0 0 auto !important;
            width: 100% !important;
          }
          .pj-search-divider {
            display: none !important;
          }
          .pj-search-submit {
            width: 100% !important;
            border-radius: 999px !important;
          }
        }
      `}</style>
      {/* Fixed Top Navbar */}
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 60,
          background: 'rgba(255,255,255,0.97)',
          backdropFilter: 'blur(10px)',
          borderBottom: '1px solid #EAE8F0',
        }}
      >
        <div
          style={{
            maxWidth: 1280,
            margin: '0 auto',
            padding: '10px 20px',
            display: 'flex',
            alignItems: 'center',
            gap: 16,
            flexWrap: 'wrap',
          }}
        >
          <Link
            to="/"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              textDecoration: 'none',
              color: '#17152B',
              flexShrink: 0,
            }}
          >
            <span
              style={{
                width: 30,
                height: 30,
                borderRadius: 9,
                background: 'linear-gradient(135deg, #6900C7, #8B2CF5)',
                color: '#FFFFFF',
                fontWeight: 800,
                fontSize: 15,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              J
            </span>
            <span style={{ fontWeight: 800, fontSize: 18, letterSpacing: '-0.02em' }}>JobNest</span>
          </Link>

          <Link
            to="/"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              fontSize: 13.5,
              fontWeight: 600,
              color: '#6900C7',
              textDecoration: 'none',
              whiteSpace: 'nowrap',
            }}
          >
            <ChevronLeft size={15} /> Home
          </Link>

          <Link
            to="/companies"
            style={{ fontSize: 13.5, fontWeight: 600, color: '#3F3D56', textDecoration: 'none', whiteSpace: 'nowrap' }}
          >
            Companies
          </Link>

          {/* Inline Search Pill */}
          <form
            className="pj-search-form"
            onSubmit={handleTopSearch}
            style={{
              position: 'relative',
              zIndex: 30,
              flex: '1 1 380px',
              maxWidth: 560,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              background: '#FFFFFF',
              border: '1px solid #DDD8EC',
              borderRadius: 9999,
              padding: '5px 5px 5px 14px',
              boxShadow: '0 2px 10px rgba(23,21,43,0.04)',
            }}
          >
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by Skills, Company or Title"
              aria-label="Search jobs"
              style={{
                flex: '1.3 1 130px',
                minWidth: 0,
                border: 'none',
                outline: 'none',
                fontSize: 13,
                background: 'transparent',
                color: '#17152B',
              }}
            />
            <div className="pj-search-divider" style={{ width: 1, height: 20, background: '#EAE8F0', flexShrink: 0 }} />
            <LocationDropdown value={locQuery} onChange={setLocQuery} placeholder="Location" />
            <div className="pj-search-divider" style={{ width: 1, height: 20, background: '#EAE8F0', flexShrink: 0 }} />
            <ExperienceDropdown value={expInput} onChange={setExpInput} placeholder="Experience" />
            <button
              className="pj-search-submit"
              type="submit"
              aria-label="Search"
              style={{
                width: 34,
                height: 34,
                borderRadius: '50%',
                border: 'none',
                background: '#6900C7',
                color: '#FFFFFF',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                flexShrink: 0,
              }}
            >
              <Search size={15} />
            </button>
          </form>

          <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
            {candidate ? (
              <Link
                to="/candidate/dashboard"
                style={{
                  padding: '8px 16px',
                  borderRadius: 999,
                  background: '#6900C7',
                  color: '#FFFFFF',
                  fontSize: 13,
                  fontWeight: 700,
                  textDecoration: 'none',
                  whiteSpace: 'nowrap',
                }}
              >
                Dashboard
              </Link>
            ) : (
              <>
                <Link
                  to={`/candidate/login?next=${encodeURIComponent(`${location.pathname}${location.search}`)}`}
                  style={{
                    padding: '7px 16px',
                    borderRadius: 999,
                    background: '#F3E8FF',
                    color: '#6900C7',
                    fontSize: 13,
                    fontWeight: 700,
                    textDecoration: 'none',
                    whiteSpace: 'nowrap',
                  }}
                >
                  Login
                </Link>
                <Link
                  to="/candidate/register"
                  style={{
                    padding: '7px 16px',
                    borderRadius: 999,
                    background: '#6900C7',
                    color: '#FFFFFF',
                    fontSize: 13,
                    fontWeight: 700,
                    textDecoration: 'none',
                    whiteSpace: 'nowrap',
                  }}
                >
                  Register
                </Link>
                <Link
                  to="/company/login"
                  style={{
                    fontSize: 13,
                    fontWeight: 600,
                    color: '#3F3D56',
                    textDecoration: 'none',
                    whiteSpace: 'nowrap',
                  }}
                >
                  Employers Login
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Main 2-column layout (Sticky Filters + Live Jobs) */}
      <main className="pj-layout">
        {/* LEFT STICKY ALL FILTERS SIDEBAR */}
        <aside
          className="pj-sidebar"
          aria-label="All Filters"
          style={{
            background: '#FFFFFF',
            border: '1px solid #EAE8F0',
            borderRadius: 16,
            padding: '16px 18px',
            scrollbarWidth: 'thin',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: 10, borderBottom: '1px solid #F1EFF6' }}>
            <h2 style={{ margin: 0, fontSize: 15.5, fontWeight: 800 }}>All Filters</h2>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearAllFilters}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#6900C7',
                  fontSize: 12.5,
                  fontWeight: 600,
                  cursor: 'pointer',
                  padding: 0,
                }}
              >
                Clear all
              </button>
            )}
          </div>

          <FilterGroup
            title="Experience (yrs)"
            items={facets.experience}
            selected={expRadio}
            onToggle={(v) => {
              setExpRadio((prev) => (prev === v ? '' : v));
              setPage(1);
            }}
            radio
            defaultLimit={5}
          />

          <FilterGroup
            title="Location"
            items={facets.locations}
            selected={selectedLocations}
            onToggle={(v) => toggleArr(setSelectedLocations, v)}
            searchable
          />

          {/* Salary Range Slider */}
          <div style={{ padding: '14px 0', borderBottom: '1px solid #F1EFF6' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <span style={{ fontSize: 13.5, fontWeight: 700 }}>Salary (Annually)</span>
              <span style={{ fontSize: 11.5, fontWeight: 700, color: '#6900C7', background: '#F3E8FF', padding: '2px 8px', borderRadius: 999 }}>
                {minSalary === 0 ? 'Any' : `${minSalary}+ LPA`}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={30}
              step={2}
              value={minSalary}
              onChange={(e) => {
                setMinSalary(Number(e.target.value));
                setPage(1);
              }}
              style={{ width: '100%', accentColor: '#6900C7', cursor: 'pointer' }}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, color: '#8A889E' }}>
              <span>Any</span>
              <span>30+ LPA</span>
            </div>
          </div>

          <FilterGroup
            title="Job Freshness"
            items={facets.freshness}
            selected={freshnessDays}
            onToggle={(v) => {
              setFreshnessDays((prev) => (prev === v ? '' : v));
              setPage(1);
            }}
            radio
          />

          <FilterGroup
            title="Job Type"
            items={facets.types}
            selected={selectedTypes}
            onToggle={(v) => toggleArr(setSelectedTypes, v)}
          />

          <FilterGroup
            title="Company"
            items={facets.companies}
            selected={selectedCompanies}
            onToggle={(v) => toggleArr(setSelectedCompanies, v)}
            searchable
          />

          <FilterGroup
            title="Function"
            items={facets.functions}
            selected={selectedFunctions}
            onToggle={(v) => toggleArr(setSelectedFunctions, v)}
            searchable
          />

          <FilterGroup
            title="Industry"
            items={facets.industries}
            selected={selectedIndustries}
            onToggle={(v) => toggleArr(setSelectedIndustries, v)}
            searchable
          />

          <FilterGroup
            title="Education"
            items={facets.educations}
            selected={selectedEducations}
            onToggle={(v) => toggleArr(setSelectedEducations, v)}
            searchable
          />

          <FilterGroup
            title="Posted By"
            items={facets.postedBy}
            selected={selectedPostedBy}
            onToggle={(v) => toggleArr(setSelectedPostedBy, v)}
          />
        </aside>

        {/* CENTER RESULTS */}
        <section>
          <div style={{ marginBottom: 12 }}>
            <div style={{ fontSize: 14, color: '#686779', marginBottom: 10 }}>
              Showing <strong style={{ color: '#17152B' }}>{filteredJobs.length}</strong> Results For Jobs
            </div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 12,
                background: '#FFFFFF',
                border: '1px solid #EAE8F0',
                borderRadius: 12,
                padding: '10px 14px',
              }}
            >
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: '#3F3D56', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={
                    pageJobs.filter((j) => !j.externalApplyUrl).length > 0 &&
                    pageJobs
                      .filter((j) => !j.externalApplyUrl)
                      .slice(0, 15)
                      .every((j) => selectedIds.includes(j.id))
                  }
                  onChange={toggleSelectAll}
                  style={{ accentColor: '#6900C7' }}
                />
                <span>
                  Select all <span style={{ color: '#8A889E' }}>(upto 15 quick apply jobs)</span>
                </span>
              </label>

              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                {selectedIds.length > 0 && (
                  <button
                    type="button"
                    onClick={handleBulkApply}
                    style={{
                      padding: '6px 14px',
                      borderRadius: 999,
                      border: 'none',
                      background: '#6900C7',
                      color: '#FFFFFF',
                      fontSize: 12.5,
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    Quick Apply ({selectedIds.length})
                  </button>
                )}
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 600, color: '#17152B', cursor: 'pointer' }}>
                  <span>Quick Apply</span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={quickApplyOnly}
                    onClick={() => {
                      setQuickApplyOnly((v) => !v);
                      setPage(1);
                    }}
                    style={{
                      width: 38,
                      height: 22,
                      borderRadius: 999,
                      border: 'none',
                      background: quickApplyOnly ? '#6900C7' : '#D5D2E0',
                      position: 'relative',
                      cursor: 'pointer',
                      transition: 'background 0.15s ease',
                    }}
                  >
                    <span
                      style={{
                        position: 'absolute',
                        top: 3,
                        left: quickApplyOnly ? 19 : 3,
                        width: 16,
                        height: 16,
                        borderRadius: '50%',
                        background: '#FFFFFF',
                        transition: 'left 0.15s ease',
                      }}
                    />
                  </button>
                </label>
              </div>
            </div>
          </div>

          {loading ? (
            <div style={{ background: '#FFFFFF', border: '1px solid #EAE8F0', borderRadius: 14, padding: 36, textAlign: 'center', color: '#686779' }}>
              Loading live jobs…
            </div>
          ) : error ? (
            <div style={{ background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: 14, padding: 24, color: '#B91C1C' }}>
              {error}
            </div>
          ) : pageJobs.length === 0 ? (
            <div style={{ background: '#FFFFFF', border: '1px solid #EAE8F0', borderRadius: 14, padding: 40, textAlign: 'center' }}>
              <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 6 }}>No jobs match your filters</div>
              <p style={{ fontSize: 13.5, color: '#686779', marginBottom: 14 }}>
                Try clearing a filter or broadening your search terms.
              </p>
              <button
                type="button"
                onClick={clearAllFilters}
                style={{
                  padding: '8px 18px',
                  borderRadius: 999,
                  border: 'none',
                  background: '#6900C7',
                  color: '#FFFFFF',
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {pageJobs.map((job) => {
                const brandLogo = getCompanyLogo(job.company);
                const resolvedLogo = job.companyLogo || brandLogo?.logo || '';
                const isExternal = Boolean(job.externalApplyUrl);
                const checked = selectedIds.includes(job.id);
                const skillsText = Array.isArray(job.skills) ? job.skills.join(', ') : '';

                return (
                  <article
                    key={job.id}
                    onClick={() => navigate(`/jobs/${job.id}`)}
                    style={{
                      background: '#FFFFFF',
                      border: '1px solid #EAE8F0',
                      borderRadius: 14,
                      padding: '18px 20px',
                      cursor: 'pointer',
                      transition: 'box-shadow 0.15s ease, border-color 0.15s ease',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.borderColor = '#C4B5FD';
                      e.currentTarget.style.boxShadow = '0 8px 24px rgba(105,0,199,0.07)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.borderColor = '#EAE8F0';
                      e.currentTarget.style.boxShadow = 'none';
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14 }}>
                      {!isExternal && (
                        <input
                          type="checkbox"
                          checked={checked}
                          onClick={(e) => e.stopPropagation()}
                          onChange={() => toggleArr(setSelectedIds, job.id)}
                          aria-label={`Select ${job.title}`}
                          style={{ marginTop: 4, accentColor: '#6900C7', cursor: 'pointer', flexShrink: 0 }}
                        />
                      )}

                      <div style={{ flex: 1, minWidth: 0 }}>
                        <h3 style={{ margin: '0 0 4px', fontSize: 16.5, fontWeight: 700, color: '#17152B' }}>
                          {job.title}
                        </h3>
                        <div style={{ fontSize: 13.5, color: '#5A5872', fontWeight: 500, marginBottom: 8 }}>
                          {job.company}
                        </div>

                        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 14, fontSize: 13, color: '#5A5872', marginBottom: 8 }}>
                          {job.experience && (
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                              <Briefcase size={14} color="#7A7890" />
                              {job.experience}
                            </span>
                          )}
                          {job.location && (
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                              <MapPin size={14} color="#7A7890" />
                              {job.location}
                            </span>
                          )}
                        </div>

                        {skillsText && (
                          <div
                            style={{
                              fontSize: 13,
                              color: '#5A5872',
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              marginBottom: 10,
                            }}
                          >
                            <span style={{ color: '#686779' }}>Skills:</span> {skillsText}
                          </div>
                        )}

                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 5,
                            padding: '3px 9px',
                            borderRadius: 6,
                            background: '#E6F7F4',
                            color: '#0B7A6B',
                            fontSize: 11.5,
                            fontWeight: 600,
                          }}
                        >
                          <Clock size={12} />
                          Early Applicant
                        </span>
                      </div>

                      {/* Company Logo */}
                      <div
                        style={{
                          width: 64,
                          height: 48,
                          borderRadius: 10,
                          border: '1px solid #EAE8F0',
                          background: '#FFFFFF',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          padding: 6,
                          flexShrink: 0,
                        }}
                      >
                        {resolvedLogo ? (
                          <img
                            src={resolvedLogo}
                            alt={job.company}
                            style={{
                              maxWidth: '100%',
                              maxHeight: '100%',
                              objectFit: 'contain',
                              borderRadius: brandLogo?.rounded ? 4 : 0,
                            }}
                          />
                        ) : (
                          <span style={{ fontSize: 15, fontWeight: 800, color: '#6900C7' }}>
                            {getInitials(job.company)}
                          </span>
                        )}
                      </div>
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 12,
                        marginTop: 14,
                        paddingTop: 12,
                        borderTop: '1px solid #F4F2F8',
                      }}
                    >
                      <span style={{ fontSize: 12, color: '#8A889E' }}>
                        {formatPostedAgo(job.postedAt || job.createdAt)}
                      </span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <button
                          type="button"
                          onClick={(e) => handleSaveClick(e, job)}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 5,
                            padding: '6px 14px',
                            borderRadius: 8,
                            border: '1px solid #DDD8EC',
                            background: '#FFFFFF',
                            color: '#17152B',
                            fontSize: 12.5,
                            fontWeight: 600,
                            cursor: 'pointer',
                          }}
                        >
                          <Bookmark size={14} /> Save
                        </button>
                        <button
                          type="button"
                          onClick={(e) => handleApplyClick(e, job)}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 5,
                            padding: '6px 16px',
                            borderRadius: 8,
                            border: 'none',
                            background: '#F3E8FF',
                            color: '#6900C7',
                            fontSize: 12.5,
                            fontWeight: 700,
                            cursor: 'pointer',
                          }}
                        >
                          {isExternal ? (
                            <>
                              <ExternalLink size={13} /> Apply Now
                            </>
                          ) : (
                            <>
                              <Zap size={13} /> Quick Apply
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 8, marginTop: 24 }}>
              <button
                type="button"
                disabled={safePage === 1}
                onClick={() => {
                  setPage((p) => Math.max(1, p - 1));
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: '50%',
                  border: '1px solid #EAE8F0',
                  background: '#FFFFFF',
                  cursor: safePage === 1 ? 'not-allowed' : 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <ChevronLeft size={15} />
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => {
                    setPage(num);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: '50%',
                    border: num === safePage ? '1px solid #6900C7' : '1px solid #EAE8F0',
                    background: num === safePage ? '#6900C7' : '#FFFFFF',
                    color: num === safePage ? '#FFFFFF' : '#17152B',
                    fontSize: 13,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {num}
                </button>
              ))}
              <button
                type="button"
                disabled={safePage === totalPages}
                onClick={() => {
                  setPage((p) => Math.min(totalPages, p + 1));
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: '50%',
                  border: '1px solid #EAE8F0',
                  background: '#FFFFFF',
                  cursor: safePage === totalPages ? 'not-allowed' : 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <ChevronRight size={15} />
              </button>
            </div>
          )}
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
