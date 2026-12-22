import { useEffect, useState } from 'react';
import { Search, Bookmark, CheckCircle2, MapPin, Briefcase, Wallet, Code2 } from 'lucide-react';
import { useCandidateAuth } from '../context/CandidateAuthContext';
import ReferenceCard from '../../components/ui/ReferenceCard';
import whyJobnestImg from '../../assets/why-jobnest.jpg';

function computeJobMatchScore(candidate, job) {
  if (!candidate) return null;
  const candSkills = new Set((candidate.skills || []).map((s) => String(s).trim().toLowerCase()).filter(Boolean));
  const jobSkills = (job.skills || []).map((s) => String(s).trim().toLowerCase()).filter(Boolean);
  const matchedSkills = jobSkills.filter((s) => candSkills.has(s));
  const skillScore = jobSkills.length ? matchedSkills.length / jobSkills.length : 0.5;

  const candRole = String(candidate.headline || candidate.preferredRoles || candidate.currentDesignation || '').toLowerCase();
  const jobTitle = String(job.title || '').toLowerCase();
  const roleWords = candRole.split(/\W+/).filter((w) => w.length > 2);
  const roleMatch = roleWords.some((w) => jobTitle.includes(w)) ? 1 : 0;

  const candLoc = String(candidate.location || '').toLowerCase().split(',')[0].trim();
  const jobLoc = String(job.location || '').toLowerCase();
  const locScore = jobLoc.includes('remote') || (candLoc && jobLoc.includes(candLoc)) ? 1 : 0.25;

  const total = Math.round((skillScore * 0.55 + roleMatch * 0.25 + locScore * 0.20) * 100);
  return Math.min(99, Math.max(45, total));
}

export default function FindJobs() {
  const { apiFetch, candidate } = useCandidateAuth();
  const [jobs, setJobs] = useState([]);
  const [query, setQuery] = useState('');
  const [workMode, setWorkMode] = useState('All');
  const [selectedJob, setSelectedJob] = useState(null);
  const [feedback, setFeedback] = useState('');

  const loadJobs = () => {
    apiFetch('/api/candidate/jobs').then((d) => {
      const list = d.jobs || [];
      setJobs(list);
      setSelectedJob((prev) => {
        if (!prev) return list[0] || null;
        return list.find((j) => j.id === prev.id) || list[0] || null;
      });
    });
  };

  useEffect(() => {
    loadJobs();
  }, [apiFetch]);

  const filtered = jobs
    .filter((j) => {
      const matchesQ =
        !query.trim() ||
        j.title.toLowerCase().includes(query.toLowerCase()) ||
        j.company.toLowerCase().includes(query.toLowerCase()) ||
        j.skills.some((s) => s.toLowerCase().includes(query.toLowerCase()));
      const matchesMode = workMode === 'All' || j.workMode === workMode;
      return matchesQ && matchesMode;
    })
    .map((j) => ({ ...j, matchScore: computeJobMatchScore(candidate, j) }))
    .sort((a, b) => (b.matchScore || 0) - (a.matchScore || 0));

  const handleApply = async (jobId) => {
    try {
      await apiFetch('/api/candidate/applications', {
        method: 'POST',
        body: JSON.stringify({ jobId }),
      });
      setFeedback('Application submitted successfully!');
      loadJobs();
    } catch (err) {
      setFeedback(err.message);
    }
    setTimeout(() => setFeedback(''), 3000);
  };

  const handleToggleSave = async (jobId) => {
    await apiFetch(`/api/candidate/saved-jobs/${jobId}`, { method: 'POST' });
    loadJobs();
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="cp-card" style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
        <div className="cp-input-wrap" style={{ flex: 1, minWidth: 220 }}>
          <Search size={16} className="cp-input-icon" />
          <input
            className="cp-input has-icon"
            placeholder="Search by role, skill, or company..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <select className="cp-select" style={{ width: 160 }} value={workMode} onChange={(e) => setWorkMode(e.target.value)}>
          <option value="All">All Work Modes</option>
          <option value="Remote">Remote</option>
          <option value="Hybrid">Hybrid</option>
          <option value="On-site">On-site</option>
        </select>
      </div>

      {feedback && (
        <div className="cp-alert cp-alert-success">
          <CheckCircle2 size={16} /> <span>{feedback}</span>
        </div>
      )}

      <div className="cp-grid-2">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {filtered.map((job) => (
            <div
              key={job.id}
              className="cp-card"
              style={{
                cursor: 'pointer',
                borderColor: selectedJob?.id === job.id ? 'var(--cp-primary)' : 'var(--cp-border)',
              }}
              onClick={() => setSelectedJob(job)}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <h3 style={{ fontSize: 16, fontWeight: 700, color: '#172033', margin: 0 }}>{job.title}</h3>
                    {job.matchScore && (
                      <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 999, background: '#F6EDFF', color: '#7000C8' }}>
                        {job.matchScore}% Match
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: 13, color: '#667085', marginTop: 3 }}>{job.company}</div>
                </div>
                <button
                  type="button"
                  className="cp-btn cp-btn-secondary cp-btn-sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleToggleSave(job.id);
                  }}
                >
                  <Bookmark size={14} fill={job.isSaved ? 'var(--cp-primary)' : 'none'} />
                </button>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 10, fontSize: 12, color: 'var(--cp-text-muted)' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><MapPin size={13} /> {job.location}</span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><Briefcase size={13} /> {job.experience}</span>
                <span>{job.salary}</span>
              </div>
            </div>
          ))}
        </div>

        {selectedJob && (
          <div style={{ position: 'sticky', top: 88, alignSelf: 'start' }}>
            <ReferenceCard
              bannerImage={whyJobnestImg}
              bannerAlt={selectedJob.company}
              avatarText={selectedJob.company?.slice(0, 2).toUpperCase() || 'JN'}
              badge={selectedJob.workMode ? `ACTIVE HIRING • ${selectedJob.workMode}` : 'ACTIVE HIRING'}
              badgeTone="purple"
              title={selectedJob.title}
              meta={[
                { icon: Briefcase, text: selectedJob.experience || 'Full-time' },
                { icon: MapPin, text: selectedJob.location },
              ]}
              rows={[
                { icon: Wallet, label: 'Avg. Salary', value: selectedJob.salary || 'Competitive' },
                {
                  icon: Code2,
                  label: 'Key Skills',
                  value: (selectedJob.skills || []).join(', ') || 'See job description',
                  mutedWeight: true,
                },
              ]}
              highlightLabel="Hiring company"
              highlightBadge={selectedJob.company?.slice(0, 2).toUpperCase() || 'JN'}
              highlightText={selectedJob.company}
              primaryAction={{
                label: selectedJob.isApplied ? 'Applied' : 'Apply Now',
                icon: CheckCircle2,
                solid: !selectedJob.isApplied,
                onClick: () => !selectedJob.isApplied && handleApply(selectedJob.id),
              }}
              secondaryAction={{
                label: selectedJob.isSaved ? 'Saved' : 'Save Job',
                onClick: () => handleToggleSave(selectedJob.id),
              }}
            >
              {selectedJob.description && (
                <p style={{ fontSize: 13.5, lineHeight: 1.6, color: 'var(--jn-text-secondary)', marginBottom: 16 }}>
                  {selectedJob.description}
                </p>
              )}
            </ReferenceCard>
          </div>
        )}
      </div>
    </div>
  );
}
