import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Briefcase,
  Building2,
  CheckCircle2,
  MapPin,
  Search,
} from 'lucide-react';
import { useCandidateAuth } from '../context/CandidateAuthContext';
import { getCompanyLogo } from '../../utils/companyLogos';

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

function getBrandStyle(name = '') {
  const lower = name.toLowerCase();
  const key = Object.keys(BRAND_COLORS).find((k) => lower.includes(k));
  if (key) return BRAND_COLORS[key];
  const initials =
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0].toUpperCase())
      .join('') || 'CO';
  return { bg: 'var(--cp-lavender)', color: 'var(--cp-primary)', label: initials };
}

export default function CompaniesRecruiters() {
  const { apiFetch } = useCandidateAuth();
  const navigate = useNavigate();

  const [companies, setCompanies] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [industry, setIndustry] = useState('All');
  const [tab, setTab] = useState('all');
  const [togglingId, setTogglingId] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [compRes, jobsRes] = await Promise.all([
        apiFetch('/api/candidate/companies').catch(() => ({ companies: [] })),
        apiFetch('/api/candidate/jobs').catch(() => ({ jobs: [] })),
      ]);
      setCompanies(compRes.companies || []);
      setJobs(jobsRes.jobs || []);
    } finally {
      setLoading(false);
    }
  }, [apiFetch]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openJobsByCompany = useMemo(() => {
    const counts = {};
    jobs.forEach((j) => {
      if (j.companyId) counts[j.companyId] = (counts[j.companyId] || 0) + 1;
      if (j.company) {
        const key = String(j.company).toLowerCase();
        counts[key] = (counts[key] || 0) + 1;
      }
    });
    return counts;
  }, [jobs]);

  const industries = useMemo(
    () => ['All', ...Array.from(new Set(companies.map((c) => c.industry).filter(Boolean)))],
    [companies]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return companies.filter((c) => {
      if (tab === 'following' && !c.isFollowing) return false;
      if (industry !== 'All' && c.industry !== industry) return false;
      if (!q) return true;
      return (
        String(c.name || '').toLowerCase().includes(q) ||
        String(c.industry || '').toLowerCase().includes(q) ||
        String(c.location || '').toLowerCase().includes(q)
      );
    });
  }, [companies, tab, industry, query]);

  const followingCount = useMemo(
    () => companies.filter((c) => c.isFollowing).length,
    [companies]
  );

  const handleToggleFollow = async (companyId) => {
    setTogglingId(companyId);
    try {
      await apiFetch(`/api/candidate/companies/${companyId}/toggle-follow`, { method: 'POST' });
      setCompanies((prev) =>
        prev.map((c) => (c.id === companyId ? { ...c, isFollowing: !c.isFollowing } : c))
      );
    } finally {
      setTogglingId('');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* HEADER */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 800, color: 'var(--cp-text)', margin: 0 }}>
            Hiring Companies
          </h1>
          <p style={{ fontSize: 13.5, color: 'var(--cp-text-muted)', margin: '4px 0 0' }}>
            Explore verified employers, follow teams you like, and browse their open roles.
          </p>
        </div>

        <div
          style={{
            display: 'inline-flex',
            gap: 4,
            padding: 4,
            background: '#FFFFFF',
            border: '1px solid var(--cp-border)',
            borderRadius: 999,
          }}
        >
          <button
            type="button"
            onClick={() => setTab('all')}
            style={{
              padding: '7px 16px',
              borderRadius: 999,
              border: 'none',
              background: tab === 'all' ? '#17152B' : 'transparent',
              color: tab === 'all' ? '#FFFFFF' : 'var(--cp-text)',
              fontSize: 13,
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            All Companies
          </button>
          <button
            type="button"
            onClick={() => setTab('following')}
            style={{
              padding: '7px 16px',
              borderRadius: 999,
              border: 'none',
              background: tab === 'following' ? '#17152B' : 'transparent',
              color: tab === 'following' ? '#FFFFFF' : 'var(--cp-text)',
              fontSize: 13,
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Following{followingCount > 0 ? ` (${followingCount})` : ''}
          </button>
        </div>
      </div>

      {/* SEARCH & INDUSTRY FILTER */}
      <div className="cp-card" style={{ padding: 14, display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
        <div className="cp-input-wrap" style={{ flex: 1, minWidth: 220 }}>
          <Search size={15} className="cp-input-icon" />
          <input
            className="cp-input has-icon"
            placeholder="Search companies by name, industry, or city..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <select
          className="cp-select"
          style={{ width: 190 }}
          value={industry}
          onChange={(e) => setIndustry(e.target.value)}
          aria-label="Filter by industry"
        >
          {industries.map((ind) => (
            <option key={ind} value={ind}>
              {ind === 'All' ? 'All Industries' : ind}
            </option>
          ))}
        </select>
        {(query || industry !== 'All') && (
          <button
            type="button"
            className="cp-btn cp-btn-secondary cp-btn-sm"
            onClick={() => {
              setQuery('');
              setIndustry('All');
            }}
          >
            Clear
          </button>
        )}
      </div>

      {/* DIRECTORY GRID */}
      {loading ? (
        <div className="cp-card" style={{ padding: 36, textAlign: 'center', color: 'var(--cp-text-muted)' }}>
          Loading companies...
        </div>
      ) : filtered.length === 0 ? (
        <div className="cp-card" style={{ padding: 40, textAlign: 'center' }}>
          <Building2 size={32} color="var(--cp-text-muted)" style={{ marginBottom: 8 }} />
          <h3 style={{ margin: '0 0 6px', fontSize: 16 }}>No companies found</h3>
          <p style={{ margin: '0 0 14px', fontSize: 13, color: 'var(--cp-text-muted)' }}>
            {tab === 'following'
              ? "You aren't following any companies yet."
              : 'Try adjusting your search or industry filter.'}
          </p>
          <button
            type="button"
            className="cp-btn cp-btn-primary cp-btn-sm"
            onClick={() => {
              setTab('all');
              setQuery('');
              setIndustry('All');
            }}
          >
            Show All Companies
          </button>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))', gap: 16 }}>
          {filtered.map((comp) => {
            const brand = getBrandStyle(comp.name);
            const openCount =
              openJobsByCompany[comp.id] ??
              openJobsByCompany[String(comp.name || '').toLowerCase()] ??
              comp.openJobs ??
              0;
            const brandLogo = getCompanyLogo(comp.name);
            const logoUrl = comp.logoUrl || comp.logo || brandLogo?.logo || '';
            return (
              <div
                key={comp.id}
                className="cp-card"
                style={{
                  padding: 18,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: 14,
                  borderRadius: 16,
                }}
              >
                <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                  {logoUrl ? (
                    <div
                      style={{
                        width: 62,
                        height: 46,
                        padding: '6px 8px',
                        borderRadius: 12,
                        background: '#FFFFFF',
                        border: '1px solid var(--cp-border)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <img
                        src={logoUrl}
                        alt={comp.name}
                        style={{
                          maxWidth: '100%',
                          maxHeight: '100%',
                          objectFit: 'contain',
                          borderRadius: brandLogo?.rounded ? 4 : 0,
                        }}
                      />
                    </div>
                  ) : (
                    <div
                      style={{
                        width: 46,
                        height: 46,
                        borderRadius: 12,
                        background: brand.bg,
                        color: brand.color,
                        fontSize: brand.label.length > 2 ? 12 : 16,
                        fontWeight: 800,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      {brand.label}
                    </div>
                  )}
                  <div style={{ minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
                      <h3 style={{ margin: 0, fontSize: 15.5, fontWeight: 700, color: 'var(--cp-text)' }}>
                        {comp.name}
                      </h3>
                      {(comp.verified || comp.isVerified) && (
                        <CheckCircle2 size={14} color="var(--cp-primary)" />
                      )}
                    </div>
                    <div style={{ fontSize: 12.5, color: 'var(--cp-text-muted)', marginTop: 2 }}>
                      {comp.industry || 'Enterprise'}
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 8, fontSize: 12, color: '#475467' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <MapPin size={12} /> {comp.location || 'India'}
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontWeight: 600, color: 'var(--cp-secondary)' }}>
                        <Briefcase size={12} /> {openCount} open job{openCount === 1 ? '' : 's'}
                      </span>
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 8, paddingTop: 10, borderTop: '1px solid var(--cp-border)' }}>
                  <button
                    type="button"
                    disabled={togglingId === comp.id}
                    onClick={() => handleToggleFollow(comp.id)}
                    style={{
                      flex: 1,
                      padding: '8px 14px',
                      borderRadius: 999,
                      border: 'none',
                      background: comp.isFollowing ? 'var(--cp-mint)' : '#F4F5F7',
                      color: comp.isFollowing ? 'var(--cp-secondary)' : '#17152B',
                      fontSize: 13,
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    {comp.isFollowing ? 'Following' : '+ Follow'}
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate(`/candidate/jobs?q=${encodeURIComponent(comp.name)}`)}
                    style={{
                      flex: 1,
                      padding: '8px 14px',
                      borderRadius: 999,
                      border: 'none',
                      background: '#F3E8FF',
                      color: '#6A00C7',
                      fontSize: 13,
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    View Jobs
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
