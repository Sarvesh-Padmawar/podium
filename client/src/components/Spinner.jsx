export default function Spinner({ label = 'Loading', size = 'md' }) {
  const sizes = { sm: 'h-4 w-4', md: 'h-5 w-5', lg: 'h-8 w-8' };
  return (
    <span className="inline-flex items-center gap-2 text-sm text-text-muted" role="status" aria-live="polite">
      <span className={`${sizes[size]} animate-spin rounded-full border-2 border-accent border-r-transparent`} aria-hidden="true" />
      {label}
    </span>
  );
}
