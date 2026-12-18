import { useCallback, useEffect, useRef, useState } from 'react';
import { Camera, Mic, Volume2, Wifi, Monitor, MapPin, ShieldCheck, RefreshCw, CheckCircle2, AlertTriangle } from 'lucide-react';

export default function SystemChecksPanel({ apiFetch, onVerified }) {
  const [cameraStatus, setCameraStatus] = useState('checking'); // checking | passed | failed
  const [cameraError, setCameraError] = useState('');
  const [micStatus, setMicStatus] = useState('checking');
  const [micLevel, setMicLevel] = useState(0);
  const [speakerConfirmed, setSpeakerConfirmed] = useState(false);
  const [networkStatus, setNetworkStatus] = useState('checking');
  const [networkInfo, setNetworkInfo] = useState({ latencyMs: null, publicIp: '' });
  const [locationInfo, setLocationInfo] = useState({ status: 'idle', lat: null, lng: null, accuracy: null, error: '' });
  const [saving, setSaving] = useState(false);

  const videoRef = useRef(null);
  const camStreamRef = useRef(null);
  const micStreamRef = useRef(null);
  const audioCtxRef = useRef(null);

  const deviceInfo = {
    userAgent: navigator.userAgent,
    language: navigator.language,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    screen: `${window.screen.width}x${window.screen.height}`,
    pixelRatio: window.devicePixelRatio || 1,
    secureContext: window.isSecureContext,
    fullscreenSupported: Boolean(document.fullscreenEnabled),
    cookiesEnabled: navigator.cookieEnabled,
  };

  const runCameraCheck = useCallback(async () => {
    setCameraStatus('checking');
    setCameraError('');
    if (camStreamRef.current) {
      camStreamRef.current.getTracks().forEach((t) => t.stop());
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      camStreamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play?.().catch(() => {});
      }
      setCameraStatus(stream.getVideoTracks().length > 0 ? 'passed' : 'failed');
    } catch (err) {
      setCameraStatus('failed');
      setCameraError(err?.message || 'Camera permission denied or device unavailable.');
    }
  }, []);

  const runMicCheck = useCallback(async () => {
    setMicStatus('checking');
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((t) => t.stop());
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      micStreamRef.current = stream;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        audioCtxRef.current = ctx;
        const src = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        src.connect(analyser);
        const data = new Uint8Array(analyser.frequencyBinCount);
        const tick = () => {
          if (!micStreamRef.current) return;
          analyser.getByteFrequencyData(data);
          const avg = data.reduce((a, b) => a + b, 0) / data.length;
          setMicLevel(Math.min(100, Math.round((avg / 128) * 100)));
          requestAnimationFrame(tick);
        };
        tick();
      }
      setMicStatus('passed');
    } catch {
      setMicStatus('failed');
    }
  }, []);

  const runNetworkCheck = useCallback(async () => {
    setNetworkStatus('checking');
    const start = performance.now();
    try {
      const res = await fetch('/api/exams/system-checks/ping');
      const data = await res.json();
      const latencyMs = Math.round(performance.now() - start);
      setNetworkInfo({ latencyMs, publicIp: data.clientIp || 'Detected' });
      setNetworkStatus(res.ok ? 'passed' : 'failed');
    } catch {
      setNetworkStatus('failed');
    }
  }, []);

  const runLocationCheck = () => {
    if (!navigator.geolocation) {
      setLocationInfo({ status: 'unsupported', lat: null, lng: null, accuracy: null, error: 'Geolocation not supported' });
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
          error: '',
        });
      },
      (err) => {
        setLocationInfo({ status: 'failed', lat: null, lng: null, accuracy: null, error: err.message });
      },
      { timeout: 10000 }
    );
  };

  const playTestTone = () => {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = 440;
    gain.gain.value = 0.1;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    setTimeout(() => {
      osc.stop();
      ctx.close?.();
    }, 450);
  };

  useEffect(() => {
    runCameraCheck();
    runMicCheck();
    runNetworkCheck();
    runLocationCheck();
    return () => {
      if (camStreamRef.current) camStreamRef.current.getTracks().forEach((t) => t.stop());
      if (micStreamRef.current) micStreamRef.current.getTracks().forEach((t) => t.stop());
      if (audioCtxRef.current) audioCtxRef.current.close?.().catch(() => {});
    };
  }, [runCameraCheck, runMicCheck, runNetworkCheck]);

  const allMandatoryPassed = cameraStatus === 'passed' && micStatus === 'passed' && networkStatus === 'passed';

  const handleConfirmReadiness = async () => {
    setSaving(true);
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
          finalReadinessStatus: allMandatoryPassed ? 'PASSED' : 'WARNING',
        }),
      });
    } catch {
      // Proceed even if persistence fails transiently
    } finally {
      setSaving(false);
      onVerified?.();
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
            <button type="button" onClick={runCameraCheck} className="cp-btn cp-btn-secondary cp-btn-sm">
              <RefreshCw size={12} /> Retry
            </button>
          </div>
          <video ref={videoRef} autoPlay muted playsInline style={{ width: '100%', height: 130, objectFit: 'cover', borderRadius: 8, background: '#0f172a', marginBottom: 8 }} />
          <div style={{ fontSize: 12.5, color: cameraStatus === 'passed' ? '#16a34a' : '#dc2626', fontWeight: 600 }}>
            {cameraStatus === 'checking' ? 'Checking camera...' : cameraStatus === 'passed' ? '✓ Camera stream active' : `✕ ${cameraError || 'Camera unavailable'}`}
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
            <div style={{ fontSize: 12.5, color: micStatus === 'passed' ? '#16a34a' : '#dc2626', fontWeight: 600 }}>
              {micStatus === 'passed' ? '✓ Microphone active (speak to test)' : '✕ Microphone permission required'}
            </div>
          </div>

          <div style={{ borderTop: '1px solid var(--cp-border)', paddingTop: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 14 }}>
                <Volume2 size={16} /> Speaker
              </strong>
              <button type="button" onClick={playTestTone} className="cp-btn cp-btn-secondary cp-btn-sm">
                Play Tone
              </button>
            </div>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, cursor: 'pointer' }}>
              <input type="checkbox" checked={speakerConfirmed} onChange={(e) => setSpeakerConfirmed(e.target.checked)} />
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
          <div>Status: <strong style={{ color: networkStatus === 'passed' ? '#16a34a' : '#dc2626' }}>{networkStatus.toUpperCase()}</strong> ({networkInfo.latencyMs ?? '—'} ms)</div>
          <div>Public IP: <strong>{networkInfo.publicIp || 'Detecting...'}</strong></div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><Monitor size={14} /> {deviceInfo.screen} • {deviceInfo.timezone}</div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><ShieldCheck size={14} /> HTTPS: {deviceInfo.secureContext ? 'Yes' : 'No'} • Fullscreen: {deviceInfo.fullscreenSupported ? 'Supported' : 'Unsupported'}</div>
          <div style={{ borderTop: '1px solid var(--cp-border)', paddingTop: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <MapPin size={14} />
              {locationInfo.status === 'passed'
                ? `${locationInfo.lat}, ${locationInfo.lng} (±${locationInfo.accuracy}m)`
                : locationInfo.status === 'checking'
                ? 'Detecting location...'
                : locationInfo.error || 'Location unavailable'}
            </span>
            <button type="button" onClick={runLocationCheck} className="cp-btn cp-btn-secondary cp-btn-sm">
              Verify GPS
            </button>
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 600, color: allMandatoryPassed ? '#16a34a' : '#d97706' }}>
          {allMandatoryPassed ? <CheckCircle2 size={16} /> : <AlertTriangle size={16} />}
          {allMandatoryPassed ? 'All mandatory system checks passed.' : 'Please allow Camera, Microphone, and Network checks.'}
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
