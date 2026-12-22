import { useState, useEffect } from 'react';
import { X, CheckCircle2, XCircle, Share2, ChevronRight } from 'lucide-react';

const QUIZ_BANK = {
  Aptitude: [
    {
      q: 'A trader incurs a loss of ₹20 on an item he sold for ₹180. What is his loss percentage?',
      options: ['A. 10%', 'B. 11.11%', 'C. 12.5%', 'D. 15%'],
      correct: 0,
      explanation: 'Cost Price = Selling Price + Loss = 180 + 20 = ₹200. Loss % = (20 / 200) × 100 = 10%.',
    },
    {
      q: 'A pipe can fill a tank in 6 hours. Another pipe can empty the same tank in 12 hours. If both pipes are opened together, in how many hours will the tank be filled?',
      options: ['A. 8 Hours', 'B. 10 Hours', 'C. 12 Hours', 'D. 18 Hours'],
      correct: 2,
      explanation: 'Fill rate = 1/6 per hour. Empty rate = 1/12 per hour. Net fill rate = 1/6 - 1/12 = 1/12 per hour. Time to fill = 12 hours.',
    },
    {
      q: 'What is the average of the first 5 prime numbers?',
      options: ['A. 5.2', 'B. 5.6', 'C. 6.0', 'D. 6.4'],
      correct: 1,
      explanation: 'First 5 prime numbers: 2, 3, 5, 7, 11. Sum = 28. Average = 28 / 5 = 5.6.',
    },
    {
      q: 'If a train 120m long passes a pole in 6 seconds, what is its speed in km/h?',
      options: ['A. 60 km/h', 'B. 72 km/h', 'C. 80 km/h', 'D. 90 km/h'],
      correct: 1,
      explanation: 'Speed = 120 / 6 = 20 m/s. In km/h = 20 × (18/5) = 72 km/h.',
    },
    {
      q: 'Simple interest on ₹1,000 at 10% per annum for 2 years is:',
      options: ['A. ₹100', 'B. ₹150', 'C. ₹200', 'D. ₹250'],
      correct: 2,
      explanation: 'SI = (P × R × T) / 100 = (1000 × 10 × 2) / 100 = ₹200.',
    },
  ],
  'Data Structures & Algorithms': [
    {
      q: 'What is the worst-case time complexity of Binary Search on a sorted array of size n?',
      options: ['A. O(1)', 'B. O(log n)', 'C. O(n)', 'D. O(n log n)'],
      correct: 1,
      explanation: 'Binary Search halves the search space in each step, resulting in O(log n) worst-case time complexity.',
    },
    {
      q: 'Which data structure follows the LIFO (Last In, First Out) principle?',
      options: ['A. Queue', 'B. Stack', 'C. Linked List', 'D. Hash Table'],
      correct: 1,
      explanation: 'A Stack pushes and pops elements from the top, following Last In, First Out (LIFO).',
    },
    {
      q: 'Which traversal of a Binary Search Tree gives elements in sorted ascending order?',
      options: ['A. Preorder', 'B. Postorder', 'C. Inorder', 'D. Level Order'],
      correct: 2,
      explanation: 'Inorder traversal (Left → Root → Right) visits BST nodes in sorted ascending order.',
    },
    {
      q: 'What is the average-case time complexity of inserting into a Hash Table?',
      options: ['A. O(1)', 'B. O(log n)', 'C. O(n)', 'D. O(n²)'],
      correct: 0,
      explanation: 'With a good hash function, hash table insertion takes O(1) average time.',
    },
    {
      q: 'Which algorithm is used to find the shortest path in an unweighted graph?',
      options: ['A. DFS', 'B. BFS', 'C. Kruskal', 'D. Prim'],
      correct: 1,
      explanation: 'Breadth-First Search (BFS) explores level by level and guarantees the shortest path in unweighted graphs.',
    },
  ],
  SQL: [
    {
      q: 'Which SQL clause is used to filter grouped records?',
      options: ['A. WHERE', 'B. HAVING', 'C. GROUP BY', 'D. ORDER BY'],
      correct: 1,
      explanation: 'HAVING filters groups created by GROUP BY, whereas WHERE filters individual rows before grouping.',
    },
    {
      q: 'Which JOIN returns all rows from the left table and matching rows from the right table?',
      options: ['A. INNER JOIN', 'B. LEFT JOIN', 'C. RIGHT JOIN', 'D. CROSS JOIN'],
      correct: 1,
      explanation: 'LEFT JOIN returns all records from the left table and matched records from the right table (NULL if no match).',
    },
    {
      q: 'Which SQL keyword removes duplicate rows from a result set?',
      options: ['A. UNIQUE', 'B. DISTINCT', 'C. DIFFERENT', 'D. SINGLE'],
      correct: 1,
      explanation: 'SELECT DISTINCT returns only unique/distinct values.',
    },
    {
      q: 'Which aggregate function returns the number of rows?',
      options: ['A. SUM()', 'B. TOTAL()', 'C. COUNT()', 'D. NUM()'],
      correct: 2,
      explanation: 'COUNT(*) or COUNT(column) returns the number of rows matching the query.',
    },
    {
      q: 'Which command is used to remove a table and its structure completely?',
      options: ['A. DELETE', 'B. TRUNCATE', 'C. DROP', 'D. REMOVE'],
      correct: 2,
      explanation: 'DROP TABLE removes both the data and the table definition from the database.',
    },
  ],
};

