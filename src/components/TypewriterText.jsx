import { useState, useEffect } from 'react';

/**
 * Well-mannered type-in and type-out text effect with blinking cursor.
 * Respects prefers-reduced-motion by showing the first phrase statically.
 */
export function TypewriterText({
  phrases = ['Build Your Future.'],
  typingSpeed = 65,
  deletingSpeed = 38,
  pauseDuration = 2200,
  className = '',
}) {
  const [phraseIndex, setPhraseIndex] = useState(0);
  const [displayText, setDisplayText] = useState(phrases[0] || '');
  const [isDeleting, setIsDeleting] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mediaQuery.matches);
    const handler = (e) => setPrefersReducedMotion(e.matches);
    mediaQuery.addEventListener('change', handler);
    return () => mediaQuery.removeEventListener('change', handler);
  }, []);

  useEffect(() => {
    if (prefersReducedMotion) {
      setDisplayText(phrases[0] || '');
      return;
    }

    const currentPhrase = phrases[phraseIndex % phrases.length];
    let timeout;

    if (!isDeleting && displayText === currentPhrase) {
      timeout = setTimeout(() => setIsDeleting(true), pauseDuration);
    } else if (isDeleting && displayText === '') {
      timeout = setTimeout(() => {
        setIsDeleting(false);
        setPhraseIndex((prev) => (prev + 1) % phrases.length);
      }, 320);
    } else {
      const nextLength = isDeleting ? displayText.length - 1 : displayText.length + 1;
      const speed = isDeleting ? deletingSpeed : typingSpeed;
      timeout = setTimeout(() => {
        setDisplayText(currentPhrase.slice(0, nextLength));
      }, speed);
    }

    return () => clearTimeout(timeout);
  }, [displayText, isDeleting, phraseIndex, phrases, typingSpeed, deletingSpeed, pauseDuration, prefersReducedMotion]);

  return (
    <span className={`typewriter-wrapper ${className}`}>
      <span className="typewriter-text">{displayText}</span>
    </span>
  );
}
