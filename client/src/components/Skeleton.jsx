export default function Skeleton({ lines = 3, className = '' }) {
  return (
    <div className={`space-y-3 ${className}`} aria-label="Loading" role="status" aria-live="polite">
      {Array.from({ length: lines }).map((_, index) => (
        <div
          key={index}
          className="relative h-3 overflow-hidden border-b border-rule"
          style={{ width: index === lines - 1 ? '72%' : '100%' }}
        >
          <span className="skeleton-shimmer absolute inset-y-0 left-0 w-1/3 bg-rule" />
        </div>
      ))}
    </div>
  );
}
