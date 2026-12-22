import { AlertCircle, RefreshCw } from 'lucide-react';

export default function ErrorBanner({ message, onRetry }) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className="cp-alert cp-alert-error"
      style={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap' }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <AlertCircle size={16} style={{ flexShrink: 0 }} aria-hidden="true" />
        <span>{message}</span>
      </div>
      {onRetry && (
        <button
          type="button"
          className="cp-btn cp-btn-secondary cp-btn-sm"
          onClick={onRetry}
          style={{ gap: 6 }}
        >
          <RefreshCw size={13} aria-hidden="true" /> Retry
        </button>
      )}
    </div>
  );
}
