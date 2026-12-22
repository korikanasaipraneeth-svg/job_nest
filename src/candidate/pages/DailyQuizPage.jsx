import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ShieldAlert, ArrowLeft } from 'lucide-react';
import { DailyQuizModal } from '../components/DailyQuizModal';

export default function DailyQuizPage() {
  const { quizTitle } = useParams();
  const navigate = useNavigate();
  const decodedTitle = decodeURIComponent(quizTitle || 'Aptitude');
  const [restrictionMsg, setRestrictionMsg] = useState('');
  const [isShielded, setIsShielded] = useState(false);
  const [violationCount, setViolationCount] = useState(0);

  useEffect(() => {
    const triggerAlert = (msg, shield = true) => {
      setRestrictionMsg(msg);
      setViolationCount((c) => c + 1);
      if (shield) setIsShielded(true);
    };

    const handleKey = (e) => {
      const key = e.key?.toLowerCase();
      if (
        e.key === 'PrintScreen' ||
        (e.metaKey && e.shiftKey && ['s', '3', '4', '5'].includes(key)) ||
        (e.ctrlKey && ['p', 's', 'u', 'c'].includes(key)) ||
        (e.ctrlKey && e.shiftKey && ['i', 'j', 'c', 's'].includes(key)) ||
        e.key === 'F12'
      ) {
        e.preventDefault();
        e.stopPropagation();
        if (e.key === 'PrintScreen' && navigator.clipboard?.writeText) {
          navigator.clipboard.writeText('').catch(() => {});
        }
        triggerAlert('Screenshot or developer shortcut detected. Quiz content is shielded.');
      }
    };

    const handleContextMenu = (e) => {
      e.preventDefault();
      triggerAlert('Right-click and external browser tools are restricted during this quiz.', false);
    };

    const handleCopy = (e) => {
      e.preventDefault();
      triggerAlert('Copying quiz content is restricted.', false);
    };

    const handleBeforePrint = (e) => {
      e.preventDefault();
      triggerAlert('Printing quiz content is restricted.');
    };

    const handleVisibility = () => {
      if (document.hidden) {
        triggerAlert('Tab switching or external AI tools detected. Please stay on the quiz page.');
      }
    };

    const handleBlur = () => {
      triggerAlert('External window, snipping tool, or AI overlay detected. Quiz content is hidden.');
    };

    window.addEventListener('keydown', handleKey, true);
    window.addEventListener('keyup', handleKey, true);
    window.addEventListener('contextmenu', handleContextMenu);
    window.addEventListener('copy', handleCopy);
    window.addEventListener('cut', handleCopy);
    window.addEventListener('beforeprint', handleBeforePrint);
    window.addEventListener('blur', handleBlur);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.removeEventListener('keydown', handleKey, true);
      window.removeEventListener('keyup', handleKey, true);
      window.removeEventListener('contextmenu', handleContextMenu);
      window.removeEventListener('copy', handleCopy);
      window.removeEventListener('cut', handleCopy);
      window.removeEventListener('beforeprint', handleBeforePrint);
      window.removeEventListener('blur', handleBlur);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  return (
    <div style={{ minHeight: '100vh', background: 'var(--cp-bg)', padding: '24px 16px', userSelect: 'none' }}>
      <div style={{ maxWidth: 760, margin: '0 auto 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <button type="button" className="cp-btn cp-btn-secondary cp-btn-sm" onClick={() => navigate('/candidate/dashboard')}>
          <ArrowLeft size={15} /> Back to Dashboard
        </button>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {violationCount > 0 && (
            <span className="cp-badge cp-badge-error">Alerts: {violationCount}</span>
          )}
          <span className="cp-badge cp-badge-primary">Proctored Mode • Screenshots &amp; AI Tools Restricted</span>
        </div>
      </div>

      {restrictionMsg && (
        <div className="cp-alert cp-alert-error" style={{ maxWidth: 760, margin: '0 auto 16px' }} role="alert">
          <ShieldAlert size={18} style={{ flexShrink: 0 }} />
          <span>{restrictionMsg}</span>
        </div>
      )}

      <div style={{ filter: isShielded ? 'blur(18px)' : 'none', pointerEvents: isShielded ? 'none' : 'auto', transition: 'filter 0.15s ease' }}>
        <DailyQuizModal quiz={{ title: decodedTitle }} onClose={() => navigate('/candidate/dashboard')} isPage />
      </div>

      {isShielded && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 200, background: 'rgba(23, 27, 58, 0.88)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <div className="cp-card" style={{ maxWidth: 440, textAlign: 'center', padding: 28 }}>
            <ShieldAlert size={40} style={{ margin: '0 auto 12px', color: 'var(--cp-error)' }} />
            <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>Screenshot &amp; External Tools Restricted</h2>
            <p style={{ fontSize: 13, color: 'var(--cp-text-muted)', marginBottom: 18 }}>
              {restrictionMsg || 'Quiz content is hidden while focus is outside the assessment window.'}
            </p>
            <button type="button" className="cp-btn cp-btn-primary" onClick={() => { setIsShielded(false); setRestrictionMsg(''); }}>
              Resume Quiz
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
