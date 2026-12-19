import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  Mic,
  Volume2,
  Wifi,
  Monitor,
  MapPin,
  ShieldCheck,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';

const CAM_STATE = {
  NOT_CHECKED: 'NOT_CHECKED',
  REQUESTING_PERMISSION: 'REQUESTING_PERMISSION',
  INITIALIZING: 'INITIALIZING',
  ACTIVE: 'ACTIVE',
  FAILED: 'FAILED',
  DEVICE_DISCONNECTED: 'DEVICE_DISCONNECTED',
  PERMISSION_DENIED: 'PERMISSION_DENIED',
};

export default function SystemChecksPanel({ apiFetch, onVerified }) {
  const [cameraStatus, setCameraStatus] = useState(CAM_STATE.NOT_CHECKED);
  const [cameraError, setCameraError] = useState('');
  const [cameras, setCameras] = useState([]);
  const [selectedCameraId, setSelectedCameraId] = useState('');

  const [micStatus, setMicStatus] = useState(CAM_STATE.NOT_CHECKED);
  const [micError, setMicError] = useState('');
  const [micLevel, setMicLevel] = useState(0);

  const [speakerConfirmed, setSpeakerConfirmed] = useState(false);
  const [tonePlayed, setTonePlayed] = useState(false);

  const [networkStatus, setNetworkStatus] = useState('checking');
  const [networkInfo, setNetworkInfo] = useState({
    latencyMs: null,
    publicIp: '',
    effectiveType: navigator.connection?.effectiveType || 'unknown',
    online: navigator.onLine,
  });

  const [locationInfo, setLocationInfo] = useState({
    status: 'idle',
    lat: null,
    lng: null,
    accuracy: null,
    timestamp: null,
    error: '',
  });

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  const videoRef = useRef(null);
  const camStreamRef = useRef(null);
  const micStreamRef = useRef(null);
  const audioCtxRef = useRef(null);
  const micRafRef = useRef(null);
  const frameCheckRef = useRef(null);

  const deviceInfo = {
    userAgent: navigator.userAgent,
    platform: navigator.platform || 'Unknown',
    language: navigator.language,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    screen: `${window.screen.width}x${window.screen.height}`,
    viewport: `${window.innerWidth}x${window.innerHeight}`,
    pixelRatio: window.devicePixelRatio || 1,
    secureContext: window.isSecureContext,
    fullscreenSupported: Boolean(document.fullscreenEnabled),
    visibilityState: document.visibilityState,
    cookiesEnabled: navigator.cookieEnabled,
  };

  const stopCameraStream = useCallback(() => {
    if (frameCheckRef.current) {
      cancelAnimationFrame(frameCheckRef.current);
      frameCheckRef.current = null;
    }
    if (camStreamRef.current) {
      camStreamRef.current.getTracks().forEach((t) => t.stop());
      camStreamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const stopMicStream = useCallback(() => {
    if (micRafRef.current) {
      cancelAnimationFrame(micRafRef.current);
      micRafRef.current = null;
    }
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((t) => t.stop());
      micStreamRef.current = null;
    }
    if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
  }, []);

  const runCameraCheck = useCallback(
    async (deviceIdOverride) => {
      stopCameraStream();
      setCameraError('');
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraStatus(CAM_STATE.FAILED);
        setCameraError('Browser MediaDevices API is not supported.');
        return;
      }

      setCameraStatus(CAM_STATE.REQUESTING_PERMISSION);
      try {
        const targetId = deviceIdOverride || selectedCameraId;
        const constraints = {
          video: targetId ? { deviceId: { exact: targetId } } : { facingMode: 'user' },
          audio: false,
        };
        const stream = await navigator.mediaDevices.getUserMedia(constraints);
        camStreamRef.current = stream;
        setCameraStatus(CAM_STATE.INITIALIZING);

        const devices = await navigator.mediaDevices.enumerateDevices();
        const videoDevices = devices.filter((d) => d.kind === 'videoinput');
        setCameras(videoDevices);
        if (!targetId && videoDevices[0]?.deviceId) {
          setSelectedCameraId(videoDevices[0].deviceId);
        }

        const videoTrack = stream.getVideoTracks()[0];
        if (!videoTrack) {
          setCameraStatus(CAM_STATE.FAILED);
          setCameraError('No video track found in camera stream.');
          return;
        }

        videoTrack.onended = () => {
          setCameraStatus(CAM_STATE.DEVICE_DISCONNECTED);
          setCameraError('Camera was disconnected.');
        };

        const videoEl = videoRef.current;
        if (!videoEl) {
          setCameraStatus(CAM_STATE.FAILED);
          setCameraError('Video preview element not mounted.');
          return;
        }

        videoEl.srcObject = stream;
        videoEl.muted = true;
        videoEl.playsInline = true;
        videoEl.autoplay = true;

        await new Promise((resolve, reject) => {
          const timeout = setTimeout(() => reject(new Error('Camera metadata timeout')), 8000);
          videoEl.onloadedmetadata = () => {
            clearTimeout(timeout);
            resolve();
          };
        });

        await videoEl.play();

        // Verify actual video dimensions & arriving frames
        let attempts = 0;
        const verifyFrames = () => {
          if (!camStreamRef.current) return;
          if (videoEl.videoWidth > 0 && videoEl.videoHeight > 0 && videoEl.readyState >= 2) {
            setCameraStatus(CAM_STATE.ACTIVE);
            return;
          }
          attempts += 1;
          if (attempts > 60) {
            setCameraStatus(CAM_STATE.FAILED);
            setCameraError('Camera stream opened but no video frames arrived.');
            return;
          }
          frameCheckRef.current = requestAnimationFrame(verifyFrames);
        };
        verifyFrames();
      } catch (err) {
        const name = err?.name || '';
        if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
          setCameraStatus(CAM_STATE.PERMISSION_DENIED);
          setCameraError('Camera permission was denied. Please allow camera access in browser settings.');
        } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
          setCameraStatus(CAM_STATE.DEVICE_DISCONNECTED);
          setCameraError('No camera device detected.');
        } else if (name === 'NotReadableError' || name === 'TrackStartError') {
          setCameraStatus(CAM_STATE.FAILED);
          setCameraError('Camera is in use by another application or hardware error occurred.');
        } else {
          setCameraStatus(CAM_STATE.FAILED);
          setCameraError(err?.message || 'Failed to initialize camera.');
        }
      }
    },
    [selectedCameraId, stopCameraStream]
  );

  const runMicCheck = useCallback(async () => {
    stopMicStream();
    setMicError('');
    if (!navigator.mediaDevices?.getUserMedia) {
      setMicStatus(CAM_STATE.FAILED);
      setMicError('Microphone API not supported.');
      return;
    }

    setMicStatus(CAM_STATE.REQUESTING_PERMISSION);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      micStreamRef.current = stream;
      setMicStatus(CAM_STATE.INITIALIZING);

      const audioTrack = stream.getAudioTracks()[0];
      if (!audioTrack) {
        setMicStatus(CAM_STATE.FAILED);
        setMicError('No audio track available.');
        return;
      }
      audioTrack.onended = () => {
        setMicStatus(CAM_STATE.DEVICE_DISCONNECTED);
        setMicError('Microphone disconnected.');
      };

      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) {
        setMicStatus(CAM_STATE.ACTIVE);
        return;
      }

      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      src.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);

      let verifiedSamples = false;
      const tick = () => {
        if (!micStreamRef.current) return;
        analyser.getByteFrequencyData(data);
        const avg = data.reduce((a, b) => a + b, 0) / data.length;
        const level = Math.min(100, Math.round((avg / 128) * 100));
        setMicLevel(level);
        if (!verifiedSamples && audioTrack.readyState === 'live') {
          verifiedSamples = true;
          setMicStatus(CAM_STATE.ACTIVE);
        }
        micRafRef.current = requestAnimationFrame(tick);
      };
      tick();
    } catch (err) {
      const name = err?.name || '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        setMicStatus(CAM_STATE.PERMISSION_DENIED);
        setMicError('Microphone permission denied.');
      } else if (name === 'NotFoundError') {
        setMicStatus(CAM_STATE.DEVICE_DISCONNECTED);
        setMicError('No microphone detected.');
      } else {
        setMicStatus(CAM_STATE.FAILED);
        setMicError(err?.message || 'Microphone initialization failed.');
      }
    }
  }, [stopMicStream]);

  const playTestTone = () => {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(440, ctx.currentTime);
    osc.frequency.setValueAtTime(554.37, ctx.currentTime + 0.2);
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.55);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.55);
    setTonePlayed(true);
  };

  const runNetworkCheck = useCallback(async () => {
    setNetworkStatus('checking');
    if (!navigator.onLine) {
      setNetworkStatus('failed');
      setNetworkInfo((prev) => ({ ...prev, online: false }));
      return;
    }
    const start = performance.now();
    try {
      const res = await fetch('/api/exams/system-checks/ping', { cache: 'no-store' });
      const data = await res.json();
      const latencyMs = Math.round(performance.now() - start);
      setNetworkInfo({
        latencyMs,
        publicIp: data.clientIp || 'Unavailable',
        effectiveType: navigator.connection?.effectiveType || 'unknown',
        online: true,
      });
      setNetworkStatus(res.ok ? 'passed' : 'failed');
    } catch {
      setNetworkStatus('failed');
      setNetworkInfo((prev) => ({ ...prev, online: navigator.onLine }));
    }
  }, []);

  const runLocationCheck = () => {
    if (!navigator.geolocation) {
      setLocationInfo({
        status: 'unsupported',
        lat: null,
        lng: null,
        accuracy: null,
        timestamp: null,
        error: 'Geolocation not supported by this browser.',
      });
      return;
    }
    setLocationInfo((prev) => ({ ...prev, status: 'checking', error: '' }));
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocationInfo({
          status: 'passed',
          lat: Number(pos.coords.latitude.toFixed(5)),
          lng: Number(pos.coords.longitude.toFixed(5)),
          accuracy: Math.round(pos.coords.accuracy),
          timestamp: new Date(pos.timestamp).toISOString(),
          error: '',
        });
      },
      (err) => {
        setLocationInfo({
          status: 'failed',
          lat: null,
          lng: null,
          accuracy: null,
          timestamp: null,
          error: err?.message || 'Location permission denied or unavailable.',
        });
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 }
    );
  };

  useEffect(() => {
    runCameraCheck();
    runMicCheck();
    runNetworkCheck();
    const onOnline = () => runNetworkCheck();
    const onOffline = () => setNetworkStatus('failed');
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      stopCameraStream();
      stopMicStream();
    };
  }, [runCameraCheck, runMicCheck, runNetworkCheck, stopCameraStream, stopMicStream]);

  const allMandatoryPassed =
    cameraStatus === CAM_STATE.ACTIVE &&
    micStatus === CAM_STATE.ACTIVE &&
    speakerConfirmed &&
    networkStatus === 'passed';

  const handleConfirmReadiness = async () => {
    if (!allMandatoryPassed) return;
    setSaving(true);
    setSaveError('');
    try {
      await apiFetch('/api/exams/system-checks/verify', {
        method: 'POST',
        body: JSON.stringify({
          browserInfo: { userAgent: deviceInfo.userAgent, language: deviceInfo.language },
          deviceInfo,
          networkInfo,
          locationInfo: locationInfo.status === 'passed' ? locationInfo : null,
          checks: {
            camera: cameraStatus,
            microphone: micStatus,
            speaker: speakerConfirmed ? 'passed' : 'not_confirmed',
            network: networkStatus,
          },
          finalReadinessStatus: 'PASSED',
        }),
      });
      stopCameraStream();
      stopMicStream();
      onVerified?.();
    } catch (err) {
      setSaveError(err?.message || 'Failed to save system readiness report. Please retry.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 14 }}>
        {/* Camera */}
        <div className="cp-card" style={{ padding: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 14 }}>
              <Camera size={16} /> Camera
            </strong>
            <button type="button" onClick={() => runCameraCheck()} className="cp-btn cp-btn-secondary cp-btn-sm">
              <RefreshCw size={12} /> Retry
            </button>
          </div>
          {cameras.length > 1 && (
            <select
              value={selectedCameraId}
              onChange={(e) => {
                setSelectedCameraId(e.target.value);
                runCameraCheck(e.target.value);
              }}
              style={{ width: '100%', marginBottom: 8, padding: '4px 8px', borderRadius: 6, border: '1px solid var(--cp-border)', fontSize: 12 }}
            >
              {cameras.map((cam, idx) => (
                <option key={cam.deviceId} value={cam.deviceId}>
                  {cam.label || `Camera ${idx + 1}`}
                </option>
              ))}
            </select>
          )}
          <div style={{ position: 'relative', marginBottom: 8 }}>
            <video
              ref={videoRef}
              autoPlay
              muted
              playsInline
              style={{ width: '100%', height: 140, objectFit: 'cover', borderRadius: 8, background: '#0f172a', display: 'block' }}
            />
            {(cameraStatus === CAM_STATE.REQUESTING_PERMISSION || cameraStatus === CAM_STATE.INITIALIZING) && (
              <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(15,23,42,0.65)', color: '#fff', fontSize: 12, borderRadius: 8 }}>
                {cameraStatus === CAM_STATE.REQUESTING_PERMISSION ? 'Requesting permission...' : 'Initializing video frames...'}
              </div>
            )}
          </div>
          <div style={{ fontSize: 12.5, color: cameraStatus === CAM_STATE.ACTIVE ? '#16a34a' : '#dc2626', fontWeight: 600 }}>
            {cameraStatus === CAM_STATE.ACTIVE
              ? '✓ Camera active (frames verified)'
              : cameraStatus === CAM_STATE.REQUESTING_PERMISSION || cameraStatus === CAM_STATE.INITIALIZING
              ? 'Checking camera...'
              : `✕ ${cameraError || cameraStatus}`}
          </div>
        </div>

        {/* Microphone & Speaker */}
        <div className="cp-card" style={{ padding: 14, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 12 }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 14 }}>
                <Mic size={16} /> Microphone
              </strong>
              <button type="button" onClick={runMicCheck} className="cp-btn cp-btn-secondary cp-btn-sm">
                <RefreshCw size={12} /> Retry
              </button>
            </div>
            <div style={{ height: 10, borderRadius: 999, background: '#e2e8f0', overflow: 'hidden', marginBottom: 6 }}>
              <div style={{ width: `${micLevel}%`, height: '100%', background: '#16a34a', transition: 'width 80ms linear' }} />
            </div>
            <div style={{ fontSize: 12.5, color: micStatus === CAM_STATE.ACTIVE ? '#16a34a' : '#dc2626', fontWeight: 600 }}>
              {micStatus === CAM_STATE.ACTIVE
                ? '✓ Microphone active (speak to test)'
                : micStatus === CAM_STATE.REQUESTING_PERMISSION || micStatus === CAM_STATE.INITIALIZING
                ? 'Checking microphone...'
                : `✕ ${micError || 'Microphone permission required'}`}
            </div>
          </div>

          <div style={{ borderTop: '1px solid var(--cp-border)', paddingTop: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 14 }}>
                <Volume2 size={16} /> Speaker
              </strong>
              <button type="button" onClick={playTestTone} className="cp-btn cp-btn-secondary cp-btn-sm">
                {tonePlayed ? 'Replay Tone' : 'Play Tone'}
              </button>
            </div>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={speakerConfirmed}
                onChange={(e) => setSpeakerConfirmed(e.target.checked)}
              />
              <span>I heard the test tone clearly</span>
            </label>
          </div>
        </div>

        {/* Network, IP, Device & Location */}
        <div className="cp-card" style={{ padding: 14, display: 'grid', gap: 8, fontSize: 12.5 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 14 }}>
              <Wifi size={16} /> Network &amp; IP
            </strong>
            <button type="button" onClick={runNetworkCheck} className="cp-btn cp-btn-secondary cp-btn-sm">
              <RefreshCw size={12} /> Retry
            </button>
          </div>
          <div>
            Status:{' '}
            <strong style={{ color: networkStatus === 'passed' ? '#16a34a' : '#dc2626' }}>
              {networkStatus.toUpperCase()}
            </strong>{' '}
            ({networkInfo.latencyMs ?? '—'} ms • {networkInfo.effectiveType})
          </div>
          <div>Public IP (Backend): <strong>{networkInfo.publicIp || 'Detecting...'}</strong></div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <Monitor size={14} /> {deviceInfo.screen} (Viewport {deviceInfo.viewport}) • {deviceInfo.timezone}
          </div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <ShieldCheck size={14} /> HTTPS: {deviceInfo.secureContext ? 'Yes' : 'No'} • Fullscreen:{' '}
            {deviceInfo.fullscreenSupported ? 'Supported' : 'Unsupported'}
          </div>
          <div style={{ borderTop: '1px solid var(--cp-border)', paddingTop: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <MapPin size={14} />
              {locationInfo.status === 'passed'
                ? `${locationInfo.lat}, ${locationInfo.lng} (±${locationInfo.accuracy}m)`
                : locationInfo.status === 'checking'
                ? 'Detecting approximate location...'
                : locationInfo.error || 'Optional: Verify approximate location'}
            </span>
            <button type="button" onClick={runLocationCheck} className="cp-btn cp-btn-secondary cp-btn-sm">
              Verify GPS
            </button>
          </div>
        </div>
      </div>

      {saveError && (
        <div style={{ fontSize: 13, color: '#dc2626', fontWeight: 600 }}>{saveError}</div>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 600, color: allMandatoryPassed ? '#16a34a' : '#d97706' }}>
          {allMandatoryPassed ? <CheckCircle2 size={16} /> : <AlertTriangle size={16} />}
          {allMandatoryPassed
            ? 'All mandatory system checks passed.'
            : 'Camera, Microphone, Speaker confirmation, and Network checks are required.'}
        </div>
        <button
          type="button"
          className="cp-btn cp-btn-primary"
          disabled={!allMandatoryPassed || saving}
          onClick={handleConfirmReadiness}
        >
          {saving ? 'Saving Report...' : 'Save & Continue to Declaration'}
        </button>
      </div>
    </div>
  );
}
