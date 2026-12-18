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

  useEffect(() => {
    const triggerAlert = (msg, shield = true) => {
      setRestrictionMsg(msg);
      if (shield) setIsShielded(true);
    };

    const handleKeyDown = (e) => {
      if (
        e.key === 'PrintScreen' ||
        (e.metaKey && e.shiftKey && e.key.toLowerCase() === 's') ||
        (e.ctrlKey && ['p', 's', 'u', 'c'].includes(e.key.toLowerCase())) ||
        (e.ctrlKey && e.shiftKey && ['i', 'j', 'c', 's'].includes(e.key.toLowerCase())) ||
        e.key === 'F12'
      ) {
        e.preventDefault();
        triggerAlert('Screenshot is restricted. Browser developer tools and copying are disabled during this quiz.');
      }
    };

    const handleContextMenu = (e) => {
      e.preventDefault();
      triggerAlert('Right-click and external browser tools are restricted during this quiz.', false);
    };

    const handleVisibility = () => {
      if (document.hidden) {
        triggerAlert('Tab switching or external AI tools detected. Please stay on the quiz page.');
      }
    };

    const handleBlur = () => {
      triggerAlert('External window, snipping tool, or AI overlay detected. Quiz content is hidden.');
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('contextmenu', handleContextMenu);
    window.addEventListener('blur', handleBlur);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('contextmenu', handleContextMenu);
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
        <span className="cp-badge cp-badge-primary">Proctored Mode • Screenshots &amp; AI Tools Restricted</span>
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
