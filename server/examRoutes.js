import express from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const EVIDENCE_DIR = path.join(__dirname, 'data', 'evidence');

export const EXAM_STATES = {
  NOT_STARTED: 'NOT_STARTED',
  SYSTEM_CHECK: 'SYSTEM_CHECK',
  READY: 'READY',
  IN_PROGRESS: 'IN_PROGRESS',
  PAUSED: 'PAUSED',
  TERMINATED: 'TERMINATED',
  SUBMITTED: 'SUBMITTED',
  EVALUATED: 'EVALUATED',
  RETAKE_PENDING: 'RETAKE_PENDING',
  RETAKE_APPROVED: 'RETAKE_APPROVED',
  RETAKE_AVAILABLE: 'RETAKE_AVAILABLE',
};

const DEFAULT_POLICY = {
  maxAttempts: 3,
  requireAdminApproval: true,
  technicalFailureAutoApprove: true,
  attemptValidityDays: 30,
  maxWarnings: 5,
  maxConfirmedViolations: 3,
  maxTabSwitches: 2,
  maxSideLooks: 6,
  downwardLookThresholdSeconds: 10,
  faceAbsentGraceSeconds: 8,
  evidenceCooldownSeconds: 15,
  minAiConfidence: 0.65,
  autoPauseOnDisconnect: true,
};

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
  db.examRetakeRequests ||= [];
  db.examEvidence ||= [];
  db.systemVerificationSessions ||= [];
  db.examPolicy = { ...DEFAULT_POLICY, ...(db.examPolicy || {}) };
  return db;
}

function sanitizeQuestionsForCandidate(questions) {
  return (questions || []).map(({ correctAnswer, ...rest }) => rest);
}

function isTechnicalTermination(reason = '') {
  const r = String(reason).toLowerCase();
  return (
    r.includes('network') ||
    r.includes('camera') ||
    r.includes('hardware') ||
    r.includes('technical') ||
    r.includes('disconnected')
  );
}

