export default function Select({ label, id, children, className = '', ...props }) {
  return (
    <div className={className}>
      {label && (
        <label className="block text-sm font-semibold text-text" htmlFor={id}>
          {label}
        </label>
      )}
      <select
        id={id}
        className="mt-2 min-h-11 w-full rounded-md border border-border-strong bg-bg px-3.5 py-2.5 text-text"
        {...props}
      >
        {children}
      </select>
    </div>
  );
}
