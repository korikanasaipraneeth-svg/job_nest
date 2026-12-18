import express from 'express';
import crypto from 'crypto';

const DEFAULT_QUESTIONS = [
  {
    id: 'eq-1',
    section: 'Frontend & React',
    type: 'MCQ',
    difficulty: 'Medium',
    marks: 10,
    title: 'Which React hook is best suited for memoizing an expensive computation between renders?',
    options: ['useEffect', 'useMemo', 'useRef', 'useReducer'],
    correctAnswer: 'useMemo',
  },
  {
    id: 'eq-2',
    section: 'JavaScript & Async',
    type: 'MCQ',
    difficulty: 'Medium',
    marks: 10,
    title: 'What does Promise.allSettled() return when one of the promises rejects?',
    options: [
      'It immediately rejects with the first error',
      'It resolves with an array of status objects for all promises',
      'It retries the rejected promise automatically',
      'It returns only the fulfilled values',
    ],
    correctAnswer: 'It resolves with an array of status objects for all promises',
  },
  {
    id: 'eq-3',
    section: 'SQL & Databases',
    type: 'MCQ',
    difficulty: 'Easy',
    marks: 10,
    title: 'Which SQL clause is used to filter grouped rows after an aggregate function?',
    options: ['WHERE', 'GROUP BY', 'HAVING', 'ORDER BY'],
    correctAnswer: 'HAVING',
  },
  {
    id: 'eq-4',
    section: 'System Design',
    type: 'MCQ',
    difficulty: 'Hard',
    marks: 10,
    title: 'Which HTTP status code indicates that a client has exceeded the rate limit?',
    options: ['401 Unauthorized', '403 Forbidden', '429 Too Many Requests', '503 Service Unavailable'],
    correctAnswer: '429 Too Many Requests',
  },
];

function ensureExamCollections(db) {
  db.examAssessments ||= [
    {
      id: 'assess-sde-1',
      title: 'Software Developer Engineer',
      provider: 'JobNest Campus',
      durationMinutes: 60,
      passingPercentage: 60,
      startsAt: '18 Dec 2026, 11:38 AM',
      endsAt: '18 Dec 2027, 11:38 AM',
      questions: DEFAULT_QUESTIONS,
    },
  ];
  db.examSessions ||= [];
  db.examResults ||= [];
  return db;
}

function sanitizeQuestionsForCandidate(questions) {
  return (questions || []).map(({ correctAnswer, ...rest }) => rest);
}

