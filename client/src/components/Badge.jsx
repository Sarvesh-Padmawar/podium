export default function Badge({ children, tone = 'neutral', className = '' }) {
  const tones = {
    neutral: 'border-ink bg-paper-deep text-muted',
    accent: 'border-accent bg-marker text-ink',
    success: 'border-success/30 bg-success/10 text-success',
    warning: 'border-ink bg-marker text-ink',
    error: 'border-error/30 bg-error/10 text-error',
  };

  return (
    <span className={`inline-flex min-h-8 items-center rounded-full border px-2.5 py-1 text-sm font-semibold ${tones[tone]} ${className}`}>
      {children}
    </span>
  );
}
