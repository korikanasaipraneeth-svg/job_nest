import { useCallback, useEffect, useState } from 'react';
import { ShieldAlert, CheckCircle2, XCircle, Eye, RefreshCw } from 'lucide-react';
import { useSuperAdminAuth } from '../context/SuperAdminAuthContext';

export default function ExamProctoringAdminPanel() {
  const { apiFetch, token } = useSuperAdminAuth();
  const [sessions, setSessions] = useState([]);
  const [retakeRequests, setRetakeRequests] = useState([]);
  const [selectedSessionId, setSelectedSessionId] = useState(null);
  const [sessionEvidence, setSessionEvidence] = useState({ evidence: [], events: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [monRes, retRes] = await Promise.all([
        apiFetch('/api/exams/monitor'),
        apiFetch('/api/exams/admin/retake-requests'),
      ]);
      setSessions(monRes.sessions || []);
      setRetakeRequests(retRes.retakeRequests || []);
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

  return (
    <div style={{ display: 'grid', gap: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2 style={{ fontSize: 18, fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 8 }}>
          <ShieldAlert size={18} /> HRX Proctoring, Evidence &amp; Retake Management
        </h2>
        <button type="button" onClick={loadData} className="cp-btn cp-btn-secondary cp-btn-sm">
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      {error && (
        <div style={{ padding: 10, borderRadius: 8, background: '#fef2f2', color: '#dc2626', fontSize: 13 }}>
          {error}
        </div>
      )}

      {/* Retake Requests */}
      <div className="cp-card" style={{ padding: 16 }}>
        <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 10 }}>Retake Requests ({retakeRequests.length})</h3>
        {loading ? (
          <p style={{ fontSize: 13, color: '#64748b' }}>Loading...</p>
        ) : retakeRequests.length === 0 ? (
          <p style={{ fontSize: 13, color: '#64748b' }}>No retake requests submitted yet.</p>
        ) : (
          <div style={{ display: 'grid', gap: 10 }}>
            {retakeRequests.map((req) => (
              <div key={req.id} style={{ padding: 12, border: '1px solid #e2e8f0', borderRadius: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 13.5 }}>
                    {req.candidateName} • <span style={{ color: '#64748b', fontWeight: 500 }}>{req.status}</span>
                  </div>
                  <div style={{ fontSize: 12.5, color: '#dc2626' }}>Terminated: {req.terminationReason}</div>
                  <div style={{ fontSize: 12.5, color: '#334155' }}>Candidate Note: {req.candidateReason}</div>
                </div>
                {req.status === 'PENDING' && (
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button type="button" onClick={() => handleReviewRetake(req.id, 'APPROVED')} className="cp-btn cp-btn-primary cp-btn-sm">
                      <CheckCircle2 size={14} /> Approve Retake
                    </button>
                    <button type="button" onClick={() => handleReviewRetake(req.id, 'REJECTED')} className="cp-btn cp-btn-secondary cp-btn-sm">
                      <XCircle size={14} /> Reject
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Live & Recent Sessions */}
      <div className="cp-card" style={{ padding: 16 }}>
        <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 10 }}>Exam Sessions &amp; Evidence ({sessions.length})</h3>
        <div style={{ display: 'grid', gap: 8 }}>
          {sessions.map((s) => (
            <div key={s.id} style={{ padding: 10, border: '1px solid #e2e8f0', borderRadius: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: 13 }}>
                  {s.candidateName} — {s.title} (Attempt #{s.attemptNumber})
                </div>
                <div style={{ fontSize: 12, color: '#64748b' }}>
                  Status: <strong>{s.status}</strong> • Violations: {s.violationCount} • Evidence: {s.evidenceCount}
                </div>
              </div>
              <button type="button" onClick={() => handleInspectSession(s.id)} className="cp-btn cp-btn-secondary cp-btn-sm">
                <Eye size={14} /> Inspect Timeline &amp; Evidence
              </button>
            </div>
          ))}
        </div>
      </div>

      {selectedSessionId && (
        <div className="cp-card" style={{ padding: 16 }}>
          <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 10 }}>
            Session Evidence &amp; Security Timeline ({selectedSessionId})
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 10, marginBottom: 14 }}>
            {sessionEvidence.evidence.map((ev) => (
              <div key={ev.id} style={{ border: '1px solid #e2e8f0', borderRadius: 8, overflow: 'hidden', fontSize: 11.5 }}>
                <img
                  src={`/api/exams/admin/evidence/${ev.id}/image?token=${encodeURIComponent(token || '')}`}
                  alt={ev.eventType}
                  style={{ width: '100%', height: 110, objectFit: 'cover', display: 'block' }}
                />
                <div style={{ padding: 6 }}>
                  <strong>{ev.eventType}</strong>
                  <div style={{ color: '#64748b' }}>Conf: {Math.round(ev.confidence * 100)}%</div>
                </div>
              </div>
            ))}
          </div>
          <div style={{ fontSize: 12, maxHeight: 180, overflowY: 'auto', display: 'grid', gap: 4 }}>
            {sessionEvidence.events.map((e) => (
              <div key={e.id} style={{ padding: '4px 8px', background: '#f8fafc', borderRadius: 4 }}>
                <strong>[{e.severity}] {e.type}</strong>: {e.description || e.details} ({e.timestamp})
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
