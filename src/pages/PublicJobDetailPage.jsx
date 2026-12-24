import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bookmark,
  Briefcase,
  Building2,
  CheckCircle2,
  Clock,
  MapPin,
  Wallet,
  Zap,
} from 'lucide-react';
import { getCompanyLogo } from '../utils/companyLogos';
import SiteFooter from '../components/SiteFooter';
import { useCandidateAuth } from '../candidate/context/CandidateAuthContext';

export default function PublicJobDetailPage() {
  const { jobId } = useParams();
  const navigate = useNavigate();
  const { candidate } = useCandidateAuth();

  const [job, setJob] = useState(null);
  const [company, setCompany] = useState(null);
  const [similarJobs, setSimilarJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetch(`/api/jobs/${encodeURIComponent(jobId)}`)
      .then((r) => {
        if (!r.ok) throw new Error('Job not found.');
        return r.json();
      })
      .then((data) => {
        if (!cancelled) {
          setJob(data.job);
          setCompany(data.company);
          setSimilarJobs(data.similarJobs || []);
          setError('');
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Unable to load job.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [jobId]);

  const handleApplyOrSave = () => {
    if (!candidate) {
      navigate(`/candidate/login?next=${encodeURIComponent(`/candidate/jobs/${jobId}`)}`);
      return;
    }
    navigate(`/candidate/jobs/${jobId}`);
  };

  const brandLogo = job ? getCompanyLogo(job.company) : null;
  const resolvedLogo = job?.companyLogo || company?.logoUrl || brandLogo?.logo || '';

  return (
    <div style={{ minHeight: '100vh', background: '#FAF9FC', color: '#17152B' }}>
      <style>{`
        .pjd-grid {
          display: grid;
          grid-template-columns: minmax(0, 1fr) 310px;
          gap: 22px;
          align-items: start;
        }
        @media (max-width: 860px) {
          .pjd-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 50,
          background: 'rgba(255,255,255,0.97)',
          backdropFilter: 'blur(10px)',
          borderBottom: '1px solid #EAE8F0',
        }}
      >
        <div
          style={{
            maxWidth: 1120,
            margin: '0 auto',
            padding: '12px 20px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <Link to="/" style={{ color: '#3F3D56', fontWeight: 600, fontSize: 13.5, textDecoration: 'none' }}>
              Home
            </Link>
            <Link to="/jobs" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#6900C7', fontWeight: 700, fontSize: 13.5, textDecoration: 'none' }}>
              <ArrowLeft size={16} /> Back to Jobs
            </Link>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {candidate ? (
              <Link to="/candidate/dashboard" style={{ padding: '7px 16px', borderRadius: 999, background: '#6900C7', color: '#FFFFFF', fontSize: 13, fontWeight: 700, textDecoration: 'none' }}>
                Dashboard
              </Link>
            ) : (
              <>
                <Link to={`/candidate/login?next=${encodeURIComponent(`/candidate/jobs/${jobId}`)}`} style={{ padding: '7px 16px', borderRadius: 999, background: '#F3E8FF', color: '#6900C7', fontSize: 13, fontWeight: 700, textDecoration: 'none' }}>
                  Login
                </Link>
                <Link to="/candidate/register" style={{ padding: '7px 16px', borderRadius: 999, background: '#6900C7', color: '#FFFFFF', fontSize: 13, fontWeight: 700, textDecoration: 'none' }}>
                  Register
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main style={{ maxWidth: 1120, margin: '0 auto', padding: '24px 20px 60px' }}>
        {loading ? (
          <div style={{ background: '#FFFFFF', borderRadius: 16, border: '1px solid #EAE8F0', padding: 40, textAlign: 'center', color: '#686779' }}>
            Loading job details…
          </div>
        ) : error || !job ? (
          <div style={{ background: '#FEF2F2', borderRadius: 16, border: '1px solid #FECACA', padding: 30, color: '#B91C1C' }}>
            {error || 'Job not found.'}
          </div>
        ) : (
          <div className="pjd-grid">
            <section style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              <div style={{ background: '#FFFFFF', borderRadius: 16, border: '1px solid #EAE8F0', padding: 24 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16 }}>
                  <div>
                    <h1 style={{ margin: '0 0 6px', fontSize: 24, fontWeight: 800 }}>{job.title}</h1>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 15, color: '#5A5872', fontWeight: 600, marginBottom: 14 }}>
                      <Building2 size={15} /> {job.company}
                      {company?.verified && <CheckCircle2 size={15} color="#6900C7" />}
                    </div>
                  </div>
                  {resolvedLogo && (
                    <div style={{ width: 72, height: 52, borderRadius: 12, border: '1px solid #EAE8F0', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 6, flexShrink: 0 }}>
                      <img src={resolvedLogo} alt={job.company} style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} />
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, fontSize: 13.5, color: '#5A5872', marginBottom: 18 }}>
                  {job.experience && (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <Briefcase size={15} /> {job.experience}
                    </span>
                  )}
                  {job.location && (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <MapPin size={15} /> {job.location}
                    </span>
                  )}
                  {(job.salary || job.salaryRange) && (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <Wallet size={15} /> {job.salary || job.salaryRange}
                    </span>
                  )}
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#0B7A6B', fontWeight: 600 }}>
                    <Clock size={14} /> Early Applicant
                  </span>
                </div>

                <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={handleApplyOrSave}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 7,
                      padding: '10px 24px',
                      borderRadius: 999,
                      border: 'none',
                      background: '#6900C7',
                      color: '#FFFFFF',
                      fontSize: 14,
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    <Zap size={15} /> {candidate ? 'Apply Now' : 'Login to Apply'}
                  </button>
                  <button
                    type="button"
                    onClick={handleApplyOrSave}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 7,
                      padding: '10px 20px',
                      borderRadius: 999,
                      border: '1px solid #DDD8EC',
                      background: '#FFFFFF',
                      color: '#17152B',
                      fontSize: 14,
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    <Bookmark size={15} /> Save
                  </button>
                </div>
              </div>

              <div style={{ background: '#FFFFFF', borderRadius: 16, border: '1px solid #EAE8F0', padding: 24 }}>
                <h2 style={{ margin: '0 0 12px', fontSize: 17, fontWeight: 700 }}>Job Description</h2>
                <p style={{ margin: 0, fontSize: 14.5, lineHeight: 1.7, color: '#3F3D56', whiteSpace: 'pre-line' }}>
                  {job.description || 'No detailed description provided.'}
                </p>

                {Array.isArray(job.skills) && job.skills.length > 0 && (
                  <div style={{ marginTop: 22 }}>
                    <h3 style={{ margin: '0 0 10px', fontSize: 15, fontWeight: 700 }}>Key Skills</h3>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                      {job.skills.map((s) => (
                        <span key={s} style={{ padding: '5px 12px', borderRadius: 999, background: '#F3E8FF', color: '#6900C7', fontSize: 12.5, fontWeight: 600 }}>
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </section>

            <aside style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {similarJobs.length > 0 && (
                <div style={{ background: '#FFFFFF', borderRadius: 16, border: '1px solid #EAE8F0', padding: 18 }}>
                  <h3 style={{ margin: '0 0 12px', fontSize: 15, fontWeight: 700 }}>Similar Live Jobs</h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {similarJobs.map((sj) => (
                      <Link
                        key={sj.id}
                        to={`/jobs/${sj.id}`}
                        style={{
                          padding: 12,
                          borderRadius: 10,
                          border: '1px solid #F1EFF6',
                          textDecoration: 'none',
                          color: '#17152B',
                          display: 'block',
                        }}
                      >
                        <div style={{ fontSize: 13.5, fontWeight: 700, marginBottom: 2 }}>{sj.title}</div>
                        <div style={{ fontSize: 12.5, color: '#686779' }}>{sj.company} • {sj.location}</div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </aside>
          </div>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
