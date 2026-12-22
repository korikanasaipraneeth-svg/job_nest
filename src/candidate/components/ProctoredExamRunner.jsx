import { useCallback, useEffect, useRef, useState } from 'react';
import { Camera, Mic, ShieldCheck, AlertTriangle, Clock, CheckCircle2, XCircle } from 'lucide-react';
import {
  analyzeVideoFrame,
  captureEvidenceFrame,
  initVideoProctor,
  disposeVideoProctor,
  AudioProctor,
} from '../utils/aiProctor';

export default function ProctoredExamRunner({ apiFetch, assessment, onExit }) {
  const [session, setSession] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState({});
  const [markedForReview, setMarkedForReview] = useState([]);
  const [secondsLeft, setSecondsLeft] = useState(3600);
  const [cameraActive, setCameraActive] = useState(false);
  const [micActive, setMicActive] = useState(false);
  const [violationCount, setViolationCount] = useState(0);
  const [lastAlert, setLastAlert] = useState('');
  const [result, setResult] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [initError, setInitError] = useState('');
  const [retryKey, setRetryKey] = useState(0);
  const [terminatedReason, setTerminatedReason] = useState('');
  const [retakeReason, setRetakeReason] = useState('');
  const [isTechFailure, setIsTechFailure] = useState(false);
  const [retakeSubmitting, setRetakeSubmitting] = useState(false);
  const [retakeStatus, setRetakeStatus] = useState(null);
  const [networkOnline, setNetworkOnline] = useState(navigator.onLine);
  const [securityGate, setSecurityGate] = useState({ status: 'checking', reason: '', mlReady: false, mlModel: 'none' });
  const [showEscModal, setShowEscModal] = useState(false);
  const [terminating, setTerminating] = useState(false);
  const [inVideoWarning, setInVideoWarning] = useState(null);
  const [eventHistory, setEventHistory] = useState([]);
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const audioProctorRef = useRef(null);
  const workCanvasRef = useRef(typeof document !== 'undefined' ? document.createElement('canvas') : null);
  const escModalRef = useRef(false);
  const warningTimerRef = useRef(null);

  const releaseAllResources = useCallback(() => {
    if (audioProctorRef.current) {
      audioProctorRef.current.stop();
      audioProctorRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    disposeVideoProctor();
    if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    }
    window.dispatchEvent(new CustomEvent('jobnest:exam-lockdown', { detail: { active: false } }));
  }, []);

  const showVideoWarning = useCallback((type, text, severity = 'warning') => {
    const entry = {
      id: `${type}-${Date.now()}`,
      type,
      text,
      severity,
      timestamp: new Date().toLocaleTimeString(),
    };
    setInVideoWarning(entry);
    setLastAlert(text);
    setEventHistory((prev) => [entry, ...prev].slice(0, 30));
    if (warningTimerRef.current) clearTimeout(warningTimerRef.current);
    warningTimerRef.current = setTimeout(() => {
      setInVideoWarning((curr) => (curr?.id === entry.id ? null : curr));
    }, 5000);
  }, []);

  // 1. Initialize backend exam session
  useEffect(() => {
    setInitError('');
    apiFetch('/api/exams/sessions', {
      method: 'POST',
      body: JSON.stringify({
        assessmentId: assessment?.id || 'assess-sde-1',
        title: assessment?.title || 'Software Developer Engineer',
        provider: assessment?.provider || 'JobNest Campus',
      }),
    })
      .then((data) => {
        if (data?.session) {
          setSession(data.session);
          setQuestions(data.questions || []);
          setAnswers(data.session.answers || {});
          setMarkedForReview(data.session.markedForReview || []);
          setViolationCount(data.session.violationCount || 0);
          const diff = Math.max(0, Math.floor((new Date(data.session.expiresAt).getTime() - Date.now()) / 1000));
          setSecondsLeft(diff);
        } else {
          setInitError('Could not initialize examination session. Please retry.');
        }
      })
      .catch((err) => {
        const d = err?.data || err;
        if (d?.session && (d?.lifecycleState === 'TERMINATED' || d?.lifecycleState === 'RETAKE_PENDING')) {
          setSession(d.session);
          setTerminatedReason(d.terminationReason || d.error || err?.message);
          if (d.lifecycleState === 'RETAKE_PENDING') {
            setRetakeStatus('RETAKE_PENDING');
          }
          return;
        }
        setInitError(err?.message || 'Backend is waking up or unreachable. Please click Retry.');
      });
  }, [apiFetch, assessment, retryKey]);

  // 2. Initialize Camera, Microphone, MediaPipe ML Pipeline & Secure Lockdown
  useEffect(() => {
    let mounted = true;
    setSecurityGate({ status: 'checking', reason: '', mlReady: false, mlModel: 'none' });

    const initSecureEnvironment = async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        if (mounted) {
          setSecurityGate({
            status: 'failed',
            reason: 'Camera and microphone access is not supported in this browser.',
            mlReady: false,
            mlModel: 'none',
          });
        }
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: true });
        if (!mounted) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        const videoTrack = stream.getVideoTracks()[0];
        const audioTrack = stream.getAudioTracks()[0];

        if (!videoTrack || videoTrack.readyState !== 'live') {
          stream.getTracks().forEach((t) => t.stop());
          setCameraActive(false);
          setSecurityGate({
            status: 'failed',
            reason: 'Camera is unavailable or not streaming. Please connect a working webcam.',
            mlReady: false,
            mlModel: 'none',
          });
          return;
        }

        if (!audioTrack || audioTrack.readyState !== 'live') {
          stream.getTracks().forEach((t) => t.stop());
          setMicActive(false);
          setSecurityGate({
            status: 'failed',
            reason: 'Microphone is unavailable or not streaming. Please connect a working microphone.',
            mlReady: false,
            mlModel: 'none',
          });
          return;
        }

        videoTrack.onended = () => {
          setCameraActive(false);
          showVideoWarning('CAMERA_DISCONNECTED', 'Camera disconnected. Please reconnect immediately.', 'critical');
        };
        audioTrack.onended = () => {
          setMicActive(false);
          showVideoWarning('MICROPHONE_DISCONNECTED', 'Microphone disconnected. Please reconnect immediately.', 'critical');
        };

        setCameraActive(true);
        setMicActive(true);
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play?.().catch(() => {});
        }

        const mlStatus = await initVideoProctor();
        if (!mounted) return;
        if (!mlStatus.ready) {
          setSecurityGate({
            status: 'failed',
            reason: `AI proctoring pipeline failed to initialize (${mlStatus.error || 'ML model unavailable'}).`,
            mlReady: false,
            mlModel: 'none',
          });
          return;
        }

        setSecurityGate({ status: 'ready', reason: '', mlReady: true, mlModel: mlStatus.model });
        document.documentElement.requestFullscreen?.().catch(() => {});
        window.dispatchEvent(new CustomEvent('jobnest:exam-lockdown', { detail: { active: true } }));
      } catch (err) {
        if (!mounted) return;
        setCameraActive(false);
        setMicActive(false);
        const isDenied = err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError';
        setSecurityGate({
          status: 'failed',
          reason: isDenied
            ? 'Camera or microphone permission was denied. Please allow both permissions in your browser settings and retry.'
            : err?.message || 'Unable to access camera and microphone.',
          mlReady: false,
          mlModel: 'none',
        });
      }
    };

    initSecureEnvironment();

    return () => {
      mounted = false;
      releaseAllResources();
    };
  }, [retryKey, releaseAllResources, showVideoWarning]);

  // Attach stream to <video> once session & <video> element are mounted
  useEffect(() => {
    if (videoRef.current && streamRef.current && !videoRef.current.srcObject) {
      videoRef.current.srcObject = streamRef.current;
      videoRef.current.play?.().catch(() => {});
    }
  }, [session, cameraActive]);

  // Restrict application-level keyboard shortcuts & handle ESC termination workflow
  useEffect(() => {
    if (!session || result || terminatedReason || securityGate.status !== 'ready') return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        escModalRef.current = true;
        setShowEscModal(true);
        return;
      }
      const keyLower = e.key.toLowerCase();
      const blockedCtrl =
        (e.ctrlKey || e.metaKey) &&
        ['c', 'v', 'x', 'a', 'u', 'p', 's', 'f', 'k', 'l', 'r'].includes(keyLower);
      const blockedDevTools =
        e.key === 'F12' ||
        ((e.ctrlKey || e.metaKey) && e.shiftKey && ['i', 'j', 'c'].includes(keyLower));
      const blockedAltNav = e.altKey && ['arrowleft', 'arrowright'].includes(keyLower);
      if (blockedCtrl || blockedDevTools || blockedAltNav) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    const onContextMenu = (e) => {
      e.preventDefault();
    };
    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('contextmenu', onContextMenu, true);
    return () => {
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('contextmenu', onContextMenu, true);
    };
  }, [session, result, terminatedReason, securityGate.status]);

  // 3. Server-synced countdown timer (only runs when security gate is ready)
  useEffect(() => {
    if (!session || result || terminatedReason || securityGate.status !== 'ready') return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [session, result, terminatedReason, securityGate.status]);

  // 4. Real-time Tab Switch, Fullscreen Exit & AudioProctor monitoring
  useEffect(() => {
    if (!session || result || terminatedReason || securityGate.status !== 'ready') return;
    const reportViolation = (type, details, confidence = 1.0, durationSeconds = 0) => {
      showVideoWarning(type, details, 'warning');
      apiFetch(`/api/exams/sessions/${session.id}/proctor-event`, {
        method: 'POST',
        body: JSON.stringify({ type, severity: 'warning', details, confidence, durationSeconds }),
      })
        .then((res) => {
          if (typeof res?.violationCount === 'number') setViolationCount(res.violationCount);
          if (res?.terminated) {
            setTerminatedReason(res.terminationReason || 'Examination terminated due to proctoring policy violation.');
            releaseAllResources();
          }
        })
        .catch(() => {});
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        reportViolation('TAB_SWITCH', 'Switching browser tabs is not permitted.');
      }
    };
    const onFullscreenChange = () => {
      if (!document.fullscreenElement && !escModalRef.current) {
        reportViolation('FULLSCREEN_EXIT', 'Please return to examination fullscreen mode.');
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    document.addEventListener('fullscreenchange', onFullscreenChange);

    const audioProctor = new AudioProctor({
      onEvent: (ev) => {
        reportViolation(ev.type, ev.details, ev.confidence, ev.durationSeconds);
      },
    });
    audioProctorRef.current = audioProctor;
    if (streamRef.current) {
      audioProctor.start(streamRef.current);
    }

    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      audioProctor.stop();
      audioProctorRef.current = null;
    };
  }, [session, result, terminatedReason, securityGate.status, apiFetch, releaseAllResources, showVideoWarning]);

  // 4b. AI Proctoring (MediaPipe Face & Head Pose) + Evidence Capture + Network Monitoring
  useEffect(() => {
    if (!session || result || terminatedReason || securityGate.status !== 'ready') return;

    let downwardSeconds = 0;
    let absentSeconds = 0;
    let headTurnSeconds = 0;
    let obstructedSeconds = 0;
    const lastSentAt = {};

    const uploadEvidenceAndReport = async (type, details, confidence, durationSeconds = 0) => {
      const now = Date.now();
      if (lastSentAt[type] && now - lastSentAt[type] < 12000) return;
      lastSentAt[type] = now;

      showVideoWarning(type, details, 'warning');
      let evidenceId = null;
      const frame = captureEvidenceFrame(videoRef.current);
      if (frame) {
        try {
          const evRes = await apiFetch(`/api/exams/sessions/${session.id}/evidence`, {
            method: 'POST',
            body: JSON.stringify({
              eventType: type,
              confidence,
              imageBase64: frame,
              timestamp: new Date().toISOString(),
            }),
          });
          evidenceId = evRes?.evidence?.id || null;
        } catch {
          // Evidence upload failure should not block event reporting
        }
      }

      try {
        const res = await apiFetch(`/api/exams/sessions/${session.id}/proctor-event`, {
          method: 'POST',
          body: JSON.stringify({
            type,
            severity: 'warning',
            details,
            durationSeconds,
            confidence,
            evidenceId,
          }),
        });
        if (res?.violationCount !== undefined) setViolationCount(res.violationCount);
        if (res?.terminated) {
          setTerminatedReason(res.terminationReason || 'Examination terminated due to proctoring policy.');
          releaseAllResources();
        }
      } catch {
        // Ignore transient network errors
      }
    };

    const aiTimer = setInterval(async () => {
      if (!videoRef.current || !workCanvasRef.current) return;
      const analysis = await analyzeVideoFrame(videoRef.current, workCanvasRef.current, performance.now());
      if (analysis.status === 'UNAVAILABLE' || analysis.status === 'ML_UNAVAILABLE') return;

      if (analysis.status === 'CAMERA_OBSTRUCTION') {
        obstructedSeconds += 2;
        if (obstructedSeconds >= 4) {
          obstructedSeconds = 0;
          await uploadEvidenceAndReport('CAMERA_OBSTRUCTION', 'Camera visibility is insufficient or obstructed.', analysis.confidence, 4);
        }
        return;
      }
      obstructedSeconds = 0;

      if (analysis.status === 'FACE_NOT_DETECTED') {
        absentSeconds += 2;
        if (absentSeconds >= 6) {
          absentSeconds = 0;
          await uploadEvidenceAndReport('FACE_NOT_DETECTED', 'Your face is not detected. Please return to the camera view.', analysis.confidence, 6);
        }
        return;
      }
      absentSeconds = 0;

      if (analysis.status === 'MULTIPLE_FACES' || analysis.status === 'MULTIPLE_PERSON_DETECTED') {
        await uploadEvidenceAndReport('MULTIPLE_FACES', `Multiple faces detected (${analysis.faceCount}).`, analysis.confidence);
        return;
      }

      if (analysis.headPose === 'LOOKING_DOWN') {
        downwardSeconds += 2;
        if (downwardSeconds >= 8) {
          await uploadEvidenceAndReport('HEAD_MOVEMENT', 'Unusual downward head movement detected.', analysis.confidence, downwardSeconds);
          downwardSeconds = 0;
        }
      } else {
        downwardSeconds = 0;
      }

      if (analysis.headPose === 'LOOKING_LEFT' || analysis.headPose === 'LOOKING_RIGHT' || analysis.headPose === 'LOOKING_UP') {
        headTurnSeconds += 2;
        if (headTurnSeconds >= 4) {
          headTurnSeconds = 0;
          await uploadEvidenceAndReport('HEAD_MOVEMENT', 'Unusual head movement detected. Please keep your face visible.', analysis.confidence, 4);
        }
      } else {
        headTurnSeconds = 0;
      }
    }, 2000);

    const onOnline = () => {
      setNetworkOnline(true);
      apiFetch(`/api/exams/sessions/${session.id}/proctor-event`, {
        method: 'POST',
        body: JSON.stringify({ type: 'NETWORK_RECONNECTED', severity: 'info', details: 'Network connection restored.' }),
      }).catch(() => {});
    };
    const onOffline = () => {
      setNetworkOnline(false);
      setLastAlert('Network disconnected. Please check your internet connection.');
    };

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      clearInterval(aiTimer);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [session, result, terminatedReason, securityGate.status, apiFetch, releaseAllResources, showVideoWarning]);

  const handleConfirmEscTermination = async () => {
    if (!session || terminating) return;
    setTerminating(true);
    try {
      await apiFetch(`/api/exams/sessions/${session.id}/terminate`, {
        method: 'POST',
        body: JSON.stringify({
          outcome: 'CANDIDATE_REQUESTED_TERMINATION',
          reason: 'Candidate pressed ESC and confirmed examination termination.',
          answers,
          markedForReview,
        }),
      });
    } catch {
      // Proceed with local cleanup even if network fails
    } finally {
      releaseAllResources();
      setShowEscModal(false);
      escModalRef.current = false;
      setTerminating(false);
      setTerminatedReason('CANDIDATE_REQUESTED_TERMINATION: You chose to terminate this examination.');
    }
  };

  const handleRequestRetake = async () => {
    if (!session || retakeSubmitting) return;
    setRetakeSubmitting(true);
    try {
      const res = await apiFetch(`/api/exams/sessions/${session.id}/retake-request`, {
        method: 'POST',
        body: JSON.stringify({ reason: retakeReason, isTechnicalFailure: isTechFailure }),
      });
      setRetakeStatus(res?.lifecycleState || 'RETAKE_PENDING');
    } catch (err) {
      setRetakeStatus(err?.message || 'Could not submit retake request.');
    } finally {
      setRetakeSubmitting(false);
    }
  };

  const formatTime = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const currentQ = questions[currentIdx];

  const saveAnswer = async (questionId, answerValue, reviewFlag) => {
    if (!session) return;
    const res = await apiFetch(`/api/exams/sessions/${session.id}/answer`, {
      method: 'POST',
      body: JSON.stringify({
        questionId,
        answer: answerValue,
        markedForReview: reviewFlag,
      }),
    });
    if (res) {
      setAnswers(res.answers || {});
      setMarkedForReview(res.markedForReview || []);
    }
  };

  const handleSubmit = async () => {
    if (!session || submitting) return;
    setSubmitting(true);
    try {
      const res = await apiFetch(`/api/exams/sessions/${session.id}/submit`, { method: 'POST' });
      if (res?.result) setResult(res.result);
    } finally {
      setSubmitting(false);
    }
  };

  if (terminatedReason) {
    return (
      <div style={{ position: 'fixed', inset: 0, zIndex: 9999, background: '#F8FAFC', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
        <div className="cp-card" style={{ padding: 32, textAlign: 'center', maxWidth: 540, width: '100%', border: '1px solid #FECACA' }}>
          <AlertTriangle size={48} color="#dc2626" style={{ margin: '0 auto 12px' }} />
          <h2 style={{ fontSize: 22, fontWeight: 800, color: '#991B1B', marginBottom: 8 }}>Examination Terminated</h2>
          <p style={{ fontSize: 14, color: 'var(--cp-text)', marginBottom: 12 }}>{terminatedReason}</p>
          {session && (
            <p style={{ fontSize: 12, color: 'var(--cp-text-muted)', marginBottom: 18 }}>
              Session ID: <code>{session.id}</code> • Attempt #{session.attemptNumber || 1}
            </p>
          )}

          {!retakeStatus ? (
            <div style={{ textAlign: 'left', background: '#FFF5F5', padding: 14, borderRadius: 10, marginBottom: 18, border: '1px solid #FED7D7' }}>
              <strong style={{ fontSize: 13, display: 'block', marginBottom: 6 }}>Request Examination Retake</strong>
              <textarea
                rows={2}
                placeholder="Explain what happened (e.g., network drop, camera disconnect, or appeal)..."
                value={retakeReason}
                onChange={(e) => setRetakeReason(e.target.value)}
                style={{ width: '100%', padding: 8, borderRadius: 6, border: '1px solid #CBD5E1', fontSize: 13, marginBottom: 8 }}
              />
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, marginBottom: 10, cursor: 'pointer' }}>
                <input type="checkbox" checked={isTechFailure} onChange={(e) => setIsTechFailure(e.target.checked)} />
                <span>This was caused by a technical / hardware / network failure</span>
              </label>
              <button
                type="button"
                className="cp-btn cp-btn-secondary cp-btn-sm"
                disabled={retakeSubmitting}
                onClick={handleRequestRetake}
              >
                {retakeSubmitting ? 'Submitting Request...' : 'Submit Retake Request'}
              </button>
            </div>
          ) : (
            <div style={{ padding: 12, borderRadius: 8, background: '#ECFDF5', color: '#065F46', fontSize: 13, fontWeight: 600, marginBottom: 18 }}>
              Retake Status: {retakeStatus}
            </div>
          )}

          <button type="button" className="cp-btn cp-btn-primary" onClick={onExit}>
            Return to Assessments
          </button>
        </div>
      </div>
    );
  }

  if (result) {
    return (
      <div className="cp-card" style={{ padding: 28, textAlign: 'center', maxWidth: 640, margin: '0 auto' }}>
        <CheckCircle2 size={44} color={result.passed ? '#16a34a' : '#f59e0b'} style={{ margin: '0 auto 12px' }} />
        <h2 style={{ fontSize: 22, fontWeight: 800, marginBottom: 6 }}>
          {result.passed ? 'Assessment Passed!' : 'Assessment Submitted'}
        </h2>
        <p style={{ fontSize: 14, color: 'var(--cp-text-muted)', marginBottom: 20 }}>
          {result.assessmentTitle} • {result.provider}
        </p>
        <div className="cp-grid-3" style={{ gap: 12, marginBottom: 22 }}>
          <div style={{ padding: 14, borderRadius: 10, background: '#F8FAFC', border: '1px solid var(--cp-border)' }}>
            <div style={{ fontSize: 20, fontWeight: 800 }}>{result.percentage}%</div>
            <div style={{ fontSize: 12, color: 'var(--cp-text-muted)' }}>Score ({result.marksObtained}/{result.totalMarks})</div>
          </div>
          <div style={{ padding: 14, borderRadius: 10, background: '#F8FAFC', border: '1px solid var(--cp-border)' }}>
            <div style={{ fontSize: 20, fontWeight: 800, color: '#16a34a' }}>{result.correctCount}</div>
            <div style={{ fontSize: 12, color: 'var(--cp-text-muted)' }}>Correct Answers</div>
          </div>
          <div style={{ padding: 14, borderRadius: 10, background: '#F8FAFC', border: '1px solid var(--cp-border)' }}>
            <div style={{ fontSize: 20, fontWeight: 800, color: result.violationCount > 0 ? '#dc2626' : '#16a34a' }}>
              {result.violationCount}
            </div>
            <div style={{ fontSize: 12, color: 'var(--cp-text-muted)' }}>Proctoring Alerts</div>
          </div>
        </div>
        <button type="button" className="cp-btn cp-btn-primary" onClick={() => { releaseAllResources(); onExit(); }}>
          Back to Assessments
        </button>
      </div>
    );
  }

  if (securityGate.status !== 'ready') {
    return (
      <div className="cp-card" style={{ padding: 28, textAlign: 'center', maxWidth: 560, margin: '24px auto' }}>
        {securityGate.status === 'checking' ? (
          <>
            <ShieldCheck size={40} color="#4F6EF7" style={{ margin: '0 auto 12px' }} />
            <h2 style={{ fontSize: 19, fontWeight: 700, marginBottom: 8 }}>Initializing Secure Examination Mode</h2>
            <p style={{ fontSize: 13.5, color: 'var(--cp-text-muted)' }}>
              Verifying camera, microphone, and AI proctoring pipeline...
            </p>
          </>
        ) : (
          <>
            <XCircle size={40} color="#dc2626" style={{ margin: '0 auto 12px' }} />
            <h2 style={{ fontSize: 19, fontWeight: 700, color: '#991B1B', marginBottom: 8 }}>Security Check Failed</h2>
            <p style={{ fontSize: 13.5, color: 'var(--cp-text)', marginBottom: 16 }}>
              {securityGate.reason}
            </p>
            <div style={{ display: 'flex', justifyContent: 'center', gap: 10 }}>
              <button type="button" className="cp-btn cp-btn-secondary" onClick={() => { releaseAllResources(); onExit(); }}>
                Cancel
              </button>
              <button type="button" className="cp-btn cp-btn-primary" onClick={() => setRetryKey((k) => k + 1)}>
                Retry Security Checks
              </button>
            </div>
          </>
        )}
      </div>
    );
  }

  if (initError) {
    return (
      <div className="cp-card" style={{ padding: 24, textAlign: 'center' }}>
        <p style={{ color: '#dc2626', fontSize: 14, marginBottom: 14 }}>{initError}</p>
        <div style={{ display: 'flex', justifyContent: 'center', gap: 10 }}>
          <button type="button" className="cp-btn cp-btn-secondary" onClick={onExit}>Back</button>
          <button type="button" className="cp-btn cp-btn-primary" onClick={() => setRetryKey((k) => k + 1)}>Retry</button>
        </div>
      </div>
    );
  }

  if (!cameraActive) {
    return (
      <div style={{ position: 'fixed', inset: 0, zIndex: 9999, background: '#F8FAFC', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
        <div className="cp-card" style={{ padding: 32, textAlign: 'center', maxWidth: 500, border: '1px solid #FECACA' }}>
          <Camera size={44} color="#dc2626" style={{ margin: '0 auto 12px' }} />
          <h2 style={{ fontSize: 20, fontWeight: 800, color: '#991B1B', marginBottom: 8 }}>Camera Required</h2>
          <p style={{ fontSize: 14, color: 'var(--cp-text-muted)', marginBottom: 20 }}>
            Your camera must be active to start this proctored examination. Please allow camera access and try again.
          </p>
          <button type="button" className="cp-btn cp-btn-primary" onClick={onExit}>
            Back to Assessments
          </button>
        </div>
      </div>
    );
  }

  if (!session || questions.length === 0) {
    return <div className="cp-card" style={{ padding: 24 }}>Initializing proctored examination session...</div>;
  }

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 9999, background: '#F8FAFC', overflowY: 'auto', padding: 20 }}>
      <div style={{ maxWidth: 1240, margin: '0 auto', display: 'grid', gap: 16 }}>
      {/* Top Exam & Proctoring Header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 12,
          padding: '14px 20px',
          background: '#0a1138',
          color: '#FFFFFF',
          borderRadius: 12,
        }}
      >
        <div>
          <div style={{ fontWeight: 700, fontSize: 16 }}>{session.title}</div>
          <div style={{ fontSize: 12, color: '#cbd5e1' }}>Proctored Examination • {session.provider}</div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12, color: cameraActive ? '#4ade80' : '#f87171' }}>
            <Camera size={14} /> {cameraActive ? 'Cam ON' : 'Cam OFF'}
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12, color: micActive ? '#4ade80' : '#f87171' }}>
            <Mic size={14} /> {micActive ? 'Mic ON' : 'Mic OFF'}
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12, color: '#93c5fd' }}>
            <ShieldCheck size={14} /> Alerts: {violationCount}
          </span>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '6px 12px',
              borderRadius: 8,
              background: secondsLeft < 300 ? '#dc2626' : 'rgba(255,255,255,0.14)',
              fontWeight: 700,
              fontSize: 14,
            }}
          >
            <Clock size={14} /> {formatTime(secondsLeft)}
          </span>
        </div>
      </div>

      {lastAlert && (
        <div style={{ padding: '10px 14px', borderRadius: 8, background: '#FEF2F2', border: '1px solid #FECACA', color: '#991B1B', fontSize: 13, display: 'flex', alignItems: 'center', gap: 8 }}>
          <AlertTriangle size={16} /> Proctoring Notice: {lastAlert}
        </div>
      )}

      {/* Main 2-Column Exam Workspace */}
      <div className="jn-grid-exam">
        {/* Question Card */}
        <div className="cp-card" style={{ padding: 22 }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--cp-primary)', marginBottom: 6 }}>
            Question {currentIdx + 1} of {questions.length} • {currentQ.section} ({currentQ.marks} Marks)
          </div>
          <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 18, lineHeight: 1.5 }}>{currentQ.title}</h3>

          <div style={{ display: 'grid', gap: 10, marginBottom: 22 }}>
            {(currentQ.options || []).map((opt) => {
              const selected = answers[currentQ.id] === opt;
              return (
                <label
                  key={opt}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: '12px 14px',
                    borderRadius: 8,
                    border: selected ? '2px solid #4F6EF7' : '1px solid var(--cp-border)',
                    background: selected ? '#EEF2FF' : '#FFFFFF',
                    cursor: 'pointer',
                    fontSize: 14,
                  }}
                >
                  <input
                    type="radio"
                    name={`q-${currentQ.id}`}
                    checked={selected}
                    onChange={() => saveAnswer(currentQ.id, opt, markedForReview.includes(currentQ.id))}
                  />
                  <span>{opt}</span>
                </label>
              );
            })}
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, borderTop: '1px solid var(--cp-border)', paddingTop: 16 }}>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="cp-btn cp-btn-secondary"
                disabled={currentIdx === 0}
                onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
              >
                Previous
              </button>
              <button
                type="button"
                className="cp-btn cp-btn-secondary"
                onClick={() => saveAnswer(currentQ.id, answers[currentQ.id] || null, !markedForReview.includes(currentQ.id))}
                style={{ borderColor: '#7c3aed', color: '#7c3aed' }}
              >
                {markedForReview.includes(currentQ.id) ? 'Unmark Review' : 'Mark for Review'}
              </button>
              <button
                type="button"
                className="cp-btn cp-btn-secondary"
                onClick={() => saveAnswer(currentQ.id, null, false)}
              >
                Clear
              </button>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              {currentIdx < questions.length - 1 ? (
                <button
                  type="button"
                  className="cp-btn cp-btn-primary"
                  onClick={() => setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))}
                >
                  Save &amp; Next
                </button>
              ) : (
                <button
                  type="button"
                  className="cp-btn cp-btn-primary"
                  disabled={submitting}
                  onClick={handleSubmit}
                  style={{ background: '#16a34a' }}
                >
                  {submitting ? 'Submitting...' : 'Submit Examination'}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Right Sidebar: Live Camera + 4-Color Question Palette */}
        <div style={{ display: 'grid', gap: 14 }}>
          <div className="cp-card" style={{ padding: 12, textAlign: 'center' }}>
            <div style={{ position: 'relative', borderRadius: 8, overflow: 'hidden', background: '#0f172a' }}>
              <video
                ref={videoRef}
                autoPlay
                muted
                playsInline
                style={{ width: '100%', height: 150, objectFit: 'cover', display: 'block' }}
              />
              {inVideoWarning && (
                <div
                  role="alert"
                  style={{
                    position: 'absolute',
                    inset: 'auto 8px 8px 8px',
                    background: inVideoWarning.severity === 'critical' ? 'rgba(185, 28, 28, 0.92)' : 'rgba(180, 83, 9, 0.92)',
                    color: '#FFFFFF',
                    padding: '6px 8px',
                    borderRadius: 6,
                    fontSize: 11,
                    fontWeight: 600,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    textAlign: 'left',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.35)',
                  }}
                >
                  <AlertTriangle size={14} style={{ flexShrink: 0 }} />
                  <div style={{ flex: 1, lineHeight: 1.25 }}>
                    <div>{inVideoWarning.text}</div>
                    <div style={{ fontSize: 9.5, opacity: 0.85, marginTop: 2 }}>{inVideoWarning.timestamp}</div>
                  </div>
                </div>
              )}
            </div>
            <div style={{ fontSize: 11, color: 'var(--cp-text-muted)', marginTop: 6 }}>
              Live Proctoring Feed ({securityGate.mlModel === 'mediapipe' ? 'MediaPipe AI' : 'Active'})
            </div>
          </div>

          <div className="cp-card" style={{ padding: 14 }}>
            <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 10 }}>Question Palette</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
              {questions.map((q, idx) => {
                const isAnswered = Boolean(answers[q.id]);
                const isReview = markedForReview.includes(q.id);
                let bg = '#dc2626'; // Red: Not Answered
                if (isAnswered && isReview) {
                  bg = 'linear-gradient(135deg, #7c3aed 50%, #16a34a 50%)'; // Violet + Green
                } else if (isReview) {
                  bg = '#7c3aed'; // Violet
                } else if (isAnswered) {
                  bg = '#16a34a'; // Green
                }

                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setCurrentIdx(idx)}
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: 6,
                      border: idx === currentIdx ? '2px solid #0f172a' : 'none',
                      background: bg,
                      color: '#FFFFFF',
                      fontWeight: 700,
                      fontSize: 13,
                      cursor: 'pointer',
                    }}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>

            <div style={{ display: 'grid', gap: 6, fontSize: 11.5, color: 'var(--cp-text-muted)' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <span style={{ width: 10, height: 10, borderRadius: 2, background: '#16a34a', display: 'inline-block' }} /> Answered
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <span style={{ width: 10, height: 10, borderRadius: 2, background: '#dc2626', display: 'inline-block' }} /> Not Answered
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <span style={{ width: 10, height: 10, borderRadius: 2, background: '#7c3aed', display: 'inline-block' }} /> Marked for Review
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <span style={{ width: 10, height: 10, borderRadius: 2, background: 'linear-gradient(135deg, #7c3aed 50%, #16a34a 50%)', display: 'inline-block' }} /> Answered &amp; Saved for Review
              </span>
            </div>
          </div>
        </div>
      </div>
      </div>

      {showEscModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="esc-terminate-title"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 10000,
            background: 'rgba(15, 23, 42, 0.72)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20,
          }}
        >
          <div className="cp-card" style={{ maxWidth: 460, width: '100%', padding: 24, textAlign: 'left' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
              <AlertTriangle size={24} color="#dc2626" />
              <h3 id="esc-terminate-title" style={{ fontSize: 18, fontWeight: 700, margin: 0 }}>
                Terminate Examination?
              </h3>
            </div>
            <p style={{ fontSize: 13.5, color: 'var(--cp-text-muted)', lineHeight: 1.55, marginBottom: 18 }}>
              You pressed <strong>ESC</strong>. Confirming will immediately end your examination, save your current answers, stop camera/microphone monitoring, and record this session as <code>CANDIDATE_REQUESTED_TERMINATION</code>.
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                type="button"
                className="cp-btn cp-btn-secondary"
                disabled={terminating}
                onClick={() => {
                  escModalRef.current = false;
                  setShowEscModal(false);
                  document.documentElement.requestFullscreen?.().catch(() => {});
                }}
              >
                Continue Examination
              </button>
              <button
                type="button"
                className="cp-btn cp-btn-primary"
                disabled={terminating}
                onClick={handleConfirmEscTermination}
                style={{ background: '#dc2626' }}
              >
                {terminating ? 'Terminating...' : 'Confirm Termination'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
