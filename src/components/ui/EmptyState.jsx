export default function EmptyState({ icon: Icon, title = 'Nothing here yet', description = '', action = null }) {
  return (
    <div
      style={{
        textAlign: 'center',
        padding: '36px 20px',
        background: 'var(--cp-card, #FFFFFF)',
        border: '1px dashed var(--cp-border, #EAE7F0)',
        borderRadius: 14,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 10,
      }}
    >
      {Icon && (
        <div
          aria-hidden="true"
          style={{
            width: 44,
            height: 44,
            borderRadius: 12,
            background: 'var(--cp-lavender, #F4EAFE)',
            color: 'var(--cp-primary, #6900C7)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Icon size={22} />
        </div>
      )}
      <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--cp-text, #171B3A)' }}>{title}</div>
      {description && (
        <p style={{ fontSize: 13.5, color: 'var(--cp-text-muted, #4E4A63)', maxWidth: 380, lineHeight: 1.5, margin: 0 }}>
          {description}
        </p>
      )}
      {action && <div style={{ marginTop: 6 }}>{action}</div>}
    </div>
  );
}
