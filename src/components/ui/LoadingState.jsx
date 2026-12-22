import { Loader2 } from 'lucide-react';

export default function LoadingState({ message = 'Loading...' }) {
  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
        padding: '32px 16px',
        color: 'var(--cp-text-muted, #4E4A63)',
        fontSize: 14,
        fontWeight: 500,
      }}
    >
      <Loader2 size={18} className="animate-spin" color="var(--cp-primary, #6900C7)" aria-hidden="true" />
      <span>{message}</span>
    </div>
  );
}
