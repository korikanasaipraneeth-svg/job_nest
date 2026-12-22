import { useCallback, useEffect, useState } from 'react';
import {
  Calendar,
  CalendarClock,
  CalendarPlus,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  MessageSquare,
  Plus,
  RefreshCw,
  Search,
  Star,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { useCompanyAuth } from '../context/CompanyAuthContext';

const TABS = ['Overview & Management', 'Schedule Interview', 'Calendar', 'Assessments'];
const ROUNDS = ['Initial Screening', 'HR Interview', 'Technical Round 1', 'Technical Round 2', 'Managerial Round', 'Final Interview'];
const STATUS_BADGE = {
  Scheduled: 'cp-badge-info',
  Confirmed: 'cp-badge-purple',
  Completed: 'cp-badge-success',
  Rescheduled: 'cp-badge-warning',
  Cancelled: 'cp-badge-danger',
  'No Show': 'cp-badge-danger',
};

export default function CompanyInterviews() {
  const { apiFetch } = useCompanyAuth();

  const [tab, setTab] = useState('Overview & Management');
  const [interviews, setInterviews] = useState([]);
  const [assessments, setAssessments] = useState([]);
  const [stats, setStats] = useState({ total: 0, scheduled: 0, today: 0, completed: 0, pendingFeedback: 0, cancelled: 0, rescheduled: 0, awaitingDecision: 0 });
  const [teamMembers, setTeamMembers] = useState([]);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  // Filters
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [roundFilter, setRoundFilter] = useState('All');

  // Schedule Form
  const [form, setForm] = useState({
    candidateId: '',
    candidateName: '',
    candidateEmail: '',
    jobTitle: '',
    round: 'Technical Round 1',
    mode: 'Online',
    scheduledAt: '',
    timeZone: 'Asia/Kolkata',
    interviewer: '',
    meetingPlatform: 'Google Meet',
    meetingLink: '',
    location: '',
    instructions: '',
    notes: '',
  });
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  // Feedback Modal
  const [feedbackTarget, setFeedbackTarget] = useState(null);
  const [fbForm, setFbForm] = useState({
    technical: 4,
    communication: 4,
    problemSolving: 4,
    overallRating: 4,
    strengths: '',
    improvements: '',
    recommendation: 'Hire',
    comments: '',
  });

  // Assessment Form
  const [asmtForm, setAsmtForm] = useState({ title: '', category: 'Technical Assessment', jobTitle: '', duration: 60, totalMarks: 100, passingPct: 60, instructions: '' });
  const [assignTarget, setAssignTarget] = useState(null);
  const [assignForm, setAssignForm] = useState({ candidateName: '', candidateEmail: '', dueDate: '' });

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (statusFilter !== 'All') params.set('status', statusFilter);
      if (roundFilter !== 'All') params.set('round', roundFilter);

      const [intRes, teamRes, appRes] = await Promise.all([
        apiFetch(`/api/company/interviews?${params.toString()}`),
        apiFetch('/api/company/team').catch(() => ({ members: [] })),
        apiFetch('/api/company/applications').catch(() => ({ applications: [] })),
      ]);

      setInterviews(intRes.interviews || []);
      setAssessments(intRes.assessments || []);
      if (intRes.stats) setStats(intRes.stats);
      setTeamMembers(teamRes.members || []);
      setApplications(appRes.applications || []);
    } catch (e) {
      showToast(e?.message || 'Failed to load interviews', 'error');
    } finally {
      setLoading(false);
    }
  }, [apiFetch, search, statusFilter, roundFilter]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleSchedule = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!form.candidateName || !form.jobTitle || !form.scheduledAt) {
      setFormError('Candidate Name, Job Position, and Date/Time are required.');
      return;
    }
    setSaving(true);
    try {
      await apiFetch('/api/company/interviews', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      showToast('Interview scheduled successfully.');
      setForm({
        candidateId: '', candidateName: '', candidateEmail: '', jobTitle: '', round: 'Technical Round 1',
        mode: 'Online', scheduledAt: '', timeZone: 'Asia/Kolkata', interviewer: '', meetingPlatform: 'Google Meet',
        meetingLink: '', location: '', instructions: '', notes: '',
      });
      setTab('Overview & Management');
      loadAll();
    } catch (err) {
      setFormError(err?.message || 'Failed to schedule interview.');
    } finally {
      setSaving(false);
    }
  };

  const updateInterviewStatus = async (id, status) => {
    try {
      await apiFetch(`/api/company/interviews/${id}/status`, {
        method: 'POST',
        body: JSON.stringify({ status }),
      });
      showToast(`Interview marked as ${status}.`);
      loadAll();
    } catch (e) {
      showToast(e?.message || 'Status update failed', 'error');
    }
  };

  const submitFeedback = async (e) => {
    e.preventDefault();
    if (!feedbackTarget) return;
    try {
      await apiFetch(`/api/company/interviews/${feedbackTarget.id}/feedback`, {
        method: 'POST',
        body: JSON.stringify(fbForm),
      });
      showToast('Evaluation feedback submitted.');
      setFeedbackTarget(null);
      loadAll();
    } catch (err) {
      showToast(err?.message || 'Failed to submit feedback', 'error');
    }
  };

  const handleCreateAssessment = async (e) => {
    e.preventDefault();
    if (!asmtForm.title) return;
    try {
      await apiFetch('/api/company/assessments', {
        method: 'POST',
        body: JSON.stringify(asmtForm),
      });
      showToast('Assessment created.');
      setAsmtForm({ title: '', category: 'Technical Assessment', jobTitle: '', duration: 60, totalMarks: 100, passingPct: 60, instructions: '' });
      loadAll();
    } catch (err) {
      showToast(err?.message || 'Failed to create assessment', 'error');
    }
  };

  const handleAssignAssessment = async (e) => {
    e.preventDefault();
    if (!assignTarget || !assignForm.candidateName) return;
    try {
      await apiFetch(`/api/company/assessments/${assignTarget.id}/assign`, {
        method: 'POST',
        body: JSON.stringify(assignForm),
      });
      showToast('Assessment assigned to candidate.');
      setAssignTarget(null);
      setAssignForm({ candidateName: '', candidateEmail: '', dueDate: '' });
      loadAll();
    } catch (err) {
      showToast(err?.message || 'Assignment failed', 'error');
    }
  };

  const kpiCards = [
    { label: 'Total Interviews', value: stats.total, icon: CalendarClock, color: 'var(--cp-primary)' },
    { label: 'Scheduled', value: stats.scheduled, icon: Clock, color: 'var(--cp-info)' },
    { label: 'Interviews Today', value: stats.today, icon: Calendar, color: 'var(--cp-secondary)' },
    { label: 'Completed', value: stats.completed, icon: CheckCircle2, color: 'var(--cp-success)' },
    { label: 'Pending Feedback', value: stats.pendingFeedback, icon: MessageSquare, color: 'var(--cp-warning)' },
    { label: 'Cancelled', value: stats.cancelled, icon: XCircle, color: 'var(--cp-error)' },
    { label: 'Rescheduled', value: stats.rescheduled, icon: RefreshCw, color: 'var(--cp-warning)' },
    { label: 'Awaiting Decision', value: stats.awaitingDecision, icon: Users, color: 'var(--cp-primary)' },
  ];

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
          <h1 style={{ fontSize: 22, fontWeight: 800, margin: 0 }}>Interviews &amp; Assessments</h1>
          <p style={{ fontSize: 13.5, color: 'var(--cp-text-muted)', margin: '4px 0 0' }}>
            Schedule interviews, detect conflicts, manage candidate assessments, and record structured evaluations.
          </p>
        </div>
        <button type="button" className="cp-btn cp-btn-primary" onClick={() => setTab('Schedule Interview')}>
          <CalendarPlus size={16} /> Schedule Interview
        </button>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 6, borderBottom: '1px solid var(--cp-border)', paddingBottom: 8, overflowX: 'auto' }}>
        {TABS.map((t) => (
          <button
            key={t}
            type="button"
            className={`cp-btn cp-btn-sm ${tab === t ? 'cp-btn-primary' : 'cp-btn-secondary'}`}
            onClick={() => setTab(t)}
          >
            {t}
          </button>
        ))}
      </div>

      {/* TAB 1: OVERVIEW & MANAGEMENT */}
      {tab === 'Overview & Management' && (
        <>
          <div className="cp-grid-4">
            {kpiCards.map((c) => {
              const Icon = c.icon;
              return (
                <div key={c.label} className="cp-card" style={{ padding: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontSize: 12, color: 'var(--cp-text-muted)', fontWeight: 600 }}>{c.label}</div>
                    <div style={{ fontSize: 22, fontWeight: 800, marginTop: 4 }}>{c.value}</div>
                  </div>
                  <Icon size={18} color={c.color} />
                </div>
              );
            })}
          </div>

          <div className="cp-card">
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 14, alignItems: 'center' }}>
              <div style={{ position: 'relative', flex: 1, minWidth: 220 }}>
                <Search size={15} style={{ position: 'absolute', left: 12, top: 11, color: 'var(--cp-text-muted)' }} />
                <input className="cp-input" style={{ paddingLeft: 34 }} placeholder="Search candidate, email, or job..." value={search} onChange={(e) => setSearch(e.target.value)} />
              </div>
              <select className="cp-select" style={{ width: 150 }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                {['All', 'Scheduled', 'Confirmed', 'Completed', 'Rescheduled', 'Cancelled', 'No Show'].map((s) => (
                  <option key={s} value={s}>{s === 'All' ? 'All Statuses' : s}</option>
                ))}
              </select>
              <select className="cp-select" style={{ width: 170 }} value={roundFilter} onChange={(e) => setRoundFilter(e.target.value)}>
                <option value="All">All Rounds</option>
                {ROUNDS.map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
              <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => { setSearch(''); setStatusFilter('All'); setRoundFilter('All'); }}>Clear</button>
            </div>

            <div className="cp-table-wrap">
              <table className="cp-table">
                <thead>
                  <tr>
                    <th>Candidate</th>
                    <th>Job Position</th>
                    <th>Round</th>
                    <th>Mode</th>
                    <th>Date &amp; Time</th>
                    <th>Interviewer</th>
                    <th>Status</th>
                    <th>Recommendation</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr><td colSpan={9} style={{ textAlign: 'center', padding: 32, color: 'var(--cp-text-muted)' }}>Loading interviews...</td></tr>
                  ) : interviews.length === 0 ? (
                    <tr><td colSpan={9} style={{ textAlign: 'center', padding: 36, color: 'var(--cp-text-muted)' }}>No interviews scheduled yet.</td></tr>
                  ) : (
                    interviews.map((i) => (
                      <tr key={i.id}>
                        <td style={{ fontWeight: 700 }}>{i.candidateName}</td>
                        <td>{i.jobTitle}</td>
                        <td>{i.round || 'Technical Round 1'}</td>
                        <td>{i.mode}</td>
                        <td>{new Date(i.scheduledAt).toLocaleString()}</td>
                        <td>{i.interviewer || '—'}</td>
                        <td><span className={`cp-badge ${STATUS_BADGE[i.status] || 'cp-badge-neutral'}`}>{i.status}</span></td>
                        <td>{i.recommendation ? <span className="cp-badge cp-badge-purple">{i.recommendation}</span> : '—'}</td>
                        <td>
                          <div style={{ display: 'flex', gap: 6 }}>
                            <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => setFeedbackTarget(i)}>
                              <Star size={13} /> Feedback
                            </button>
                            {i.status !== 'Cancelled' && (
                              <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" style={{ color: 'var(--cp-error)' }} onClick={() => updateInterviewStatus(i.id, 'Cancelled')}>
                                Cancel
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* TAB 2: SCHEDULE INTERVIEW */}
      {tab === 'Schedule Interview' && (
        <div className="cp-card">
          <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 14 }}>Schedule New Interview</h2>
          {formError && <div style={{ padding: 10, background: 'var(--cp-error-bg)', color: 'var(--cp-error)', borderRadius: 8, marginBottom: 14, fontSize: 13 }}>{formError}</div>}
          <form onSubmit={handleSchedule} className="cp-grid-3">
            <div>
              <label className="cp-label">Select from Applicants (Optional)</label>
              <select
                className="cp-select"
                value={form.candidateId}
                onChange={(e) => {
                  const app = applications.find((a) => a.id === e.target.value);
                  if (app) {
                    setForm({ ...form, candidateId: app.candidateId || app.id, candidateName: app.candidateName, candidateEmail: app.candidateEmail || '', jobTitle: app.jobTitle });
                  }
                }}
              >
                <option value="">-- Manual Entry --</option>
                {applications.map((a) => <option key={a.id} value={a.id}>{a.candidateName} — {a.jobTitle}</option>)}
              </select>
            </div>
            <div><label className="cp-label">Candidate Name *</label><input className="cp-input" value={form.candidateName} onChange={(e) => setForm({ ...form, candidateName: e.target.value })} /></div>
            <div><label className="cp-label">Candidate Email</label><input type="email" className="cp-input" value={form.candidateEmail} onChange={(e) => setForm({ ...form, candidateEmail: e.target.value })} /></div>
            <div><label className="cp-label">Job Position *</label><input className="cp-input" value={form.jobTitle} onChange={(e) => setForm({ ...form, jobTitle: e.target.value })} /></div>
            <div>
              <label className="cp-label">Interview Round</label>
              <select className="cp-select" value={form.round} onChange={(e) => setForm({ ...form, round: e.target.value })}>
                {ROUNDS.map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>
            <div>
              <label className="cp-label">Interview Mode</label>
              <select className="cp-select" value={form.mode} onChange={(e) => setForm({ ...form, mode: e.target.value })}>
                {['Online', 'Offline', 'Phone'].map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
            </div>
            <div><label className="cp-label">Date &amp; Time *</label><input type="datetime-local" className="cp-input" value={form.scheduledAt} onChange={(e) => setForm({ ...form, scheduledAt: e.target.value })} /></div>
            <div>
              <label className="cp-label">Assigned Interviewer</label>
              <select className="cp-select" value={form.interviewer} onChange={(e) => setForm({ ...form, interviewer: e.target.value })}>
                <option value="">Select Interviewer</option>
                {teamMembers.map((m) => <option key={m.id || m.email} value={m.name || m.email}>{m.name || m.email} ({m.role})</option>)}
              </select>
            </div>
            <div><label className="cp-label">Meeting Link / Location</label><input className="cp-input" placeholder="https://meet.google.com/..." value={form.meetingLink} onChange={(e) => setForm({ ...form, meetingLink: e.target.value })} /></div>
            <div style={{ gridColumn: '1 / -1' }}><label className="cp-label">Interview Instructions</label><textarea className="cp-textarea" rows={2} value={form.instructions} onChange={(e) => setForm({ ...form, instructions: e.target.value })} /></div>
            <div style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button type="button" className="cp-btn cp-btn-secondary" onClick={() => setTab('Overview & Management')}>Cancel</button>
              <button type="submit" className="cp-btn cp-btn-primary" disabled={saving}>{saving ? 'Scheduling...' : 'Schedule Interview'}</button>
            </div>
          </form>
        </div>
      )}

      {/* TAB 3: CALENDAR (AGENDA) */}
      {tab === 'Calendar' && (
        <div className="cp-card">
          <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 14 }}>Upcoming Interview Agenda</h2>
          {interviews.length === 0 ? (
            <p style={{ color: 'var(--cp-text-muted)', fontSize: 13.5 }}>No interviews on the calendar.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {interviews.map((i) => (
                <div key={i.id} style={{ padding: 14, border: '1px solid var(--cp-border)', borderRadius: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 14.5 }}>{new Date(i.scheduledAt).toLocaleString()} — {i.candidateName}</div>
                    <div style={{ fontSize: 12.5, color: 'var(--cp-text-muted)', marginTop: 2 }}>{i.jobTitle} • {i.round} • {i.mode} • Interviewer: {i.interviewer || 'Unassigned'}</div>
                  </div>
                  <span className={`cp-badge ${STATUS_BADGE[i.status] || 'cp-badge-neutral'}`}>{i.status}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: ASSESSMENTS */}
      {tab === 'Assessments' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="cp-card">
            <h2 style={{ fontSize: 17, fontWeight: 700, marginBottom: 12 }}>Create Candidate Assessment</h2>
            <form onSubmit={handleCreateAssessment} className="cp-grid-3">
              <div><label className="cp-label">Assessment Title *</label><input className="cp-input" value={asmtForm.title} onChange={(e) => setAsmtForm({ ...asmtForm, title: e.target.value })} /></div>
              <div>
                <label className="cp-label">Category</label>
                <select className="cp-select" value={asmtForm.category} onChange={(e) => setAsmtForm({ ...asmtForm, category: e.target.value })}>
                  {['Technical Assessment', 'Aptitude Assessment', 'Coding Assessment', 'Multiple Choice Questions', 'Communication Assessment'].map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div><label className="cp-label">Duration (mins)</label><input type="number" className="cp-input" value={asmtForm.duration} onChange={(e) => setAsmtForm({ ...asmtForm, duration: e.target.value })} /></div>
              <div style={{ gridColumn: '1 / -1' }}><button type="submit" className="cp-btn cp-btn-primary btn-sm"><Plus size={15} /> Create Assessment</button></div>
            </form>
          </div>

          <div className="cp-card">
            <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 12 }}>Assessments ({assessments.length})</h3>
            {assessments.length === 0 ? (
              <p style={{ color: 'var(--cp-text-muted)', fontSize: 13.5 }}>No assessments created yet.</p>
            ) : (
              assessments.map((a) => (
                <div key={a.id} style={{ padding: 14, border: '1px solid var(--cp-border)', borderRadius: 10, marginBottom: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                  <div>
                    <div style={{ fontWeight: 700 }}>{a.title}</div>
                    <div style={{ fontSize: 12.5, color: 'var(--cp-text-muted)' }}>{a.category} • {a.duration} mins • {(a.assignments || []).length} assigned</div>
                  </div>
                  <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => setAssignTarget(a)}>
                    <ClipboardCheck size={14} /> Assign Candidate
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Feedback Modal */}
      {feedbackTarget && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(23,21,43,0.5)', zIndex: 80, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
          <div className="cp-card" style={{ width: '100%', maxWidth: 620 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h2 style={{ fontSize: 18, fontWeight: 700, margin: 0 }}>Interview Feedback — {feedbackTarget.candidateName}</h2>
              <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => setFeedbackTarget(null)}><X size={15} /></button>
            </div>
            <form onSubmit={submitFeedback} className="cp-grid-2">
              <div><label className="cp-label">Technical (1-5)</label><input type="number" min="1" max="5" className="cp-input" value={fbForm.technical} onChange={(e) => setFbForm({ ...fbForm, technical: e.target.value })} /></div>
              <div><label className="cp-label">Communication (1-5)</label><input type="number" min="1" max="5" className="cp-input" value={fbForm.communication} onChange={(e) => setFbForm({ ...fbForm, communication: e.target.value })} /></div>
              <div><label className="cp-label">Problem Solving (1-5)</label><input type="number" min="1" max="5" className="cp-input" value={fbForm.problemSolving} onChange={(e) => setFbForm({ ...fbForm, problemSolving: e.target.value })} /></div>
              <div>
                <label className="cp-label">Recommendation</label>
                <select className="cp-select" value={fbForm.recommendation} onChange={(e) => setFbForm({ ...fbForm, recommendation: e.target.value })}>
                  {['Strong Hire', 'Hire', 'Hold', 'Further Evaluation Required', 'No Hire'].map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
              <div style={{ gridColumn: '1 / -1' }}><label className="cp-label">Comments</label><textarea className="cp-textarea" rows={3} value={fbForm.comments} onChange={(e) => setFbForm({ ...fbForm, comments: e.target.value })} /></div>
              <div style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button type="button" className="cp-btn cp-btn-secondary" onClick={() => setFeedbackTarget(null)}>Cancel</button>
                <button type="submit" className="cp-btn cp-btn-primary">Submit Feedback</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Assign Assessment Modal */}
      {assignTarget && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(23,21,43,0.5)', zIndex: 80, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
          <div className="cp-card" style={{ width: '100%', maxWidth: 480 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h3 style={{ fontSize: 16, fontWeight: 700, margin: 0 }}>Assign: {assignTarget.title}</h3>
              <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => setAssignTarget(null)}><X size={15} /></button>
            </div>
            <form onSubmit={handleAssignAssessment} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div><label className="cp-label">Candidate Name *</label><input className="cp-input" value={assignForm.candidateName} onChange={(e) => setAssignForm({ ...assignForm, candidateName: e.target.value })} /></div>
              <div><label className="cp-label">Candidate Email</label><input type="email" className="cp-input" value={assignForm.candidateEmail} onChange={(e) => setAssignForm({ ...assignForm, candidateEmail: e.target.value })} /></div>
              <div><label className="cp-label">Due Date</label><input type="date" className="cp-input" value={assignForm.dueDate} onChange={(e) => setAssignForm({ ...assignForm, dueDate: e.target.value })} /></div>
              <button type="submit" className="cp-btn cp-btn-primary">Assign Assessment</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
