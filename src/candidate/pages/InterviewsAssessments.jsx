import { useEffect, useState } from 'react';
import { CalendarCheck, Clock, FileText, CheckCircle2, Play, ArrowRight } from 'lucide-react';
import { useCandidateAuth } from '../context/CandidateAuthContext';

const SAMPLE_QUESTIONS = [
  { id: 'q1', section: 'Aptitude || Simplifying Algebraic Expressions', title: 'Q1: Quantitative Ability: Simplest Expression', type: 'MCQ' },
  { id: 'q2', section: 'Aptitude || Simplifying Algebraic Expressions', title: 'Q2: Quantitative Ability: Modified Way', type: 'MCQ' },
  { id: 'q3', section: 'Aptitude || Remainders', title: 'Q3: Qualitative Aptitude: Remainder Theorem', type: 'MCQ' },
  { id: 'q4', section: 'Aptitude || Spotting the Errors', title: 'Q4: Verbal Ability: Sentence Correction', type: 'MCQ' },
];

export default function InterviewsAssessments() {
  const { apiFetch } = useCandidateAuth();
  const [tab, setTab] = useState('assessments');
  const [data, setData] = useState({ upcomingInterviews: [], pastInterviews: [], assessments: [] });

  // Assessment Flow: 'list' | 'instructions' | 'checks' | 'declaration' | 'running' | 'submitted'
  const [flowStep, setFlowStep] = useState('list');
  const [declared, setDeclared] = useState(false);
  const [solvedIds, setSolvedIds] = useState([]);

  useEffect(() => {
    apiFetch('/api/candidate/interviews').then(setData);
  }, [apiFetch]);

  const toggleSolve = (id) => {
    setSolvedIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  };

  return (
    <div className="cp-card">
      <h1 style={{ fontSize: 20, fontWeight: 700, marginBottom: 16 }}>Interviews &amp; Assessments</h1>
      <div className="cp-tabs">
        <button type="button" className={`cp-tab ${tab === 'assessments' ? 'active' : ''}`} onClick={() => setTab('assessments')}>
          Readiness Assessments
        </button>
        <button type="button" className={`cp-tab ${tab === 'upcoming' ? 'active' : ''}`} onClick={() => setTab('upcoming')}>
          Upcoming Interviews
        </button>
        <button type="button" className={`cp-tab ${tab === 'past' ? 'active' : ''}`} onClick={() => setTab('past')}>
          Past Interviews
        </button>
      </div>

      {tab === 'assessments' && (
        <div>
          {flowStep === 'list' && (
            <div style={{ padding: 20, border: '1px solid var(--cp-border)', borderRadius: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
              <div>
                <span className="cp-badge cp-badge-primary" style={{ marginBottom: 8 }}>Career Readiness Test</span>
                <h2 style={{ fontSize: 18, fontWeight: 700 }}>Software Developer Engineer Assessment</h2>
                <p style={{ fontSize: 13, color: 'var(--cp-text-muted)', marginTop: 4 }}>
                  <Clock size={13} style={{ display: 'inline' }} /> 1 Hour • <FileText size={13} style={{ display: 'inline' }} /> 36 Problems
                </p>
              </div>
              <button type="button" className="cp-btn cp-btn-primary" onClick={() => setFlowStep('instructions')}>
                <Play size={15} /> Start Readiness Test
              </button>
            </div>
          )}

          {flowStep === 'instructions' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ background: '#171B3A', color: '#FFFFFF', padding: 20, borderRadius: 14 }}>
                <h2 style={{ fontSize: 20, fontWeight: 700 }}>Software Developer Engineer</h2>
                <p style={{ fontSize: 13, opacity: 0.85 }}>By JobNest Campus • 1 Hour • 36 Problems</p>
              </div>
              <div className="cp-card" style={{ background: '#FAFAFA' }}>
                <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 10 }}>Assessment Instructions</h3>
                <ul style={{ paddingLeft: 18, fontSize: 13, color: 'var(--cp-text-muted)', lineHeight: 1.8 }}>
                  <li>Ensure you are using a supported browser (Chrome, Edge, Firefox, or Safari).</li>
                  <li>Disable browser extensions and take the test in a quiet, private room.</li>
                  <li>Do not switch tabs or refresh during the assessment.</li>
                </ul>
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <button type="button" className="cp-btn cp-btn-secondary" onClick={() => setFlowStep('list')}>Back</button>
                <button type="button" className="cp-btn cp-btn-primary" onClick={() => setFlowStep('checks')}>
                  Proceed to System Checks <ArrowRight size={15} />
                </button>
              </div>
            </div>
          )}

          {flowStep === 'checks' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <h3 style={{ fontSize: 16, fontWeight: 700 }}>System Checks</h3>
              <div className="cp-grid-4">
                {['System Time', 'Internet Speed', 'Operating System', 'Browser'].map((item) => (
                  <div key={item} className="cp-card" style={{ padding: 14 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600, fontSize: 14, color: 'var(--cp-success)' }}>
                      <CheckCircle2 size={16} /> {item}
                    </div>
                    <p style={{ fontSize: 12, color: 'var(--cp-text-muted)', marginTop: 4 }}>Verified &amp; supported</p>
                  </div>
                ))}
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <button type="button" className="cp-btn cp-btn-secondary" onClick={() => setFlowStep('instructions')}>Previous</button>
                <button type="button" className="cp-btn cp-btn-primary" onClick={() => setFlowStep('declaration')}>Next: Declaration</button>
              </div>
            </div>
          )}

          {flowStep === 'declaration' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <h3 style={{ fontSize: 16, fontWeight: 700 }}>Candidate Declaration</h3>
              <label style={{ display: 'flex', alignItems: 'flex-start', gap: 10, fontSize: 13, cursor: 'pointer', padding: 14, border: '1px solid var(--cp-border)', borderRadius: 10 }}>
                <input type="checkbox" checked={declared} onChange={(e) => setDeclared(e.target.checked)} />
                <span>I hereby declare that I have not impersonated anyone and all work submitted in this assessment will be my own.</span>
              </label>
              <div style={{ display: 'flex', gap: 10 }}>
                <button type="button" className="cp-btn cp-btn-secondary" onClick={() => setFlowStep('checks')}>Previous</button>
                <button type="button" className="cp-btn cp-btn-primary" disabled={!declared} onClick={() => setFlowStep('running')}>
                  Proceed to Assessment
                </button>
              </div>
            </div>
          )}

          {flowStep === 'running' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: 14, background: '#171B3A', color: '#FFFFFF', borderRadius: 12 }}>
                <strong>Software Developer Engineer</strong>
                <span>{solvedIds.length} / {SAMPLE_QUESTIONS.length} Questions Attempted</span>
              </div>
              {SAMPLE_QUESTIONS.map((q) => {
                const isSolved = solvedIds.includes(q.id);
                return (
                  <div key={q.id} style={{ padding: 14, border: '1px solid var(--cp-border)', borderRadius: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 14 }}>{q.title}</div>
                      <div style={{ fontSize: 12, color: 'var(--cp-text-muted)' }}>{q.section} • {q.type}</div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span className={`cp-badge ${isSolved ? 'cp-badge-success' : 'cp-badge-warning'}`}>
                        {isSolved ? 'Solved' : 'Unsolved'}
                      </span>
                      <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => toggleSolve(q.id)}>
                        {isSolved ? 'Solved ✓' : 'Solve'}
                      </button>
                    </div>
                  </div>
                );
              })}
              <div style={{ display: 'flex', gap: 10, marginTop: 8 }}>
                <button type="button" className="cp-btn cp-btn-danger" onClick={() => setFlowStep('submitted')}>Submit Assessment</button>
                <button type="button" className="cp-btn cp-btn-secondary" onClick={() => setFlowStep('instructions')}>Back to Instructions</button>
              </div>
            </div>
          )}

          {flowStep === 'submitted' && (
            <div style={{ textAlign: 'center', padding: 32 }}>
              <CheckCircle2 size={44} style={{ margin: '0 auto 12px', color: 'var(--cp-success)' }} />
              <h2 style={{ fontSize: 20, fontWeight: 700 }}>Assessment Submitted!</h2>
              <p style={{ fontSize: 14, color: 'var(--cp-text-muted)', margin: '8px 0 16px' }}>
                You attempted {solvedIds.length} out of {SAMPLE_QUESTIONS.length} questions.
              </p>
              <button type="button" className="cp-btn cp-btn-primary" onClick={() => setFlowStep('list')}>Back to Assessments</button>
            </div>
          )}
        </div>
      )}

      {tab === 'upcoming' && (
        data.upcomingInterviews.length === 0 ? (
          <div style={{ textAlign: 'center', padding: 32, color: 'var(--cp-text-muted)' }}>
            <CalendarCheck size={32} style={{ margin: '0 auto 10px', color: 'var(--cp-primary)' }} />
            <p>No upcoming interviews scheduled yet.</p>
          </div>
        ) : (
          data.upcomingInterviews.map((i) => (
            <div key={i.id} style={{ padding: 14, border: '1px solid var(--cp-border)', borderRadius: 10 }}>
              <strong>{i.jobTitle}</strong> — {i.company}
            </div>
          ))
        )
      )}

      {tab === 'past' && <p style={{ fontSize: 14, color: 'var(--cp-text-muted)' }}>No past interviews recorded.</p>}
    </div>
  );
}
