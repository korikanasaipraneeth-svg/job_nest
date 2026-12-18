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
  const [selectedAssessment, setSelectedAssessment] = useState(null);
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
            <div style={{ display: 'grid', gap: 20 }}>
              {/* Top Navy Banner + Overlapping Summary Card */}
              <div style={{ position: 'relative', marginBottom: 32 }}>
                <div style={{ background: '#0a1138', color: '#FFFFFF', padding: '28px 28px 56px', borderRadius: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                    <div
                      style={{
                        width: 56,
                        height: 56,
                        borderRadius: 10,
                        background: 'linear-gradient(135deg, #2563eb, #4f46e5)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 800,
                        fontSize: 22,
                        color: '#fff',
                        flexShrink: 0,
                      }}
                    >
                      {(selectedAssessment?.provider || 'JN').slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <h2 style={{ fontSize: 22, fontWeight: 700, margin: 0 }}>
                        {selectedAssessment?.title || 'Software Developer Engineer'}
                      </h2>
                      <p style={{ fontSize: 13.5, color: '#cbd5e1', marginTop: 4 }}>
                        By {selectedAssessment?.provider || 'JobNest Campus'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Overlapping 3-Column Summary Card */}
                <div
                  style={{
                    background: '#FFFFFF',
                    border: '1px solid var(--cp-border)',
                    borderRadius: 10,
                    padding: '18px 24px',
                    margin: '-36px 20px 0',
                    boxShadow: '0 8px 24px rgba(15, 23, 42, 0.08)',
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                    gap: 16,
                    alignItems: 'center',
                  }}
                >
                  <div>
                    <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--cp-text)' }}>
                      {selectedAssessment?.duration || '1 hour'}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--cp-text-muted)' }}>to take this assessment</div>
                  </div>
                  <div>
                    <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--cp-text)' }}>
                      {selectedAssessment?.questions || 36}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--cp-text-muted)' }}>problems to be solved</div>
                  </div>
                  <div>
                    <div style={{ fontSize: 12.5, color: 'var(--cp-text)', fontWeight: 600 }}>
                      Starts {selectedAssessment?.startsAt || '18 Dec 2026, 11:38 am +05:30'}
                    </div>
                    <div style={{ fontSize: 12.5, color: 'var(--cp-text-muted)' }}>
                      Ends {selectedAssessment?.endsAt || '18 Dec 2027, 11:38 am +05:30'}
                    </div>
                  </div>
                </div>
              </div>

              {/* Instructions Card */}
              <div style={{ padding: 22, background: '#FFFFFF', borderRadius: 10, border: '1px solid var(--cp-border)' }}>
                <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 12, color: 'var(--cp-text-muted)', borderBottom: '1px solid var(--cp-border)', paddingBottom: 10 }}>
                  Assessment Instructions
                </h3>
                <p style={{ fontSize: 14, color: 'var(--cp-text)', marginBottom: 12 }}>
                  To enjoy the best experience on our platform, please ensure that
                </p>
                <ol style={{ paddingLeft: 20, fontSize: 13.5, color: 'var(--cp-text)', lineHeight: 1.85, margin: 0, display: 'grid', gap: 10 }}>
                  <li>
                    The operating system on your computer is one of the 3 mentioned below:
                    <ul style={{ listStyle: 'none', paddingLeft: 14, marginTop: 4, display: 'grid', gap: 4 }}>
                      <li style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#16a34a', display: 'inline-block' }} />
                        Windows 7 and above
                      </li>
                      <li style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#16a34a', display: 'inline-block' }} />
                        Linux distributions or
                      </li>
                      <li style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#16a34a', display: 'inline-block' }} />
                        Mac OS X 10.6 and above
                      </li>
                    </ul>
                  </li>
                  <li>
                    You are opening the assessment in the latest versions of one of the browsers mentioned below:
                    <ul style={{ listStyle: 'none', paddingLeft: 14, marginTop: 4, display: 'grid', gap: 4 }}>
                      <li style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#16a34a', display: 'inline-block' }} />
                        Chrome/Chromium
                      </li>
                      <li style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#16a34a', display: 'inline-block' }} />
                        Mozilla Firefox
                      </li>
                      <li style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#16a34a', display: 'inline-block' }} />
                        Microsoft Edge
                      </li>
                      <li style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#16a34a', display: 'inline-block' }} />
                        Apple Safari
                      </li>
                    </ul>
                  </li>
                  <li>You have disabled all the browser extensions and enabled Add-ons</li>
                  <li>You open the assessment in incognito mode</li>
                  <li>
                    Please take the test in a quiet, private room. If background noise or other voices are detected, it may be treated as suspicious activity and could impact your test result.
                  </li>
                </ol>
              </div>

              {/* Candidate Confirmation Card */}
              <div style={{ padding: 24, background: '#FFFFFF', borderRadius: 10, border: '1px solid var(--cp-border)', textAlign: 'center' }}>
                <p style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--cp-text)', marginBottom: 4 }}>
                  This assessment invitation was sent to your registered email address
                </p>
                <p style={{ fontSize: 13, color: 'var(--cp-text-muted)', marginBottom: 16 }}>
                  Please confirm your details to proceed.
                </p>
                <div style={{ display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap' }}>
                  <button type="button" className="cp-btn cp-btn-secondary" onClick={() => setFlowStep('list')}>
                    Back
                  </button>
                  <button type="button" className="cp-btn cp-btn-primary" onClick={() => setFlowStep('checks')}>
                    CONFIRM AND PROCEED <ArrowRight size={15} />
                  </button>
                </div>
              </div>

              {/* Sample Assessment Card */}
              <div style={{ padding: 20, background: '#FFFFFF', borderRadius: 10, border: '1px solid var(--cp-border)' }}>
                <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--cp-text-muted)', borderBottom: '1px solid var(--cp-border)', paddingBottom: 8, marginBottom: 10 }}>
                  Sample Assessment
                </div>
                <p style={{ fontSize: 13.5, color: 'var(--cp-text)', marginBottom: 6 }}>
                  We recommend that you take the sample assessment before starting your actual assessment, to get familiar with our environment.
                </p>
                <p style={{ fontSize: 12.5, color: 'var(--cp-text-muted)', fontStyle: 'italic', margin: 0 }}>
                  Note: You will be allowed to take this sample assessment only if you are a first time user.
                </p>
              </div>
            </div>
          )}

          {flowStep === 'checks' && (
            <div style={{ display: 'grid', gap: 20 }}>
              {/* 3-Column Summary Card */}
              <div
                style={{
                  background: '#FFFFFF',
                  border: '1px solid var(--cp-border)',
                  borderRadius: 10,
                  padding: '18px 24px',
                  boxShadow: '0 4px 16px rgba(15, 23, 42, 0.05)',
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                  gap: 16,
                  alignItems: 'center',
                }}
              >
                <div>
                  <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--cp-text)' }}>
                    {selectedAssessment?.duration || '1 hour'}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--cp-text-muted)' }}>to take this assessment</div>
                </div>
                <div>
                  <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--cp-text)' }}>
                    {selectedAssessment?.questions || 36}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--cp-text-muted)' }}>problems to be solved</div>
                </div>
                <div>
                  <div style={{ fontSize: 12.5, color: 'var(--cp-text)', fontWeight: 600 }}>
                    Starts {selectedAssessment?.startsAt || '18 Dec 2026, 11:38 AM'}
                  </div>
                  <div style={{ fontSize: 12.5, color: 'var(--cp-text-muted)' }}>
                    Ends {selectedAssessment?.endsAt || '18 Dec 2027, 11:38 AM'}
                  </div>
                </div>
              </div>

              {/* 7-Point Assessment Instructions */}
              <div style={{ padding: 24, background: '#FFFFFF', borderRadius: 10, border: '1px solid var(--cp-border)' }}>
                <div style={{ fontSize: 13.5, fontWeight: 700, letterSpacing: '0.03em', color: 'var(--cp-text-muted)', borderBottom: '1px solid var(--cp-border)', paddingBottom: 10, marginBottom: 16 }}>
                  ASSESSMENT INSTRUCTIONS
                </div>
                <ol style={{ paddingLeft: 20, fontSize: 13.5, color: 'var(--cp-text)', lineHeight: 1.9, margin: 0, display: 'grid', gap: 8 }}>
                  <li>This is an online test.</li>
                  <li>Please make sure that you are using the latest version of the browser. We recommend using Google Chrome.</li>
                  <li>It&apos;s mandatory to disable all the browser extensions and enabled Add-ons or open the assessment in incognito mode.</li>
                  <li>
                    If you are solving a coding problem, you will either be required to choose a programming language from the options that have been enabled by the administrator or choose your preferred programming language in case no options have been enabled by the administrator. <strong>Note:</strong> In case you&apos;re solving coding problems: All inputs are from STDIN and output to STDOUT.
                  </li>
                  <li>If test mandates you to use the webcam, please provide the required permissions and access.</li>
                  <li>To know the results, please contact the administrator.</li>
                  <li>To refer to the FAQ document, you can click on the HELP button which is present in the top right corner of the test environment.</li>
                </ol>
                <p style={{ fontSize: 13.5, color: 'var(--cp-text-muted)', marginTop: 18, marginBottom: 22 }}>
                  Best wishes from {selectedAssessment?.provider || 'JobNest Campus'}!
                </p>

                <div style={{ display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap' }}>
                  <button type="button" className="cp-btn cp-btn-secondary" onClick={() => setFlowStep('instructions')}>
                    Back
                  </button>
                  <button
                    type="button"
                    className="cp-btn cp-btn-primary"
                    onClick={() => setFlowStep('declaration')}
                    style={{ padding: '10px 28px', fontWeight: 700, letterSpacing: '0.03em' }}
                  >
                    ▶ START ASSESSMENT
                  </button>
                </div>
              </div>
            </div>
          )}

          {flowStep === 'declaration' && (
            <div style={{ border: '1px solid var(--cp-border)', borderRadius: 12, overflow: 'hidden', background: '#FFFFFF' }}>
              <div style={{ padding: '14px 20px', borderBottom: '1px solid var(--cp-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#F8FAFC' }}>
                <span style={{ fontSize: 15, fontWeight: 600, color: 'var(--cp-text)' }}>
                  You&apos;re about to start this assessment
                </span>
                <button type="button" onClick={() => setFlowStep('checks')} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 18, color: 'var(--cp-text-muted)' }}>
                  ×
                </button>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '200px 1fr', minHeight: 280 }}>
                <div style={{ borderRight: '1px solid var(--cp-border)', padding: 12, background: '#FAFAFA', display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <button
                    type="button"
                    onClick={() => setFlowStep('checks')}
                    style={{ textAlign: 'left', padding: '10px 14px', borderRadius: 6, border: 'none', background: 'transparent', color: 'var(--cp-text-muted)', fontSize: 13.5, cursor: 'pointer' }}
                  >
                    System Checks
                  </button>
                  <div
                    style={{ textAlign: 'left', padding: '10px 14px', borderRadius: 6, background: '#4F6EF7', color: '#FFFFFF', fontSize: 13.5, fontWeight: 600 }}
                  >
                    Declaration
                  </div>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                  <div style={{ padding: 24 }}>
                    <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--cp-text-muted)', borderBottom: '1px solid var(--cp-border)', paddingBottom: 10, marginBottom: 18 }}>
                      Declaration
                    </div>
                    <p style={{ fontSize: 13.5, color: 'var(--cp-text-muted)', marginBottom: 14 }}>Please agree to continue</p>
                    <label style={{ display: 'flex', alignItems: 'flex-start', gap: 10, fontSize: 13.5, cursor: 'pointer', lineHeight: 1.6, color: 'var(--cp-text)' }}>
                      <input
                        type="checkbox"
                        checked={declared}
                        onChange={(e) => setDeclared(e.target.checked)}
                        style={{ marginTop: 3, accentColor: '#4F6EF7', width: 16, height: 16 }}
                      />
                      <span>
                        I hereby declare that I have not impersonated, or allowed myself to be impersonated by any person for the purposes of this assessment. All work submitted in this assessment will be my own work and does not involve plagiarism or teamwork.
                      </span>
                    </label>
                  </div>
                  <div style={{ padding: '14px 24px', borderTop: '1px solid var(--cp-border)', background: '#F8FAFC', display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                    <button type="button" className="cp-btn cp-btn-secondary" onClick={() => setFlowStep('checks')}>
                      PREVIOUS
                    </button>
                    <button
                      type="button"
                      className="cp-btn cp-btn-primary"
                      disabled={!declared}
                      onClick={() => setFlowStep('running')}
                      style={{ background: declared ? '#4F6EF7' : undefined }}
                    >
                      PROCEED TO ASSESSMENT
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {flowStep === 'running' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: 14, background: '#171B3A', color: '#FFFFFF', borderRadius: 12 }}>
                <strong>{selectedAssessment?.title || 'Software Developer Engineer'}</strong>
                <span>{solvedIds.length} / {SAMPLE_QUESTIONS.length} Questions Attempted</span>
              </div>

              {/* Question Palette & Status Legend */}
              <div style={{ padding: 14, border: '1px solid var(--cp-border)', borderRadius: 10, background: '#F8FAFC' }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, fontSize: 12, marginBottom: 12, color: 'var(--cp-text)' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <span style={{ width: 12, height: 12, borderRadius: 3, background: '#16a34a', display: 'inline-block' }} /> Answered
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <span style={{ width: 12, height: 12, borderRadius: 3, background: '#dc2626', display: 'inline-block' }} /> Not Answered
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <span style={{ width: 12, height: 12, borderRadius: 3, background: '#7c3aed', display: 'inline-block' }} /> Marked for Review
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <span style={{ width: 12, height: 12, borderRadius: 3, background: 'linear-gradient(135deg, #7c3aed 50%, #16a34a 50%)', display: 'inline-block' }} /> Answered &amp; Saved for Review
                  </span>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {SAMPLE_QUESTIONS.map((q, idx) => {
                    const isSolved = solvedIds.includes(q.id);
                    const bg = isSolved ? '#16a34a' : '#dc2626';
                    return (
                      <span
                        key={q.id}
                        style={{
                          width: 32,
                          height: 32,
                          borderRadius: 6,
                          background: bg,
                          color: '#FFFFFF',
                          fontWeight: 700,
                          fontSize: 13,
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        {idx + 1}
                      </span>
                    );
                  })}
                </div>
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
