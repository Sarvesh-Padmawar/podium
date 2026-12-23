export default function Badge({ children, tone = 'neutral', className = '' }) {
  const tones = {
    neutral: 'border-border bg-surface-raised text-text-muted',
    accent: 'border-accent/30 bg-accent-soft text-accent-hover',
    success: 'border-success/30 bg-success/10 text-success',
    warning: 'border-warning/30 bg-warning/10 text-warning',
    error: 'border-error/30 bg-error/10 text-error',
  };

  return (
    <span className={`inline-flex min-h-7 items-center rounded-full border px-2.5 py-1 text-xs font-semibold ${tones[tone]} ${className}`}>
      {children}
    </span>
  );
}
