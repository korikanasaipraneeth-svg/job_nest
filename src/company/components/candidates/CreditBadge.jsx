import { Coins } from 'lucide-react';

export default function CreditBadge({ credits = 0, onClick }) {
  const isLow = Number(credits) <= 2;

  return (
    <button
      type="button"
      onClick={onClick}
      className="cp-btn cp-btn-secondary"
      title="Sourcing credits available — 1 credit unlocks a global candidate's contact details"
      aria-label={`${credits} sourcing credits remaining`}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        background: isLow ? 'var(--cp-warning-bg)' : 'var(--cp-primary-light)',
        color: isLow ? 'var(--cp-warning)' : 'var(--cp-primary)',
        borderColor: isLow ? 'rgba(217,119,6,0.28)' : 'rgba(106,0,199,0.2)',
        fontWeight: 700,
      }}
    >
      <Coins size={15} />
      <span>{credits} Credits</span>
    </button>
  );
}
