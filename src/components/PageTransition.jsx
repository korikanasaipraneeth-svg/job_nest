import { useEffect, useState } from 'react';

/**
 * Smooth, well-mannered page-in and page-out curtain overlay.
 * Plays a refined entrance reveal on mount and can be triggered
 * for page-out transitions before navigation.
 */
export function PageTransition({ isExiting = false }) {
  const [entered, setEntered] = useState(false);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      setEntered(true);
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <div
      className={`page-transition-curtain ${entered ? 'is-entered' : ''} ${isExiting ? 'is-exiting' : ''}`}
      aria-hidden="true"
    >
      <div className="page-transition-brand">
        <img src="/logo-mark.svg" alt="" className="page-transition-logo" style={{ width: 36, height: 36, objectFit: 'contain', background: 'transparent' }} />
        <span className="page-transition-name">JobNest</span>
      </div>
    </div>
  );
}
