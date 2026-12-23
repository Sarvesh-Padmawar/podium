export default function Input({ label, hint, error, id, className = '', ...props }) {
  return (
    <div className={className}>
      {label && (
        <label className="block text-sm font-semibold text-text" htmlFor={id}>
          {label}
        </label>
      )}
      <input
        id={id}
        className="mt-2 min-h-11 w-full rounded-md border border-border-strong bg-bg px-3.5 py-2.5 text-text placeholder:text-text-subtle focus:border-accent-hover"
        {...props}
      />
      {hint && !error && <p className="mt-1.5 text-xs text-text-subtle">{hint}</p>}
      {error && <p className="mt-1.5 text-xs text-error" role="alert">{error}</p>}
    </div>
  );
}