export function DailyQuizModal({ quiz, onClose, isPage = false }) {
  const questions = QUIZ_BANK[quiz?.title] || QUIZ_BANK.Aptitude;
  const [idx, setIdx] = useState(0);
  const [selected, setSelected] = useState(null);
  const [checked, setChecked] = useState(false);
  const [showAnswerDrawer, setShowAnswerDrawer] = useState(false);
  const [score, setScore] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [finished, setFinished] = useState(false);
  const [showAllAnswers, setShowAllAnswers] = useState(false);
  const [sharedMsg, setSharedMsg] = useState('');
  const [feedbackIdx, setFeedbackIdx] = useState(null);
  const [feedbackText, setFeedbackText] = useState('');
  const [feedbackSent, setFeedbackSent] = useState({});

  const current = questions[idx];
  const isCorrect = selected === current.correct;
  const progressPct = ((idx + 1) / questions.length) * 100;

  const [typedQ, setTypedQ] = useState('');
  useEffect(() => {
    setTypedQ('');
    let i = 0;
    const timer = setInterval(() => {
      i += 1;
      setTypedQ(current.q.slice(0, i));
      if (i >= current.q.length) clearInterval(timer);
    }, 18);
    return () => clearInterval(timer);
  }, [current.q]);

  const handleCheck = () => {
    if (selected === null) return;
    setChecked(true);
    const correct = selected === current.correct;
    if (correct) setScore((s) => s + 1);
    setAnswers((prev) => [...prev, { qIdx: idx, selected, correct }]);
  };

  const handleShare = () => {
    const text = `I just earned ${score} Coins on the JobNest Daily Quiz Challenge (${quiz?.title})!`;
    navigator.clipboard?.writeText(text).catch(() => {});
    setSharedMsg('Score copied to clipboard!');
    setTimeout(() => setSharedMsg(''), 2500);
  };

  const handleContinue = () => {
    setShowAnswerDrawer(false);
    if (idx + 1 < questions.length) {
      setIdx((i) => i + 1);
      setSelected(null);
      setChecked(false);
    } else {
      try {
        const currentStreak = Number(localStorage.getItem('jobnest_quiz_streak') || '0');
        const lastDate = localStorage.getItem('jobnest_quiz_streak_date') || '';
        const today = new Date().toISOString().slice(0, 10);
        if (lastDate !== today) {
          localStorage.setItem('jobnest_quiz_streak', String(currentStreak + 1));
          localStorage.setItem('jobnest_quiz_streak_date', today);
        }
      } catch {
        // ignore storage errors
      }
      setFinished(true);
    }
  };

  const wrapperStyle = isPage
    ? { width: '100%', maxWidth: 720, margin: '0 auto', padding: '12px 0' }
    : { position: 'fixed', inset: 0, zIndex: 100, background: 'rgba(23, 27, 58, 0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 };

  return (
    <div style={wrapperStyle}>
      <div className={isPage ? '' : 'cp-card'} style={{ width: '100%', maxWidth: 720, padding: isPage ? '16px 8px' : 28, position: 'relative' }}>
        <button type="button" onClick={onClose} aria-label="Close quiz" style={{ position: 'absolute', right: 16, top: 16, background: 'none', border: 'none', cursor: 'pointer', color: 'var(--cp-text-muted)' }}>
          <X size={20} />
        </button>

        {finished ? (
          <div style={{ textAlign: 'center', padding: '24px 16px', background: 'linear-gradient(135deg, #2D3FE8 0%, #6900C7 100%)', borderRadius: 16, color: '#FFFFFF' }}>
            <div style={{ fontSize: 12, fontWeight: 800, letterSpacing: '0.08em', marginBottom: 16 }}>
              DAILY QUIZ CHALLENGE
            </div>
            <div style={{ background: '#FFFFFF', color: 'var(--cp-text)', borderRadius: 16, padding: '24px 20px', maxWidth: 380, margin: '0 auto 16px' }}>
              <div style={{ fontSize: 32, fontWeight: 800, color: '#171B3A' }}>{score} 🪙</div>
              <div style={{ fontSize: 13, color: 'var(--cp-text-muted)', marginBottom: 16 }}>Coins earned</div>

              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--cp-text-muted)', letterSpacing: '0.06em', marginBottom: 10 }}>
                QUIZ SUMMARY
              </div>
              <div style={{ display: 'flex', justifyContent: 'center', gap: 10, marginBottom: 14 }}>
                {questions.map((_, qIdx) => {
                  const ans = answers[qIdx];
                  const ok = ans?.correct;
                  return (
                    <span
                      key={qIdx}
                      style={{
                        width: 28,
                        height: 28,
                        borderRadius: '50%',
                        background: ok ? '#16A34A' : '#DC2626',
                        color: '#FFFFFF',
                        fontSize: 11,
                        fontWeight: 700,
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      Q{qIdx + 1}
                    </span>
                  );
                })}
              </div>

              <p style={{ fontSize: 12, color: 'var(--cp-text-muted)', marginBottom: 16 }}>
                That&apos;s a great start, come back again to beat your personal best
              </p>

              <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={handleShare}>
                <Share2 size={14} /> Share
              </button>
              {sharedMsg && <div style={{ fontSize: 12, color: '#16A34A', marginTop: 8, fontWeight: 600 }}>{sharedMsg}</div>}
            </div>

            <button
              type="button"
              onClick={() => setShowAllAnswers(true)}
              style={{ background: 'none', border: 'none', color: '#FFFFFF', fontWeight: 600, fontSize: 13, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4, marginBottom: 16 }}
            >
              View all answer <ChevronRight size={15} />
            </button>

            <div>
              <button type="button" className="cp-btn" style={{ background: '#FFFFFF', color: '#2D3FE8', minWidth: 200 }} onClick={onClose}>
                Continue
              </button>
            </div>
          </div>
        ) : (
          <div>
            {/* Progress Bar */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 24, paddingRight: 28 }}>
              <div style={{ width: 32, height: 32, borderRadius: '50%', background: '#16A34A', color: '#FFFFFF', fontSize: 12, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                {idx + 1}/{questions.length}
              </div>
              <div style={{ flex: 1, height: 8, background: '#EAE7F0', borderRadius: 999, overflow: 'hidden' }}>
                <div style={{ width: `${progressPct}%`, height: '100%', background: '#16A34A', transition: 'width 0.3s ease' }} />
              </div>
            </div>

            <div key={idx} style={{ animation: 'cpSlideUp 0.35s cubic-bezier(0.22, 1, 0.36, 1)' }}>
              <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 20, lineHeight: 1.45, minHeight: 56 }}>{typedQ}</h2>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 22 }}>
              {current.options.map((opt, oIdx) => {
                const isSel = selected === oIdx;
                let border = '1px solid var(--cp-border)';
                let bg = '#FFFFFF';
                if (isSel && !checked) {
                  border = '1.5px solid var(--cp-primary)';
                  bg = '#F4EAFE';
                } else if (checked && isSel && !isCorrect) {
                  border = '1.5px solid #DC2626';
                  bg = '#FEF2F2';
                } else if (checked && oIdx === current.correct) {
                  border = '1.5px solid #16A34A';
                  bg = '#F0FDF4';
                }
                return (
                  <button
                    key={opt}
                    type="button"
                    disabled={checked}
                    onClick={() => setSelected(oIdx)}
                    style={{
                      textAlign: 'left',
                      padding: '13px 16px',
                      borderRadius: 12,
                      border,
                      background: bg,
                      fontSize: 14,
                      fontWeight: 500,
                      color: 'var(--cp-text)',
                      cursor: checked ? 'default' : 'pointer',
                    }}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>

            {!checked ? (
              <button type="button" className="cp-btn cp-btn-primary cp-btn-full" disabled={selected === null} onClick={handleCheck}>
                Check
              </button>
            ) : (
              <div
                style={{
                  padding: '12px 16px',
                  borderRadius: 14,
                  background: isCorrect ? '#F0FDF4' : '#FEF2F2',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: 12,
                }}
              >
                <button type="button" className="cp-btn cp-btn-primary" onClick={handleContinue}>
                  Continue
                </button>
                <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: 14, color: isCorrect ? '#16A34A' : '#DC2626' }}>
                    {isCorrect ? <><CheckCircle2 size={18} /> Correct!</> : <><XCircle size={18} /> Incorrect</>}
                  </span>
                  <button type="button" onClick={() => setShowAnswerDrawer(true)} style={{ background: 'none', border: 'none', color: 'var(--cp-primary)', fontWeight: 600, fontSize: 13, cursor: 'pointer' }}>
                    View answer
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* VIEW ANSWER DRAWER */}
      {showAnswerDrawer && (
        <div style={{ position: 'fixed', right: 0, top: 0, bottom: 0, width: '100%', maxWidth: 420, background: '#FFFFFF', zIndex: 110, padding: 28, boxShadow: '-8px 0 30px rgba(0,0,0,0.15)', overflowY: 'auto' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
            <strong style={{ fontSize: 16 }}>Answer &amp; Explanation</strong>
            <button type="button" onClick={() => setShowAnswerDrawer(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
              <X size={20} />
            </button>
          </div>
          <p style={{ fontWeight: 700, fontSize: 15, marginBottom: 14, lineHeight: 1.5 }}>{current.q}</p>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#16A34A', fontWeight: 600, fontSize: 14, marginBottom: 16 }}>
            <CheckCircle2 size={18} /> Correct answer is {current.options[current.correct]}
          </div>
          <div style={{ fontSize: 12, color: 'var(--cp-text-muted)', fontWeight: 600, marginBottom: 6 }}>Explanation</div>
          <p style={{ fontSize: 14, lineHeight: 1.6, color: 'var(--cp-text)' }}>{current.explanation}</p>
        </div>
      )}

      {/* VIEW ALL ANSWERS + FEEDBACK DRAWER */}
      {showAllAnswers && (
        <div style={{ position: 'fixed', right: 0, top: 0, bottom: 0, width: '100%', maxWidth: 440, background: '#FFFFFF', zIndex: 115, padding: 24, boxShadow: '-8px 0 30px rgba(0,0,0,0.18)', overflowY: 'auto' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
            <strong style={{ fontSize: 16 }}>All Answers &amp; Explanations</strong>
            <button type="button" onClick={() => setShowAllAnswers(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
              <X size={20} />
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            {questions.map((item, qIdx) => {
              const ans = answers[qIdx];
              return (
                <div key={qIdx} style={{ paddingBottom: 16, borderBottom: '1px solid var(--cp-border)' }}>
                  <p style={{ fontWeight: 700, fontSize: 14, marginBottom: 8 }}>Q{qIdx + 1}. {item.q}</p>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#16A34A', fontWeight: 600, fontSize: 13, marginBottom: 4 }}>
                    <CheckCircle2 size={15} /> Correct answer is {item.options[item.correct]}
                  </div>
                  {ans && (
                    <div style={{ fontSize: 12, color: 'var(--cp-text-muted)', marginBottom: 8 }}>
                      You selected {item.options[ans.selected]}
                    </div>
                  )}
                  <div style={{ fontSize: 11, color: 'var(--cp-text-muted)', fontWeight: 600, marginBottom: 4 }}>Explanation</div>
                  <p style={{ fontSize: 13, lineHeight: 1.5, marginBottom: 10 }}>{item.explanation}</p>

                  {feedbackSent[qIdx] ? (
                    <div style={{ fontSize: 12, color: '#16A34A', fontWeight: 600 }}>Thank you for your feedback! 🙌✨</div>
                  ) : feedbackIdx === qIdx ? (
                    <div style={{ background: '#F8FAFC', padding: 12, borderRadius: 10, border: '1px solid var(--cp-border)' }}>
                      <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 6 }}>Tell us what did you like?</div>
                      <input
                        className="cp-input"
                        placeholder="Type here..."
                        value={feedbackText}
                        onChange={(e) => setFeedbackText(e.target.value)}
                        style={{ marginBottom: 8 }}
                      />
                      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                        <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => setFeedbackIdx(null)}>Cancel</button>
                        <button
                          type="button"
                          className="cp-btn cp-btn-primary cp-btn-sm"
                          onClick={() => {
                            setFeedbackSent((prev) => ({ ...prev, [qIdx]: true }));
                            setFeedbackIdx(null);
                            setFeedbackText('');
                          }}
                        >
                          Submit
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: '#F8FAFC', padding: '8px 12px', borderRadius: 10 }}>
                      <span style={{ fontSize: 12, fontWeight: 600 }}>Was this helpful ?</span>
                      <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => setFeedbackIdx(qIdx)}>Yes</button>
                      <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => setFeedbackIdx(qIdx)}>No</button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
