import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, BookOpen, Clock, ShieldAlert, CheckCircle2, Zap } from 'lucide-react';

const PHASES = [
  {
    id: 'p1',
    tag: 'Phase 1',
    title: 'Aptitude preparation',
    desc: 'Learn tips and tricks for aptitude.',
    meta: '1 Topic • 50 Hrs',
    modules: [
      { id: 'm1', title: '1. Logical reasoning module 1', meta: '36 MCQs | 8 Notes', q: 'Find the next one: 2, A, 9, B, 6, C, 13, D, ?', opts: ['9', '10', 'E', '15'], ans: 1 },
      { id: 'm2', title: '2. Logical reasoning module 2', meta: '24 MCQs | 8 Notes', q: 'If ALL = 27 and CAT = 24, then DOG = ?', opts: ['26', '28', '30', '32'], ans: 0 },
      { id: 'm3', title: '3. Arithmetical ability module 1', meta: '11 MCQs | 4 Notes', q: 'What is 15% of 200?', opts: ['20', '25', '30', '35'], ans: 2 },
    ],
  },
  {
    id: 'p2',
    tag: 'Phase 2',
    title: 'Basics of programming',
    desc: 'Learn the absolute basics for your journey',
    meta: '3 Topics • 70 Hrs',
    modules: [
      { id: 'm4', title: '1. Variables, Loops & Functions', meta: '20 MCQs | 5 Notes', q: 'Which loop is guaranteed to execute at least once?', opts: ['for', 'while', 'do-while', 'foreach'], ans: 2 },
    ],
  },
  {
    id: 'p3',
    tag: 'Phase 3',
    title: 'Programming (Intermediate - Advanced)',
    desc: 'Learn problem solving using DSA',
    meta: '2 Topics • 100 Hrs',
    modules: [
      { id: 'm5', title: '1. Arrays, Stacks & Queues', meta: '30 MCQs | 6 Notes', q: 'What is the time complexity of accessing an array element by index?', opts: ['O(1)', 'O(log n)', 'O(n)', 'O(n²)'], ans: 0 },
    ],
  },
  {
    id: 'p4',
    tag: 'Phase 4',
    title: 'Core CSE fundamentals',
    desc: 'Learn core CSE concepts to crack interviews',
    meta: '4 Topics • 190 Hrs',
    modules: [
      { id: 'm6', title: '1. OS, DBMS & Computer Networks', meta: '25 MCQs | 9 Notes', q: 'Which protocol is connectionless?', opts: ['TCP', 'UDP', 'HTTP', 'FTP'], ans: 1 },
    ],
  },
];

