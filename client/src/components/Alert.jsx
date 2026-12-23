export default function Alert({ title, children, tone = 'error', action, className = '' }) {
  const tones = {
    success: 'border-success/30 bg-success/10',
    warning: 'border-warning/30 bg-warning/10',
    error: 'border-error/30 bg-error/10',
  };
  const textTones = {
    success: 'text-success',
    warning: 'text-warning',
    error: 'text-error',
  };

  return (
    <div className={`rounded-md border p-4 ${tones[tone]} ${className}`} role={tone === 'error' ? 'alert' : 'status'}>
      {title && <p className={`font-semibold ${textTones[tone]}`}>{title}</p>}
      {children && <div className="mt-1 text-sm text-text-muted">{children}</div>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}
