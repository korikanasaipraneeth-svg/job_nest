import { useCallback, useEffect, useState } from 'react';
import {
  ShieldAlert,
  CheckCircle2,
  XCircle,
  Eye,
  RefreshCw,
  LayoutGrid,
  FileText,
  Plus,
  BookOpen,
  CheckSquare,
  Monitor,
  RotateCcw,
  Settings,
} from 'lucide-react';
import { useSuperAdminAuth } from '../context/SuperAdminAuthContext';

const TABS = [
  { id: 'overview', label: 'Overview', icon: LayoutGrid },
  { id: 'exams', label: 'Exam & Mock Tests', icon: FileText },
  { id: 'create', label: 'Create Exam', icon: Plus },
  { id: 'questions', label: 'Question Bank', icon: BookOpen },
  { id: 'approval', label: 'Question Approval', icon: CheckSquare },
  { id: 'monitoring', label: 'Live Monitoring & Sessions', icon: Monitor },
  { id: 'retakes', label: 'Retake Requests', icon: RotateCcw },
  { id: 'settings', label: 'Exam Settings', icon: Settings },
];

export default function ExamProctoringAdminPanel() {
  const { apiFetch } = useSuperAdminAuth();
  const [tab, setTab] = useState('overview');
  const [sessions, setSessions] = useState([]);
  const [retakeRequests, setRetakeRequests] = useState([]);
  const [overview, setOverview] = useState({ kpis: {}, exams: [], questions: [], results: [], settings: {} });
  const [selectedSessionId, setSelectedSessionId] = useState(null);
  const [sessionEvidence, setSessionEvidence] = useState({ evidence: [], events: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const [examForm, setExamForm] = useState({ title: '', subject: 'General', difficulty: 'Medium', durationMins: 60, totalMarks: 100, passingMarks: 40, isMockTest: true });
  const [qForm, setQForm] = useState({ text: '', type: 'MCQ', subject: 'General', difficulty: 'Medium', marks: 1, correctAnswer: '' });
  const [settingsForm, setSettingsForm] = useState({});

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [monRes, retRes, ovRes] = await Promise.all([
        apiFetch('/api/exams/monitor'),
        apiFetch('/api/exams/admin/retake-requests'),
        apiFetch('/api/super-admin/exams/overview'),
      ]);
      setSessions(monRes.sessions || []);
      setRetakeRequests(retRes.retakeRequests || []);
      setOverview(ovRes || { kpis: {}, exams: [], questions: [], results: [], settings: {} });
      setSettingsForm(ovRes?.settings || {});
    } catch (err) {
      setError(err?.message || 'Failed to load exam proctoring data.');
    } finally {
      setLoading(false);
    }
  }, [apiFetch]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleReviewRetake = async (requestId, decision) => {
    try {
      await apiFetch(`/api/exams/admin/retake-requests/${requestId}/review`, {
        method: 'POST',
        body: JSON.stringify({ decision }),
      });
      showToast(`Retake request ${decision.toLowerCase()}.`);
      await loadData();
    } catch (err) {
      setError(err?.message || 'Failed to review retake request.');
    }
  };

  const handleInspectSession = async (sessionId) => {
    setSelectedSessionId(sessionId);
    setError('');
    try {
      const data = await apiFetch(`/api/exams/admin/sessions/${sessionId}/evidence`);
      setSessionEvidence({ evidence: data.evidence || [], events: data.events || [] });
    } catch (err) {
      setError(err?.message || 'Failed to load session evidence.');
    }
  };

  const handleCreateExam = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/api/super-admin/exams', { method: 'POST', body: JSON.stringify(examForm) });
      setExamForm({ title: '', subject: 'General', difficulty: 'Medium', durationMins: 60, totalMarks: 100, passingMarks: 40, isMockTest: true });
      showToast('Examination created as Draft.');
      setTab('exams');
      loadData();
    } catch (err) {
      setError(err?.message || 'Failed to create exam.');
    }
  };

  const handleExamStatus = async (id, status) => {
    try {
      await apiFetch(`/api/super-admin/exams/${id}/status`, { method: 'POST', body: JSON.stringify({ status }) });
      showToast(`Exam marked as ${status}.`);
      loadData();
    } catch (err) {
      setError(err?.message || 'Failed to update exam status.');
    }
  };

  const handleCreateQuestion = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/api/super-admin/exams/questions', { method: 'POST', body: JSON.stringify(qForm) });
      setQForm({ text: '', type: 'MCQ', subject: 'General', difficulty: 'Medium', marks: 1, correctAnswer: '' });
      showToast('Question submitted for review.');
      loadData();
    } catch (err) {
      setError(err?.message || 'Failed to add question.');
    }
  };

  const handleReviewQuestion = async (id, decision) => {
    try {
      await apiFetch(`/api/super-admin/exams/questions/${id}/review`, { method: 'POST', body: JSON.stringify({ decision }) });
      showToast(`Question ${decision.toLowerCase()}.`);
      loadData();
    } catch (err) {
      setError(err?.message || 'Failed to review question.');
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/api/super-admin/exams/settings', { method: 'PUT', body: JSON.stringify(settingsForm) });
      showToast('Exam & proctoring settings saved.');
      loadData();
    } catch (err) {
      setError(err?.message || 'Failed to save settings.');
    }
  };

  const kpis = overview.kpis || {};
  const kpiCards = [
    { label: 'Total Exams', value: kpis.totalExams ?? 0 },
    { label: 'Published Exams', value: kpis.publishedExams ?? 0 },
    { label: 'Ongoing Sessions', value: kpis.ongoingSessions ?? 0 },
    { label: 'Submitted', value: kpis.submittedSessions ?? 0 },
    { label: 'Question Bank', value: kpis.totalQuestions ?? 0 },
    { label: 'Pending Retakes', value: kpis.pendingRetakes ?? 0 },
  ];

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      {toast && (
        <div style={{ position: 'fixed', bottom: 24, right: 24, zIndex: 1200, padding: '12px 18px', borderRadius: 10, background: '#f0fdf4', border: '1px solid #bbf7d0', color: '#166534', fontWeight: 600, fontSize: 13 }}>
          {toast}
        </div>
      )}

      <div className="cp-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 style={{ fontSize: 18, fontWeight: 700, margin: 0, display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            <ShieldAlert size={18} /> Exam Management, Mock Tests &amp; Proctoring Center
          </h2>
          <p style={{ fontSize: 13, color: 'var(--cp-text-muted)', margin: '4px 0 0' }}>
            Manage mock tests, centralized question bank, live proctoring, and retake approvals.
          </p>
        </div>
        <button type="button" onClick={loadData} className="cp-btn cp-btn-secondary cp-btn-sm" disabled={loading}>
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      <div className="cp-card" style={{ padding: 10, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        {TABS.map((t) => {
          const Icon = t.icon;
          return (
            <button key={t.id} type="button" className={`cp-btn cp-btn-sm ${tab === t.id ? 'cp-btn-primary' : 'cp-btn-secondary'}`} onClick={() => setTab(t.id)}>
              <Icon size={14} /> {t.label}
            </button>
          );
        })}
      </div>

      {error && (
        <div style={{ padding: 10, borderRadius: 8, background: '#fef2f2', color: '#dc2626', fontSize: 13 }}>
          {error}
        </div>
      )}

      {tab === 'overview' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 12 }}>
          {kpiCards.map((k) => (
            <div key={k.label} className="cp-card" style={{ padding: 14 }}>
              <div style={{ fontSize: 12, color: 'var(--cp-text-muted)' }}>{k.label}</div>
              <div style={{ fontSize: 22, fontWeight: 700, color: 'var(--cp-primary)' }}>{k.value}</div>
            </div>
          ))}
        </div>
      )}

      {tab === 'exams' && (
        <div className="cp-card">
          <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 12 }}>Examinations &amp; Mock Tests ({(overview.exams || []).length})</h3>
          {(overview.exams || []).length === 0 ? (
            <p style={{ fontSize: 13, color: '#64748b' }}>No examinations created yet.</p>
          ) : (
            overview.exams.map((ex) => (
              <div key={ex.id} style={{ padding: 12, border: '1px solid var(--cp-border)', borderRadius: 8, marginBottom: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                <div>
                  <div style={{ fontWeight: 700 }}>{ex.title}</div>
                  <div style={{ fontSize: 12, color: '#64748b' }}>{ex.subject} • {ex.durationMins} mins • {ex.totalMarks} marks</div>
                </div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <span className="cp-badge cp-badge-primary">{ex.status}</span>
                  {ex.status !== 'Published' && (
                    <button type="button" className="cp-btn cp-btn-primary cp-btn-sm" onClick={() => handleExamStatus(ex.id, 'Published')}>Publish</button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'create' && (
        <form className="cp-card" style={{ display: 'flex', flexDirection: 'column', gap: 12, maxWidth: 540 }} onSubmit={handleCreateExam}>
          <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>Create Examination / Mock Test</h3>
          <input className="cp-input" placeholder="Examination Title" value={examForm.title} onChange={(e) => setExamForm({ ...examForm, title: e.target.value })} required />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <input className="cp-input" placeholder="Subject" value={examForm.subject} onChange={(e) => setExamForm({ ...examForm, subject: e.target.value })} />
            <select className="cp-select" value={examForm.difficulty} onChange={(e) => setExamForm({ ...examForm, difficulty: e.target.value })}>
              <option value="Easy">Easy</option>
              <option value="Medium">Medium</option>
              <option value="Hard">Hard</option>
            </select>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
            <input type="number" className="cp-input" placeholder="Duration (mins)" value={examForm.durationMins} onChange={(e) => setExamForm({ ...examForm, durationMins: Number(e.target.value) })} />
            <input type="number" className="cp-input" placeholder="Total Marks" value={examForm.totalMarks} onChange={(e) => setExamForm({ ...examForm, totalMarks: Number(e.target.value) })} />
            <input type="number" className="cp-input" placeholder="Passing Marks" value={examForm.passingMarks} onChange={(e) => setExamForm({ ...examForm, passingMarks: Number(e.target.value) })} />
          </div>
          <button type="submit" className="cp-btn cp-btn-primary cp-btn-sm">Save Examination</button>
        </form>
      )}

      {(tab === 'questions' || tab === 'approval') && (
        <div className="cp-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {tab === 'questions' && (
            <form onSubmit={handleCreateQuestion} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>Add Question to Bank</h3>
              <textarea className="cp-input" rows={2} placeholder="Question text..." value={qForm.text} onChange={(e) => setQForm({ ...qForm, text: e.target.value })} required />
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <input className="cp-input" placeholder="Subject" value={qForm.subject} onChange={(e) => setQForm({ ...qForm, subject: e.target.value })} />
                <input className="cp-input" placeholder="Correct Answer" value={qForm.correctAnswer} onChange={(e) => setQForm({ ...qForm, correctAnswer: e.target.value })} />
                <button type="submit" className="cp-btn cp-btn-primary cp-btn-sm"><Plus size={14} /> Submit for Review</button>
              </div>
            </form>
          )}
          <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>Question Bank ({(overview.questions || []).length})</h3>
          {(overview.questions || []).map((q) => (
            <div key={q.id} style={{ padding: 10, border: '1px solid var(--cp-border)', borderRadius: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, fontSize: 13 }}>
              <div>
                <div style={{ fontWeight: 600 }}>{q.text}</div>
                <div style={{ fontSize: 11, color: '#64748b' }}>{q.subject} • {q.type} • {q.approvalStatus}</div>
              </div>
              {q.approvalStatus === 'Submitted for Review' && (
                <div style={{ display: 'flex', gap: 6 }}>
                  <button type="button" className="cp-btn cp-btn-primary cp-btn-sm" onClick={() => handleReviewQuestion(q.id, 'Approved')}>Approve</button>
                  <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => handleReviewQuestion(q.id, 'Rejected')}>Reject</button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {(tab === 'overview' || tab === 'retakes') && (
        <div className="cp-card" style={{ padding: 16 }}>
          <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 10 }}>Retake Requests ({retakeRequests.length})</h3>
          {loading ? (
            <p style={{ fontSize: 13, color: '#64748b' }}>Loading...</p>
          ) : retakeRequests.length === 0 ? (
            <p style={{ fontSize: 13, color: '#64748b' }}>No retake requests submitted yet.</p>
          ) : (
            <div style={{ display: 'grid', gap: 10 }}>
              {retakeRequests.map((req) => (
                <div key={req.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: 12, borderRadius: 10, border: '1px solid #e2e8f0', flexWrap: 'wrap', gap: 10 }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>Candidate: {req.candidateId} • {req.status}</div>
                    <div style={{ fontSize: 12, color: '#64748b' }}>Reason: {req.reason}</div>
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button type="button" className="cp-btn cp-btn-primary cp-btn-sm" onClick={() => handleReviewRetake(req.id, 'Approved')}>
                      <CheckCircle2 size={14} /> Approve
                    </button>
                    <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => handleReviewRetake(req.id, 'Rejected')}>
                      <XCircle size={14} /> Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {(tab === 'overview' || tab === 'monitoring') && (
        <div className="cp-card" style={{ padding: 16 }}>
          <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 10 }}>Exam Sessions &amp; Evidence ({sessions.length})</h3>
          {sessions.length === 0 ? (
            <p style={{ fontSize: 13, color: '#64748b' }}>No live or past exam sessions recorded.</p>
          ) : (
            <div style={{ display: 'grid', gap: 10 }}>
              {sessions.map((s) => (
                <div key={s.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: 12, borderRadius: 10, border: '1px solid #e2e8f0', flexWrap: 'wrap', gap: 10 }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>{s.candidateId} • {s.status}</div>
                    <div style={{ fontSize: 12, color: '#64748b' }}>Session: {s.id} • Events: {s.eventsCount || 0}</div>
                  </div>
                  <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => handleInspectSession(s.id)}>
                    <Eye size={14} /> Inspect Evidence
                  </button>
                </div>
              ))}
            </div>
          )}

          {selectedSessionId && (
            <div style={{ marginTop: 14, padding: 12, borderRadius: 8, background: '#f8fafc', fontSize: 12 }}>
              <div style={{ fontWeight: 700, marginBottom: 6 }}>Session {selectedSessionId} Evidence ({sessionEvidence.evidence.length}) &amp; Events ({sessionEvidence.events.length})</div>
              {sessionEvidence.events.slice(0, 10).map((ev, i) => (
                <div key={i}>{ev.type || ev.event} — {ev.timestamp}</div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'settings' && (
        <form className="cp-card" style={{ display: 'flex', flexDirection: 'column', gap: 12, maxWidth: 460 }} onSubmit={handleSaveSettings}>
          <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>Exam &amp; Proctoring Policies</h3>
          <label style={{ fontSize: 13, display: 'flex', alignItems: 'center', gap: 8 }}>
            <input type="checkbox" checked={Boolean(settingsForm.enableTabSwitchDetection)} onChange={(e) => setSettingsForm({ ...settingsForm, enableTabSwitchDetection: e.target.checked })} />
            Enable Tab-Switch Detection
          </label>
          <label style={{ fontSize: 13, display: 'flex', alignItems: 'center', gap: 8 }}>
            <input type="checkbox" checked={Boolean(settingsForm.requireCandidateConsent)} onChange={(e) => setSettingsForm({ ...settingsForm, requireCandidateConsent: e.target.checked })} />
            Require Candidate Consent Before Webcam/Mic Monitoring
          </label>
          <button type="submit" className="cp-btn cp-btn-primary cp-btn-sm">Save Exam Settings</button>
        </form>
      )}
    </div>
  );
}
