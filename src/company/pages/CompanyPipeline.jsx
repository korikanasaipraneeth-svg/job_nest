import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Award,
  BarChart3,
  Briefcase,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Eye,
  FileText,
  RefreshCw,
  Search,
  UserCheck,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { useCompanyAuth } from '../context/CompanyAuthContext';

const PIPELINE_STAGES = [
  { id: 'Applied', label: 'Applied', aliases: ['Applied', 'New'], color: '#2563EB' },
  { id: 'Under Review', label: 'Under Review', aliases: ['Under Review', 'Screening'], color: '#D97706' },
  { id: 'Shortlisted', label: 'Shortlisted', aliases: ['Shortlisted'], color: '#6A00C7' },
  { id: 'Assessment', label: 'Assessment', aliases: ['Assessment', 'Assessment Pending', 'Assessment Completed'], color: '#7C3AED' },
  { id: 'Interview', label: 'Interview', aliases: ['Interview', 'Interview Scheduled', 'Interview Completed'], color: '#D97706' },
  { id: 'Selected', label: 'Selected', aliases: ['Selected'], color: '#16A34A' },
  { id: 'Offer Released', label: 'Offer Released', aliases: ['Offer Released', 'Offer', 'Offer Accepted'], color: '#6A00C7' },
  { id: 'Hired', label: 'Hired', aliases: ['Hired'], color: '#16A34A' },
  { id: 'Rejected', label: 'Rejected', aliases: ['Rejected', 'Withdrawn'], color: '#DC2626' },
];