export function createExamRouter({ readDb, writeDb, requireCandidateAuth, verifyToken, io }) {
  const router = express.Router();

  function requireExamAdminAuth(req, res, next) {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : req.query?.token || null;
    const payload = verifyToken ? verifyToken(token) : null;
    if (!payload || (payload.scope !== 'super_admin' && payload.scope !== 'company')) {
      return res.status(401).json({ error: 'Unauthorized. Administrator or recruiter access required.' });
    }
    req.adminId = payload.id;
    req.adminScope = payload.scope;
    req.adminRole = payload.role;
    next();
  }

  // 0. System Checks: Ping & Public IP + Verification Persistence
  router.get('/system-checks/ping', (req, res) => {
    const forwarded = req.headers['x-forwarded-for'];
    const clientIp =
      (typeof forwarded === 'string' ? forwarded.split(',')[0].trim() : null) ||
      req.ip ||
      req.socket?.remoteAddress ||
      'unknown';
    res.json({
      ok: true,
      clientIp,
      serverTime: new Date().toISOString(),
    });
  });

  router.post('/system-checks/verify', requireCandidateAuth, (req, res) => {
    const { browserInfo, deviceInfo, networkInfo, locationInfo, checks, finalReadinessStatus } = req.body;
    if (!checks || checks.camera !== 'ACTIVE' || checks.microphone !== 'ACTIVE' || checks.network !== 'passed') {
      return res.status(400).json({
        error: 'Mandatory system checks (Camera, Microphone, Network) must be active and verified.',
      });
    }

    const forwarded = req.headers['x-forwarded-for'];
    const publicIp =
      (typeof forwarded === 'string' ? forwarded.split(',')[0].trim() : null) ||
      req.ip ||
      req.socket?.remoteAddress ||
      'unknown';

    const db = ensureExamCollections(readDb());
    const verificationSession = {
      id: `syschk-${crypto.randomUUID()}`,
      candidateId: req.candidateId,
      publicIp,
      browserInfo: browserInfo || {},
      deviceInfo: deviceInfo || {},
      networkInfo: networkInfo || {},
      locationInfo: locationInfo || null,
      checks: checks || {},
      finalReadinessStatus: finalReadinessStatus || 'PASSED',
      verifiedAt: new Date().toISOString(),
    };
    db.systemVerificationSessions.push(verificationSession);
    writeDb(db);
    res.status(201).json({ verificationSession });
  });

  // 1. List available assessments (without answer keys)
  router.get('/assessments', requireCandidateAuth, (_req, res) => {
    const db = ensureExamCollections(readDb());
    const assessments = db.examAssessments.map((a) => ({
      ...a,
      questions: sanitizeQuestionsForCandidate(a.questions),
    }));
    res.json({ assessments });
  });

  // 1b. Get candidate's current lifecycle status for an assessment
  router.get('/assessments/:assessmentId/status', requireCandidateAuth, (req, res) => {
    const db = ensureExamCollections(readDb());
    const { assessmentId } = req.params;
    const candidateSessions = db.examSessions
      .filter((s) => s.candidateId === req.candidateId && s.assessmentId === assessmentId)
      .sort((a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime());

    const latestSession = candidateSessions[0] || null;
    const attemptCount = candidateSessions.length;
    const policy = db.examPolicy;
    const retakeRequest = latestSession
      ? db.examRetakeRequests.find((r) => r.sessionId === latestSession.id) || null
      : null;

    const canRequestRetake =
      latestSession &&
      latestSession.status === EXAM_STATES.TERMINATED &&
      attemptCount < policy.maxAttempts &&
      !retakeRequest;

    const canStartNewAttempt =
      !latestSession ||
      latestSession.status === EXAM_STATES.RETAKE_APPROVED ||
      latestSession.status === EXAM_STATES.RETAKE_AVAILABLE ||
      (latestSession.status === EXAM_STATES.IN_PROGRESS &&
        new Date(latestSession.expiresAt).getTime() > Date.now());

    res.json({
      lifecycleState: latestSession ? latestSession.status : EXAM_STATES.NOT_STARTED,
      latestSession,
      attemptCount,
      maxAttempts: policy.maxAttempts,
      retakeRequest,
      canRequestRetake,
      canStartNewAttempt,
      policy,
    });
  });

  // 2. Start or resume an examination session (supports approved retakes)
  router.post('/sessions', requireCandidateAuth, (req, res) => {
    const { assessmentId, title, provider } = req.body;
    const db = ensureExamCollections(readDb());

    const assessment =
      db.examAssessments.find((a) => a.id === assessmentId) || db.examAssessments[0];

    const candidateSessions = db.examSessions
      .filter((s) => s.candidateId === req.candidateId && s.assessmentId === assessment.id)
      .sort((a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime());

    const activeSession = candidateSessions.find(
      (s) =>
        (s.status === EXAM_STATES.IN_PROGRESS || s.status === EXAM_STATES.PAUSED) &&
        new Date(s.expiresAt).getTime() > Date.now()
    );

    if (activeSession) {
      if (activeSession.status === EXAM_STATES.PAUSED) {
        activeSession.status = EXAM_STATES.IN_PROGRESS;
        writeDb(db);
      }
      return res.json({
        session: activeSession,
        questions: sanitizeQuestionsForCandidate(assessment.questions),
      });
    }

    const latest = candidateSessions[0];
    if (latest) {
      const blockedStates = [
        EXAM_STATES.TERMINATED,
        EXAM_STATES.RETAKE_PENDING,
        EXAM_STATES.SUBMITTED,
        EXAM_STATES.EVALUATED,
      ];
      if (blockedStates.includes(latest.status)) {
        return res.status(403).json({
          error:
            latest.status === EXAM_STATES.TERMINATED
              ? 'Previous examination was terminated. Please request a retake if eligible.'
              : latest.status === EXAM_STATES.RETAKE_PENDING
              ? 'Your retake request is pending administrator approval.'
              : 'Examination has already been submitted.',
          lifecycleState: latest.status,
          terminationReason: latest.terminationReason || null,
          session: latest,
        });
      }
    }

    if (candidateSessions.length >= db.examPolicy.maxAttempts) {
      return res.status(403).json({
        error: `Maximum allowed attempts (${db.examPolicy.maxAttempts}) reached.`,
      });
    }

    const candidate = (db.candidates || []).find((c) => c.id === req.candidateId);
    const now = Date.now();
    const durationMs = (assessment.durationMinutes || 60) * 60 * 1000;
    const session = {
      id: `exam-${crypto.randomUUID()}`,
      candidateId: req.candidateId,
      candidateName: candidate?.fullName || candidate?.name || 'Candidate',
      candidateEmail: candidate?.email || '',
      assessmentId: assessment.id,
      attemptNumber: candidateSessions.length + 1,
      previousSessionId: latest?.id || null,
      title: title || assessment.title,
      provider: provider || assessment.provider,
      status: EXAM_STATES.IN_PROGRESS,
      startedAt: new Date(now).toISOString(),
      expiresAt: new Date(now + durationMs).toISOString(),
      answers: {},
      markedForReview: [],
      proctoringEvents: [],
      violationCount: 0,
      warningCount: 0,
    };

    db.examSessions.push(session);
    writeDb(db);

    io?.emit('exam_session_started', {
      sessionId: session.id,
      candidateId: session.candidateId,
      attemptNumber: session.attemptNumber,
    });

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
      (s) => s.id === req.params.id && s.candidateId === req.candidateId
    );
    if (!session) return res.status(404).json({ error: 'Examination session not found.' });
    if (session.status !== EXAM_STATES.IN_PROGRESS) {
      return res.status(400).json({ error: 'Examination session is not active.' });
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

  // 4. Record real-time proctoring event & enforce configurable policy
  router.post('/sessions/:id/proctor-event', requireCandidateAuth, (req, res) => {
    const {
      type,
      severity = 'warning',
      details = '',
      durationSeconds = 0,
      confidence = 1.0,
      evidenceId = null,
    } = req.body;
    const db = ensureExamCollections(readDb());
    const session = db.examSessions.find(
      (s) => s.id === req.params.id && s.candidateId === req.candidateId
    );
    if (!session) return res.status(404).json({ error: 'Examination session not found.' });

    if (session.status === EXAM_STATES.TERMINATED) {
      return res.json({
        terminated: true,
        terminationReason: session.terminationReason,
        violationCount: session.violationCount,
      });
    }

    const policy = db.examPolicy;
    const conf = Number(confidence);
    const isLowConfidenceAi =
      ['LOOKING_LEFT', 'LOOKING_RIGHT', 'LOOKING_DOWN', 'MULTIPLE_PERSON_DETECTED', 'FACE_NOT_DETECTED'].includes(type) &&
      conf < policy.minAiConfidence;

    const event = {
      id: `pe-${crypto.randomUUID()}`,
      candidateId: session.candidateId,
      examinationId: session.assessmentId,
      sessionId: session.id,
      type: type || 'PROCTOR_ALERT',
      description: details,
      details,
      durationSeconds: Number(durationSeconds) || 0,
      confidence: conf,
      severity: isLowConfidenceAi ? 'observation' : severity,
      evidenceId,
      processingStatus: 'RECORDED',
      timestamp: new Date().toISOString(),
    };

    session.proctoringEvents ||= [];
    session.proctoringEvents.push(event);

    if (event.severity !== 'observation' && event.severity !== 'info') {
      session.violationCount = (session.violationCount || 0) + 1;
    }
    if (event.severity === 'warning') {
      session.warningCount = (session.warningCount || 0) + 1;
    }

    const tabSwitches = session.proctoringEvents.filter(
      (e) => e.type === 'TAB_SWITCH' || e.type === 'TAB_VISIBILITY_CHANGED'
    ).length;
    const sideLooks = session.proctoringEvents.filter(
      (e) => (e.type === 'SIDE_LOOK' || e.type === 'LOOKING_LEFT' || e.type === 'LOOKING_RIGHT') && e.severity !== 'observation'
    ).length;
    const downwardExceeded =
      (type === 'DOWNWARD_LOOK' || type === 'LOOKING_DOWN') &&
      Number(durationSeconds) >= policy.downwardLookThresholdSeconds &&
      !isLowConfidenceAi;

    let terminationReason = null;
    if (type === 'FULLSCREEN_EXIT' || type === 'FULLSCREEN_EXITED') {
      const fsExits = session.proctoringEvents.filter(
        (e) => e.type === 'FULLSCREEN_EXIT' || e.type === 'FULLSCREEN_EXITED'
      ).length;
      if (fsExits >= 2) {
        terminationReason = 'Exited examination fullscreen mode repeatedly.';
      }
    } else if (tabSwitches > policy.maxTabSwitches) {
      terminationReason = `Exceeded maximum permitted tab-switch violations (${policy.maxTabSwitches}).`;
    } else if (sideLooks > policy.maxSideLooks) {
      terminationReason = `Exceeded maximum permitted side-looking incidents (${policy.maxSideLooks}).`;
    } else if (downwardExceeded) {
      terminationReason = `Continuous downward-looking behaviour exceeded ${policy.downwardLookThresholdSeconds} seconds.`;
    } else if (session.violationCount >= policy.maxConfirmedViolations + policy.maxWarnings) {
      terminationReason = 'Exceeded maximum permitted security violations.';
    }

    if (terminationReason) {
      session.status = EXAM_STATES.TERMINATED;
      session.terminationReason = terminationReason;
      session.terminatedAt = new Date().toISOString();
    }

    writeDb(db);

    io?.emit('proctor_event', event);
    if (terminationReason) {
      io?.emit('exam_terminated', {
        sessionId: session.id,
        candidateId: session.candidateId,
        terminationReason,
        terminatedAt: session.terminatedAt,
      });
    }

    res.status(201).json({
      event,
      violationCount: session.violationCount,
      warningCount: session.warningCount || 0,
      terminated: session.status === EXAM_STATES.TERMINATED,
      terminationReason: session.terminationReason || null,
    });
  });

  // 4b. Upload evidence screenshot (consent-gated, cooldown-enforced, non-public storage)
  router.post('/sessions/:id/evidence', requireCandidateAuth, (req, res) => {
    const { eventType, confidence = 1.0, imageBase64, timestamp } = req.body;
    const db = ensureExamCollections(readDb());
    const session = db.examSessions.find(
      (s) => s.id === req.params.id && s.candidateId === req.candidateId
    );
    if (!session) return res.status(404).json({ error: 'Examination session not found.' });
    if (!imageBase64 || typeof imageBase64 !== 'string' || !imageBase64.startsWith('data:image/')) {
      return res.status(400).json({ error: 'Valid base64 image evidence is required.' });
    }

    // Cooldown check to prevent duplicate captures for the same event type
    const cooldownMs = (db.examPolicy.evidenceCooldownSeconds || 15) * 1000;
    const recentSame = db.examEvidence.find(
      (ev) =>
        ev.sessionId === session.id &&
        ev.eventType === eventType &&
        Date.now() - new Date(ev.capturedAt).getTime() < cooldownMs
    );
    if (recentSame) {
      return res.status(200).json({ deduplicated: true, evidence: recentSame });
    }

    const base64Data = imageBase64.replace(/^data:image\/\w+;base64,/, '');
    const buffer = Buffer.from(base64Data, 'base64');
    if (buffer.length < 500 || buffer.length > 5 * 1024 * 1024) {
      return res.status(400).json({ error: 'Evidence image size out of allowed bounds.' });
    }

    const evidenceId = `ev-${crypto.randomUUID()}`;
    const sessionDir = path.join(EVIDENCE_DIR, session.id);
    fs.mkdirSync(sessionDir, { recursive: true });
    const filePath = path.join(sessionDir, `${evidenceId}.jpg`);
    fs.writeFileSync(filePath, buffer);

    const record = {
      id: evidenceId,
      sessionId: session.id,
      examinationId: session.assessmentId,
      candidateId: session.candidateId,
      eventType: eventType || 'SUSPICIOUS_ACTIVITY',
      confidence: Number(confidence) || 1.0,
      capturedAt: timestamp || new Date().toISOString(),
      storedAt: new Date().toISOString(),
      sizeBytes: buffer.length,
      auditTrail: [],
    };

    db.examEvidence.push(record);
    writeDb(db);

    res.status(201).json({ evidence: record });
  });

  // 4c. Candidate requests a retake after termination
  router.post('/sessions/:id/retake-request', requireCandidateAuth, (req, res) => {
    const { reason = '', isTechnicalFailure = false } = req.body;
    const db = ensureExamCollections(readDb());
    const session = db.examSessions.find(
      (s) => s.id === req.params.id && s.candidateId === req.candidateId
    );
    if (!session) return res.status(404).json({ error: 'Examination session not found.' });
    if (session.status !== EXAM_STATES.TERMINATED) {
      return res.status(400).json({ error: 'Only terminated sessions can request a retake.' });
    }

    const existingReq = db.examRetakeRequests.find((r) => r.sessionId === session.id);
    if (existingReq) {
      return res.status(409).json({ error: 'A retake request already exists for this session.', retakeRequest: existingReq });
    }

    const candidateAttempts = db.examSessions.filter(
      (s) => s.candidateId === req.candidateId && s.assessmentId === session.assessmentId
    ).length;

    if (candidateAttempts >= db.examPolicy.maxAttempts) {
      return res.status(403).json({ error: 'Maximum allowed attempts reached.' });
    }

    const autoApprove =
      (isTechnicalFailure || isTechnicalTermination(session.terminationReason)) &&
      db.examPolicy.technicalFailureAutoApprove;

    const retakeRequest = {
      id: `retake-${crypto.randomUUID()}`,
      sessionId: session.id,
      assessmentId: session.assessmentId,
      candidateId: req.candidateId,
      candidateName: session.candidateName,
      terminationReason: session.terminationReason,
      candidateReason: String(reason).trim() || 'Requesting retake due to interruption.',
      isTechnicalFailure: Boolean(isTechnicalFailure || isTechnicalTermination(session.terminationReason)),
      status: autoApprove ? 'APPROVED' : 'PENDING',
      requestedAt: new Date().toISOString(),
      reviewedAt: autoApprove ? new Date().toISOString() : null,
      reviewedBy: autoApprove ? 'SYSTEM_POLICY' : null,
    };

    session.status = autoApprove ? EXAM_STATES.RETAKE_APPROVED : EXAM_STATES.RETAKE_PENDING;
    db.examRetakeRequests.push(retakeRequest);
    writeDb(db);

    res.status(201).json({ retakeRequest, lifecycleState: session.status });
  });

  // 5. Submit examination & generate result
  router.post('/sessions/:id/submit', requireCandidateAuth, (req, res) => {
    const db = ensureExamCollections(readDb());
    const session = db.examSessions.find(
      (s) => s.id === req.params.id && s.candidateId === req.candidateId
    );
    if (!session) return res.status(404).json({ error: 'Examination session not found.' });

    if (session.status === EXAM_STATES.SUBMITTED || session.status === EXAM_STATES.EVALUATED) {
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

    session.status = EXAM_STATES.EVALUATED;
    session.submittedAt = new Date().toISOString();

    const result = {
      id: `res-${crypto.randomUUID()}`,
      sessionId: session.id,
      candidateId: session.candidateId,
      candidateName: session.candidateName,
      assessmentTitle: session.title,
      provider: session.provider,
      attemptNumber: session.attemptNumber || 1,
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
      proctoringEvents: session.proctoringEvents || [],
      outcome: 'COMPLETED',
      submittedAt: session.submittedAt,
    };

    db.examResults.push(result);
    writeDb(db);

    res.json({ result });
  });

  // 5b. Candidate-requested / time-expired / technical-interruption termination
  router.post('/sessions/:id/terminate', requireCandidateAuth, (req, res) => {
    const {
      outcome = 'CANDIDATE_REQUESTED_TERMINATION',
      reason = 'Candidate requested examination termination.',
      answers: clientAnswers,
      markedForReview: clientMarked,
    } = req.body || {};

    const allowedOutcomes = [
      'CANDIDATE_REQUESTED_TERMINATION',
      'TIME_EXPIRED',
      'TECHNICAL_INTERRUPTION',
    ];
    const safeOutcome = allowedOutcomes.includes(outcome)
      ? outcome
      : 'CANDIDATE_REQUESTED_TERMINATION';

    const db = ensureExamCollections(readDb());
    const session = db.examSessions.find(
      (s) => s.id === req.params.id && s.candidateId === req.candidateId
    );
    if (!session) return res.status(404).json({ error: 'Examination session not found.' });

    if (session.status === EXAM_STATES.SUBMITTED || session.status === EXAM_STATES.EVALUATED) {
      return res.status(409).json({ error: 'Examination already submitted.' });
    }

    if (clientAnswers && typeof clientAnswers === 'object') {
      session.answers = { ...(session.answers || {}), ...clientAnswers };
    }
    if (Array.isArray(clientMarked)) {
      session.markedForReview = clientMarked;
    }

    const nowIso = new Date().toISOString();
    session.status = EXAM_STATES.TERMINATED;
    session.terminationOutcome = safeOutcome;
    session.terminationReason = String(reason || safeOutcome).slice(0, 300);
    session.terminatedAt = nowIso;

    session.proctoringEvents ||= [];
    session.proctoringEvents.push({
      id: `pe-${crypto.randomUUID()}`,
      candidateId: session.candidateId,
      examinationId: session.assessmentId,
      sessionId: session.id,
      type: safeOutcome,
      description: session.terminationReason,
      details: session.terminationReason,
      durationSeconds: 0,
      confidence: 1.0,
      severity: 'info',
      evidenceId: null,
      processingStatus: 'RECORDED',
      timestamp: nowIso,
    });

    writeDb(db);

    res.json({
      terminated: true,
      terminationOutcome: session.terminationOutcome,
      terminationReason: session.terminationReason,
      terminatedAt: session.terminatedAt,
      answeredCount: Object.keys(session.answers || {}).filter((k) => Boolean(session.answers[k])).length,
      proctoringEvents: session.proctoringEvents,
    });
  });

  // 6. Live Recruiter & Admin Monitoring endpoints
  router.get('/monitor', requireExamAdminAuth, (_req, res) => {
    const db = ensureExamCollections(readDb());
    const sessions = db.examSessions
      .slice(-25)
      .reverse()
      .map((s) => ({
        id: s.id,
        candidateId: s.candidateId,
        candidateName: s.candidateName,
        candidateEmail: s.candidateEmail,
        title: s.title,
        attemptNumber: s.attemptNumber || 1,
        status: s.status,
        startedAt: s.startedAt,
        terminatedAt: s.terminatedAt || null,
        terminationReason: s.terminationReason || null,
        violationCount: s.violationCount || 0,
        latestEvent: s.proctoringEvents?.[s.proctoringEvents.length - 1] || null,
        evidenceCount: db.examEvidence.filter((e) => e.sessionId === s.id).length,
      }));
    res.json({ sessions });
  });

  router.get('/admin/retake-requests', requireExamAdminAuth, (_req, res) => {
    const db = ensureExamCollections(readDb());
    res.json({
      retakeRequests: [...db.examRetakeRequests].reverse(),
      policy: db.examPolicy,
    });
  });

  router.post('/admin/retake-requests/:requestId/review', requireExamAdminAuth, (req, res) => {
    const { decision, adminNote = '' } = req.body; // 'APPROVED' | 'REJECTED'
    if (!['APPROVED', 'REJECTED'].includes(decision)) {
      return res.status(400).json({ error: 'Decision must be APPROVED or REJECTED.' });
    }
    const db = ensureExamCollections(readDb());
    const retakeReq = db.examRetakeRequests.find((r) => r.id === req.params.requestId);
    if (!retakeReq) return res.status(404).json({ error: 'Retake request not found.' });

    retakeReq.status = decision;
    retakeReq.adminNote = adminNote;
    retakeReq.reviewedAt = new Date().toISOString();
    retakeReq.reviewedBy = 'ADMIN';

    const session = db.examSessions.find((s) => s.id === retakeReq.sessionId);
    if (session) {
      session.status =
        decision === 'APPROVED' ? EXAM_STATES.RETAKE_APPROVED : EXAM_STATES.TERMINATED;
    }

    writeDb(db);
    io?.emit('retake_reviewed', {
      requestId: retakeReq.id,
      sessionId: retakeReq.sessionId,
      decision,
    });

    res.json({ retakeRequest: retakeReq });
  });

  router.get('/admin/sessions/:id/evidence', requireExamAdminAuth, (req, res) => {
    const db = ensureExamCollections(readDb());
    const evidence = db.examEvidence.filter((e) => e.sessionId === req.params.id);
    const session = db.examSessions.find((s) => s.id === req.params.id);
    res.json({
      evidence,
      events: session?.proctoringEvents || [],
    });
  });

  router.get('/admin/evidence/:evidenceId/image', requireExamAdminAuth, (req, res) => {
    const db = ensureExamCollections(readDb());
    const record = db.examEvidence.find((e) => e.id === req.params.evidenceId);
    if (!record) return res.status(404).json({ error: 'Evidence not found.' });

    const filePath = path.join(EVIDENCE_DIR, record.sessionId, `${record.id}.jpg`);
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'Evidence file missing from storage.' });
    }

    record.auditTrail ||= [];
    record.auditTrail.push({
      action: 'VIEWED',
      viewedAt: new Date().toISOString(),
    });
    writeDb(db);

    res.setHeader('Content-Type', 'image/jpeg');
    res.setHeader('Cache-Control', 'no-store');
    fs.createReadStream(filePath).pipe(res);
  });

  router.put('/admin/policy', requireExamAdminAuth, (req, res) => {
    const db = ensureExamCollections(readDb());
    db.examPolicy = { ...db.examPolicy, ...(req.body || {}) };
    writeDb(db);
    res.json({ policy: db.examPolicy });
  });

  return router;
}
