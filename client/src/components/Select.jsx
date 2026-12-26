export default function Select({ label, id, children, className = '', ...props }) {
  return (
    <div className={className}>
      {label && (
        <label className="block text-sm font-semibold text-ink" htmlFor={id}>
          {label}
        </label>
      )}
      <select
        id={id}
        className="mt-2 min-h-11 w-full rounded-lg border-[1.5px] border-ink bg-paper px-3.5 py-2.5 text-ink"
        {...props}
      >
        {children}
      </select>
    </div>
  );
}