export default function CompanyPipeline() {
  const { apiFetch } = useCompanyAuth();
  const navigate = useNavigate();

  const [applications, setApplications] = useState([]);
  const [teamMembers, setTeamMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  // Filters
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('All');
  const [stageFilter, setStageFilter] = useState('All');
  const [recruiterFilter, setRecruiterFilter] = useState('All');
  const [sortBy, setSortBy] = useState('newest');
  const [showAnalytics, setShowAnalytics] = useState(false);

  // Drag & Drop + Modal
  const [draggedApp, setDraggedApp] = useState(null);
  const [activeApp, setActiveApp] = useState(null);

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  const loadPipeline = useCallback(async () => {
    setLoading(true);
    try {
      const [appRes, teamRes] = await Promise.all([
        apiFetch('/api/company/applications'),
        apiFetch('/api/company/team').catch(() => ({ members: [] })),
      ]);
      setApplications(appRes.applications || []);
      setTeamMembers(teamRes.members || []);
    } catch (e) {
      showToast(e?.message || 'Failed to load pipeline', 'error');
    } finally {
      setLoading(false);
    }
  }, [apiFetch]);

  useEffect(() => {
    loadPipeline();
  }, [loadPipeline]);

  const moveStage = async (appId, newStage) => {
    try {
      const res = await apiFetch(`/api/company/applications/${appId}/stage`, {
        method: 'POST',
        body: JSON.stringify({ status: newStage }),
      });
      setApplications((prev) => prev.map((a) => (a.id === appId ? { ...a, ...res.application } : a)));
      if (activeApp?.id === appId) setActiveApp((prev) => ({ ...prev, ...res.application }));
      showToast(`Candidate moved to ${newStage}.`);
    } catch (e) {
      showToast(e?.message || 'Failed to move stage', 'error');
    }
  };

  const assignRecruiter = async (appId, recruiter) => {
    try {
      const res = await apiFetch(`/api/company/applications/${appId}/assign`, {
        method: 'POST',
        body: JSON.stringify({ recruiter }),
      });
      setApplications((prev) => prev.map((a) => (a.id === appId ? { ...a, ...res.application } : a)));
      if (activeApp?.id === appId) setActiveApp((prev) => ({ ...prev, ...res.application }));
      showToast(`Assigned to ${recruiter || 'Unassigned'}.`);
    } catch (e) {
      showToast(e?.message || 'Assignment failed', 'error');
    }
  };

  const filteredApps = useMemo(() => {
    let list = [...applications];
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (a) =>
          (a.candidateName || '').toLowerCase().includes(q) ||
          (a.candidateEmail || '').toLowerCase().includes(q) ||
          (a.jobTitle || '').toLowerCase().includes(q)
      );
    }
    if (deptFilter !== 'All') list = list.filter((a) => (a.department || 'General') === deptFilter);
    if (recruiterFilter !== 'All') list = list.filter((a) => a.assignedRecruiter === recruiterFilter);
    if (stageFilter !== 'All') {
      const st = PIPELINE_STAGES.find((s) => s.id === stageFilter);
      if (st) list = list.filter((a) => st.aliases.includes(a.status));
    }

    if (sortBy === 'oldest') list.sort((a, b) => new Date(a.appliedAt || 0) - new Date(b.appliedAt || 0));
    else if (sortBy === 'name') list.sort((a, b) => (a.candidateName || '').localeCompare(b.candidateName || ''));
    else if (sortBy === 'experience') list.sort((a, b) => (Number(b.experience) || 0) - (Number(a.experience) || 0));
    else list.sort((a, b) => new Date(b.appliedAt || 0) - new Date(a.appliedAt || 0));

    return list;
  }, [applications, search, deptFilter, recruiterFilter, stageFilter, sortBy]);

  const stageCount = (aliases) => applications.filter((a) => aliases.includes(a.status)).length;

  const kpiCards = [
    { label: 'Total Applications', value: applications.length, filter: 'All', icon: Users, color: 'var(--cp-primary)' },
    { label: 'New / Applied', value: stageCount(['Applied', 'New']), filter: 'Applied', icon: Clock, color: 'var(--cp-info)' },
    { label: 'Under Review', value: stageCount(['Under Review', 'Screening']), filter: 'Under Review', icon: Eye, color: 'var(--cp-warning)' },
    { label: 'Shortlisted', value: stageCount(['Shortlisted']), filter: 'Shortlisted', icon: UserCheck, color: 'var(--cp-primary)' },
    { label: 'Assessments', value: stageCount(['Assessment', 'Assessment Pending']), filter: 'Assessment', icon: ClipboardCheck, color: 'var(--cp-secondary)' },
    { label: 'Interviews', value: stageCount(['Interview', 'Interview Scheduled']), filter: 'Interview', icon: CalendarClock, color: 'var(--cp-warning)' },
    { label: 'Selected', value: stageCount(['Selected']), filter: 'Selected', icon: CheckCircle2, color: 'var(--cp-success)' },
    { label: 'Offers Released', value: stageCount(['Offer Released', 'Offer']), filter: 'Offer Released', icon: Award, color: 'var(--cp-primary)' },
    { label: 'Hired', value: stageCount(['Hired']), filter: 'Hired', icon: Briefcase, color: 'var(--cp-success)' },
    { label: 'Rejected', value: stageCount(['Rejected']), filter: 'Rejected', icon: XCircle, color: 'var(--cp-error)' },
  ];

  const departments = useMemo(() => ['All', ...Array.from(new Set(applications.map((a) => a.department).filter(Boolean)))], [applications]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {toast && (
        <div
          style={{
            position: 'fixed',
            bottom: 24,
            right: 24,
            zIndex: 90,
            padding: '12px 18px',
            borderRadius: 10,
            background: toast.type === 'error' ? 'var(--cp-error)' : 'var(--cp-text)',
            color: '#fff',
            fontSize: 13.5,
            fontWeight: 600,
            boxShadow: 'var(--cp-shadow-md)',
          }}
        >
          {toast.msg}
        </div>
      )}

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 800, margin: 0 }}>Recruitment Pipeline</h1>
          <p style={{ fontSize: 13.5, color: 'var(--cp-text-muted)', margin: '4px 0 0' }}>
            Drag and drop candidates across 9 hiring stages, review profiles, and track funnel conversion.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" className="cp-btn cp-btn-secondary" onClick={() => setShowAnalytics((s) => !s)}>
            <BarChart3 size={15} /> {showAnalytics ? 'Hide Analytics' : 'Funnel Analytics'}
          </button>
          <button type="button" className="cp-btn cp-btn-primary" onClick={loadPipeline}>
            <RefreshCw size={15} /> Refresh
          </button>
        </div>
      </div>

      {/* 10 KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(165px, 1fr))', gap: 10 }}>
        {kpiCards.map((c) => {
          const Icon = c.icon;
          const active = stageFilter === c.filter && c.filter !== 'All';
          return (
            <div
              key={c.label}
              className="cp-card"
              onClick={() => setStageFilter(c.filter)}
              style={{
                padding: 12,
                cursor: 'pointer',
                borderColor: active ? 'var(--cp-primary)' : 'var(--cp-border)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <div>
                <div style={{ fontSize: 11.5, color: 'var(--cp-text-muted)', fontWeight: 600 }}>{c.label}</div>
                <div style={{ fontSize: 20, fontWeight: 800, marginTop: 2 }}>{c.value}</div>
              </div>
              <Icon size={17} color={c.color} />
            </div>
          );
        })}
      </div>

      {/* Funnel Analytics */}
      {showAnalytics && (
        <div className="cp-card">
          <h3 style={{ fontSize: 15.5, fontWeight: 700, margin: '0 0 12px' }}>Stage-Wise Funnel Distribution</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {PIPELINE_STAGES.map((st) => {
              const cnt = stageCount(st.aliases);
              const pct = applications.length > 0 ? Math.round((cnt / applications.length) * 100) : 0;
              return (
                <div key={st.id}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, marginBottom: 3 }}>
                    <span style={{ fontWeight: 600 }}>{st.label}</span>
                    <span><strong>{cnt}</strong> ({pct}%)</span>
                  </div>
                  <div style={{ height: 8, background: 'var(--cp-bg)', borderRadius: 999, overflow: 'hidden' }}>
                    <div style={{ width: `${pct}%`, height: '100%', background: st.color, borderRadius: 999 }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Filter Toolbar */}
      <div className="cp-card" style={{ padding: 14 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
          <div style={{ position: 'relative', flex: 1, minWidth: 220 }}>
            <Search size={15} style={{ position: 'absolute', left: 12, top: 11, color: 'var(--cp-text-muted)' }} />
            <input className="cp-input" style={{ paddingLeft: 34 }} placeholder="Search candidate, email, or job..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <select className="cp-select" style={{ width: 150 }} value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)}>
            {departments.map((d) => <option key={d} value={d}>{d === 'All' ? 'All Departments' : d}</option>)}
          </select>
          <select className="cp-select" style={{ width: 155 }} value={recruiterFilter} onChange={(e) => setRecruiterFilter(e.target.value)}>
            <option value="All">All Recruiters</option>
            {teamMembers.map((m) => <option key={m.id || m.email} value={m.name || m.email}>{m.name || m.email}</option>)}
          </select>
          <select className="cp-select" style={{ width: 145 }} value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="experience">Most Experience</option>
            <option value="name">Name (A-Z)</option>
          </select>
          <button
            type="button"
            className="cp-btn cp-btn-secondary cp-btn-sm"
            onClick={() => { setSearch(''); setDeptFilter('All'); setStageFilter('All'); setRecruiterFilter('All'); }}
          >
            Clear Filters
          </button>
        </div>
      </div>

      {/* 9-Stage Horizontal Kanban Board */}
      {loading ? (
        <div className="cp-card" style={{ padding: 40, textAlign: 'center', color: 'var(--cp-text-muted)' }}>Loading recruitment pipeline...</div>
      ) : (
        <div style={{ display: 'flex', gap: 14, overflowX: 'auto', paddingBottom: 12 }}>
          {PIPELINE_STAGES.map((stage) => {
            const items = filteredApps.filter((a) => stage.aliases.includes(a.status));
            return (
              <div
                key={stage.id}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (draggedApp && !stage.aliases.includes(draggedApp.status)) {
                    moveStage(draggedApp.id, stage.id);
                  }
                  setDraggedApp(null);
                }}
                className="cp-card"
                style={{
                  minWidth: 270,
                  maxWidth: 290,
                  flex: '0 0 275px',
                  padding: 12,
                  background: '#FAF9FD',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: 8, borderBottom: `2px solid ${stage.color}` }}>
                  <strong style={{ fontSize: 13.5 }}>{stage.label}</strong>
                  <span className="cp-badge cp-badge-neutral">{items.length}</span>
                </div>

                {items.length === 0 ? (
                  <div style={{ padding: '24px 10px', textAlign: 'center', fontSize: 12.5, color: 'var(--cp-text-muted)', border: '1px dashed var(--cp-border)', borderRadius: 8 }}>
                    No candidates in {stage.label}
                  </div>
                ) : (
                  items.map((item) => (
                    <div
                      key={item.id}
                      draggable
                      onDragStart={() => setDraggedApp(item)}
                      onClick={() => setActiveApp(item)}
                      style={{
                        padding: 12,
                        background: '#fff',
                        border: '1px solid var(--cp-border)',
                        borderRadius: 10,
                        cursor: 'grab',
                        boxShadow: 'var(--cp-shadow)',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                        <div style={{ fontWeight: 700, fontSize: 13.5, color: 'var(--cp-text)' }}>{item.candidateName || 'Candidate'}</div>
                        {item.resumeUrl && <FileText size={14} color="var(--cp-primary)" title="Resume available" />}
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--cp-primary)', fontWeight: 600, marginTop: 2 }}>{item.jobTitle}</div>
                      <div style={{ fontSize: 11.5, color: 'var(--cp-text-muted)', marginTop: 4 }}>
                        {item.experience || 0}y exp • {item.candidateLocation || 'India'}
                      </div>
                      {Array.isArray(item.skills) && item.skills.length > 0 && (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 6 }}>
                          {item.skills.slice(0, 3).map((s) => (
                            <span key={s} className="cp-badge cp-badge-neutral" style={{ fontSize: 10.5, padding: '2px 6px' }}>{s}</span>
                          ))}
                        </div>
                      )}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 8, paddingTop: 6, borderTop: '1px solid var(--cp-border)', fontSize: 11, color: 'var(--cp-text-muted)' }}>
                        <span>{item.assignedRecruiter || 'Unassigned'}</span>
                        <span>{item.appliedAt ? new Date(item.appliedAt).toLocaleDateString() : ''}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Candidate Profile & Stage Modal */}
      {activeApp && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(23,21,43,0.5)', zIndex: 80, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
          <div className="cp-card" style={{ width: '100%', maxWidth: 760, maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14 }}>
              <div>
                <h2 style={{ fontSize: 20, fontWeight: 800, margin: 0 }}>{activeApp.candidateName || 'Candidate'}</h2>
                <div style={{ fontSize: 13, color: 'var(--cp-text-muted)', marginTop: 4 }}>
                  {activeApp.jobTitle} ({activeApp.department}) • {activeApp.candidateEmail}
                </div>
              </div>
              <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => setActiveApp(null)}><X size={15} /></button>
            </div>

            <div className="cp-grid-2" style={{ padding: 12, background: 'var(--cp-bg)', borderRadius: 10, marginBottom: 16, fontSize: 13 }}>
              <div>
                <strong>Current Stage:</strong>
                <select className="cp-select" style={{ marginTop: 4, height: 34 }} value={activeApp.status} onChange={(e) => moveStage(activeApp.id, e.target.value)}>
                  {PIPELINE_STAGES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
                </select>
              </div>
              <div>
                <strong>Assigned Recruiter:</strong>
                <select className="cp-select" style={{ marginTop: 4, height: 34 }} value={activeApp.assignedRecruiter || ''} onChange={(e) => assignRecruiter(activeApp.id, e.target.value)}>
                  <option value="">Unassigned</option>
                  {teamMembers.map((m) => <option key={m.id || m.email} value={m.name || m.email}>{m.name || m.email}</option>)}
                </select>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
              <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => { setActiveApp(null); navigate('/company/interviews'); }}>
                <CalendarClock size={14} /> Schedule Interview
              </button>
              <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => { setActiveApp(null); navigate('/company/offers'); }}>
                <Award size={14} /> Manage Offer
              </button>
              {activeApp.resumeUrl && (
                <a href={activeApp.resumeUrl} target="_blank" rel="noreferrer" className="cp-btn cp-btn-primary cp-btn-sm" style={{ textDecoration: 'none' }}>
                  <FileText size={14} /> View Resume
                </a>
              )}
            </div>

            {Array.isArray(activeApp.timeline) && activeApp.timeline.length > 0 && (
              <div>
                <h4 style={{ fontSize: 14, fontWeight: 700, marginBottom: 8 }}>Recruitment Activity Timeline</h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {activeApp.timeline.map((t, i) => (
                    <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 10px', background: 'var(--cp-bg)', borderRadius: 8, fontSize: 12.5 }}>
                      <span><strong>{t.stage}</strong>{t.actor ? ` by ${t.actor}` : ''}</span>
                      <span style={{ color: 'var(--cp-text-muted)' }}>{new Date(t.date).toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
