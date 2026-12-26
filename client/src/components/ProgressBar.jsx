export default function ProgressBar({ value, max = 100, label = 'Progress', accent = false, className = '' }) {
  const safeMax = max > 0 ? max : 1;
  const percent = Math.min(100, Math.max(0, (value / safeMax) * 100));
  return (
    <div
      className={`h-1.5 overflow-hidden bg-paper-deep ${className}`}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={safeMax}
      aria-valuenow={Math.min(max, Math.max(0, value))}
    >
      <div
        className={`h-full transition-[width] duration-200 ease-out ${accent ? 'bg-accent' : 'bg-ink'}`}
        style={{ width: `${percent}%` }}
      />
    </div>
  );
}