export default function LearningPlanPage() {
  const navigate = useNavigate();
  const [introLoading, setIntroLoading] = useState(true);
  const [selectedPhase, setSelectedPhase] = useState(null);
  const [showLangModal, setShowLangModal] = useState(false);
  const [language, setLanguage] = useState('');
  const [activeModule, setActiveModule] = useState(null);
  const [moduleLoading, setModuleLoading] = useState(false);
  const [selectedOpt, setSelectedOpt] = useState(null);
  const [submitted, setSubmitted] = useState(false);
  const [exp, setExp] = useState(() => Number(localStorage.getItem('jobnest_exp') || 0));
  const [isShielded, setIsShielded] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setIntroLoading(false), 1100);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (!activeModule) return;
    const onBlur = () => setIsShielded(true);
    const onKey = (e) => {
      if (e.key === 'PrintScreen' || (e.metaKey && e.shiftKey && e.key.toLowerCase() === 's')) {
        e.preventDefault();
        setIsShielded(true);
      }
    };
    window.addEventListener('blur', onBlur);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('keydown', onKey);
    };
  }, [activeModule]);

  if (introLoading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: '#FFFFFF', padding: 24, textAlign: 'center' }}>
        <h1 style={{ fontSize: 22, fontWeight: 700, marginBottom: 16 }}>
          &lsquo;Congrats on taking the first step towards a successful career 🎉&rsquo;
        </h1>
        <p style={{ fontSize: 14, color: 'var(--cp-text-muted)' }}>Creating a comprehensive guide for you...</p>
      </div>
    );
  }

  if (moduleLoading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: '#FFFFFF', gap: 12 }}>
        <div style={{ fontSize: 36 }}>🥷</div>
        <div style={{ fontWeight: 700, fontSize: 16 }}>Preparing your proctored module...</div>
      </div>
    );
  }

  if (activeModule) {
    const isCorrect = selectedOpt === activeModule.ans;
    return (
      <div style={{ minHeight: '100vh', background: '#111318', color: '#FFFFFF', display: 'flex', flexDirection: 'column', userSelect: 'none' }}>
        <div style={{ padding: '12px 20px', borderBottom: '1px solid #262933', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => { setActiveModule(null); setSubmitted(false); setSelectedOpt(null); }}>
              <ArrowLeft size={14} /> View all topics
            </button>
            <strong style={{ fontSize: 14 }}>{activeModule.title} ({language || 'Python'})</strong>
          </div>
          <div style={{ background: '#FEF3C7', color: '#92400E', padding: '5px 12px', borderRadius: 999, fontWeight: 700, fontSize: 13, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <Zap size={14} /> Your EXP: {exp}
          </div>
        </div>

        <div style={{ flex: 1, display: 'grid', gridTemplateColumns: '1fr 1.2fr', gap: 1, background: '#262933', filter: isShielded ? 'blur(18px)' : 'none' }}>
          <div style={{ background: '#181A20', padding: 24 }}>
            <span className="cp-badge cp-badge-primary" style={{ marginBottom: 12 }}>Problem Statement</span>
            <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 12 }}>{activeModule.q}</h2>
          </div>
          <div style={{ background: '#181A20', padding: 24, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div>
              <div style={{ fontSize: 13, color: '#94A3B8', marginBottom: 14 }}>Options: Pick one correct answer from below</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {activeModule.opts.map((o, i) => (
                  <button
                    key={o}
                    type="button"
                    disabled={submitted}
                    onClick={() => setSelectedOpt(i)}
                    style={{
                      textAlign: 'left',
                      padding: '13px 16px',
                      borderRadius: 10,
                      border: selectedOpt === i ? '1.5px solid #F97316' : '1px solid #2E323D',
                      background: selectedOpt === i ? '#26211E' : '#1E2028',
                      color: '#FFFFFF',
                      cursor: 'pointer',
                    }}
                  >
                    {o}
                  </button>
                ))}
              </div>
              {submitted && (
                <div style={{ marginTop: 16, fontWeight: 700, color: isCorrect ? '#22C55E' : '#EF4444', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <CheckCircle2 size={16} /> {isCorrect ? 'Correct! +10 EXP added to your Leaderboard.' : `Incorrect. Correct answer: ${activeModule.opts[activeModule.ans]}`}
                </div>
              )}
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 16, borderTop: '1px solid #262933' }}>
              <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => navigate('/candidate/leaderboard')}>
                View Leaderboard
              </button>
              <button
                type="button"
                className="cp-btn"
                style={{ background: '#F97316', color: '#FFFFFF' }}
                disabled={selectedOpt === null || submitted}
                onClick={() => {
                  setSubmitted(true);
                  if (selectedOpt === activeModule.ans) {
                    const next = exp + 10;
                    setExp(next);
                    localStorage.setItem('jobnest_exp', String(next));
                  }
                }}
              >
                Submit MCQ
              </button>
            </div>
          </div>
        </div>

        {isShielded && (
          <div style={{ position: 'fixed', inset: 0, zIndex: 200, background: 'rgba(17, 19, 24, 0.92)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <div className="cp-card" style={{ maxWidth: 420, textAlign: 'center', color: 'var(--cp-text)' }}>
              <ShieldAlert size={38} style={{ margin: '0 auto 10px', color: 'var(--cp-error)' }} />
              <h3 style={{ fontSize: 17, fontWeight: 700, marginBottom: 8 }}>Screenshot &amp; External Tools Restricted</h3>
              <button type="button" className="cp-btn cp-btn-primary" onClick={() => setIsShielded(false)}>Resume Module</button>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', background: '#FDFCFE', padding: '24px 16px' }}>
      <div style={{ maxWidth: 1120, margin: '0 auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => navigate('/candidate/dashboard')}>
              <ArrowLeft size={15} /> Dashboard
            </button>
            <div>
              <h1 style={{ fontSize: 20, fontWeight: 800 }}>Here&apos;s a comprehensive guide for your preparation</h1>
              <p style={{ fontSize: 12, color: 'var(--cp-text-muted)' }}>Guided career roadmap • {exp} EXP earned</p>
            </div>
          </div>
          <button type="button" className="cp-btn cp-btn-primary cp-btn-sm" onClick={() => navigate('/candidate/leaderboard')}>
            View Leaderboard
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '320px minmax(0, 1fr)', gap: 20, alignItems: 'start' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {PHASES.map((p) => (
              <div
                key={p.id}
                className="cp-card"
                onClick={() => {
                  setSelectedPhase(p);
                  if (!language) setShowLangModal(true);
                }}
                style={{ cursor: 'pointer', borderColor: selectedPhase?.id === p.id ? 'var(--cp-primary)' : 'var(--cp-border)' }}
              >
                <span className="cp-badge cp-badge-primary" style={{ marginBottom: 8 }}>{p.tag}</span>
                <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 4 }}>{p.title}</div>
                <div style={{ fontSize: 12, color: 'var(--cp-text-muted)', marginBottom: 8 }}>{p.desc}</div>
                <div style={{ fontSize: 11, color: 'var(--cp-text-muted)', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Clock size={12} /> {p.meta}
                </div>
              </div>
            ))}
          </div>

          <div className="cp-card" style={{ minHeight: 360 }}>
            {!selectedPhase ? (
              <div style={{ textAlign: 'center', padding: '80px 20px', color: 'var(--cp-text-muted)' }}>
                <BookOpen size={36} style={{ margin: '0 auto 12px', color: 'var(--cp-primary)' }} />
                <h2 style={{ fontSize: 17, fontWeight: 700, color: 'var(--cp-text)' }}>Select a phase to start your preparation</h2>
                <p style={{ fontSize: 13 }}>You can always change your phase while learning.</p>
              </div>
            ) : (
              <div>
                <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 14 }}>{selectedPhase.title} ({language || 'Select Language'})</h2>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {selectedPhase.modules.map((m) => (
                    <div
                      key={m.id}
                      onClick={() => {
                        setModuleLoading(true);
                        setTimeout(() => {
                          setModuleLoading(false);
                          setActiveModule(m);
                        }, 700);
                      }}
                      style={{ padding: 14, border: '1px solid var(--cp-border)', borderRadius: 12, cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
                    >
                      <div>
                        <div style={{ fontWeight: 600, fontSize: 14 }}>{m.title}</div>
                        <div style={{ fontSize: 12, color: 'var(--cp-text-muted)' }}>{m.meta}</div>
                      </div>
                      <span className="cp-badge cp-badge-primary">Start</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {showLangModal && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 100, background: 'rgba(23,27,58,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
          <div className="cp-card" style={{ width: '100%', maxWidth: 440, padding: 24 }}>
            <h3 style={{ fontSize: 17, fontWeight: 700, marginBottom: 14 }}>Please select a programming language</h3>
            <div style={{ display: 'flex', gap: 10, marginBottom: 20 }}>
              {['C++', 'Java', 'Python'].map((lang) => (
                <button
                  key={lang}
                  type="button"
                  className={`cp-btn cp-btn-sm ${language === lang ? 'cp-btn-primary' : 'cp-btn-secondary'}`}
                  onClick={() => setLanguage(lang)}
                >
                  {lang}
                </button>
              ))}
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button type="button" className="cp-btn cp-btn-primary" disabled={!language} onClick={() => setShowLangModal(false)}>
                Continue
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