export function createExamRouter({ readDb, writeDb, requireCandidateAuth }) {
  const router = express.Router();

  // 1. List available assessments (without answer keys)
  router.get('/assessments', requireCandidateAuth, (_req, res) => {
    const db = ensureExamCollections(readDb());
    const assessments = db.examAssessments.map((a) => ({
      ...a,
      questions: sanitizeQuestionsForCandidate(a.questions),
    }));
    res.json({ assessments });
  });

  // 2. Start or resume an examination session
  router.post('/sessions', requireCandidateAuth, (req, res) => {
    const { assessmentId, title, provider } = req.body;
    const db = ensureExamCollections(readDb());

    const assessment =
      db.examAssessments.find((a) => a.id === assessmentId) || db.examAssessments[0];

    const existing = db.examSessions.find(
      (s) =>
        s.candidateId === req.candidate.id &&
        s.assessmentId === assessment.id &&
        s.status === 'IN_PROGRESS' &&
        new Date(s.expiresAt).getTime() > Date.now()
    );

    if (existing) {
      return res.json({
        session: existing,
        questions: sanitizeQuestionsForCandidate(assessment.questions),
      });
    }

    const now = Date.now();
    const durationMs = (assessment.durationMinutes || 60) * 60 * 1000;
    const session = {
      id: `exam-${crypto.randomUUID()}`,
      candidateId: req.candidate.id,
      candidateName: req.candidate.fullName || req.candidate.email,
      candidateEmail: req.candidate.email,
      assessmentId: assessment.id,
      title: title || assessment.title,
      provider: provider || assessment.provider,
      status: 'IN_PROGRESS',
      startedAt: new Date(now).toISOString(),
      expiresAt: new Date(now + durationMs).toISOString(),
      answers: {},
      markedForReview: [],
      proctoringEvents: [],
      violationCount: 0,
    };

    db.examSessions.push(session);
    writeDb(db);

    res.status(201).json({
      session,
      questions: sanitizeQuestionsForCandidate(assessment.questions),
    });
  });

  // 3. Autosave an answer or mark for review
  router.post('/sessions/:id/answer', requireCandidateAuth, (req, res) => {
    const { questionId, answer, markedForReview } = req.body;
    const db = ensureExamCollections(readDb());
    const session = db.examSessions.find(
      (s) => s.id === req.params.id && s.candidateId === req.candidate.id
    );
    if (!session) return res.status(404).json({ error: 'Examination session not found.' });
    if (session.status !== 'IN_PROGRESS') {
      return res.status(400).json({ error: 'Examination session is already closed.' });
    }

    if (questionId) {
      if (answer === null || answer === undefined || answer === '') {
        delete session.answers[questionId];
      } else {
        session.answers[questionId] = answer;
      }

      if (typeof markedForReview === 'boolean') {
        const set = new Set(session.markedForReview || []);
        if (markedForReview) set.add(questionId);
        else set.delete(questionId);
        session.markedForReview = Array.from(set);
      }
    }

    writeDb(db);
    res.json({
      answers: session.answers,
      markedForReview: session.markedForReview,
    });
  });

  // 4. Record real-time proctoring event
  router.post('/sessions/:id/proctor-event', requireCandidateAuth, (req, res) => {
    const { type, severity = 'warning', details = '' } = req.body;
    const db = ensureExamCollections(readDb());
    const session = db.examSessions.find(
      (s) => s.id === req.params.id && s.candidateId === req.candidate.id
    );
    if (!session) return res.status(404).json({ error: 'Examination session not found.' });

    const event = {
      id: `pe-${crypto.randomUUID()}`,
      type: type || 'PROCTOR_ALERT',
      severity,
      details,
      timestamp: new Date().toISOString(),
    };

    session.proctoringEvents ||= [];
    session.proctoringEvents.push(event);
    session.violationCount = session.proctoringEvents.length;
    writeDb(db);

    res.status(201).json({ event, violationCount: session.violationCount });
  });

  // 5. Submit examination & generate result
  router.post('/sessions/:id/submit', requireCandidateAuth, (req, res) => {
    const db = ensureExamCollections(readDb());
    const session = db.examSessions.find(
      (s) => s.id === req.params.id && s.candidateId === req.candidate.id
    );
    if (!session) return res.status(404).json({ error: 'Examination session not found.' });

    if (session.status === 'SUBMITTED') {
      const existingResult = db.examResults.find((r) => r.sessionId === session.id);
      return res.json({ result: existingResult });
    }

    const assessment =
      db.examAssessments.find((a) => a.id === session.assessmentId) || db.examAssessments[0];
    const questions = assessment.questions || [];

    let totalMarks = 0;
    let marksObtained = 0;
    let correctCount = 0;
    let incorrectCount = 0;
    let unansweredCount = 0;

    questions.forEach((q) => {
      const qMarks = Number(q.marks) || 10;
      totalMarks += qMarks;
      const given = session.answers?.[q.id];
      if (!given) {
        unansweredCount += 1;
      } else if (given === q.correctAnswer) {
        correctCount += 1;
        marksObtained += qMarks;
      } else {
        incorrectCount += 1;
      }
    });

    const percentage = totalMarks > 0 ? Math.round((marksObtained / totalMarks) * 100) : 0;
    const passingScore = assessment.passingPercentage || 60;
    const passed = percentage >= passingScore;

    session.status = 'SUBMITTED';
    session.submittedAt = new Date().toISOString();

    const result = {
      id: `res-${crypto.randomUUID()}`,
      sessionId: session.id,
      candidateId: session.candidateId,
      candidateName: session.candidateName,
      assessmentTitle: session.title,
      provider: session.provider,
      totalQuestions: questions.length,
      correctCount,
      incorrectCount,
      unansweredCount,
      totalMarks,
      marksObtained,
      percentage,
      passingScore,
      passed,
      violationCount: session.violationCount || 0,
      submittedAt: session.submittedAt,
    };

    db.examResults.push(result);
    writeDb(db);

    res.json({ result });
  });

  // 6. Live Recruiter Monitoring endpoint
  router.get('/monitor', (_req, res) => {
    const db = ensureExamCollections(readDb());
    const sessions = db.examSessions
      .slice(-25)
      .reverse()
      .map((s) => ({
        id: s.id,
        candidateName: s.candidateName,
        candidateEmail: s.candidateEmail,
        title: s.title,
        status: s.status,
        startedAt: s.startedAt,
        violationCount: s.violationCount || 0,
        latestEvent: s.proctoringEvents?.[s.proctoringEvents.length - 1] || null,
      }));
    res.json({ sessions });
  });

  return router;
}
