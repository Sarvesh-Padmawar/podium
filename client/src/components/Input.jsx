import { motion } from 'motion/react';

export default function Input({ label, hint, error, id, className = '', ...props }) {
  return (
    <motion.div
      key={error ? `error-${error}` : 'valid'}
      animate={error ? { x: [0, -4, 4, -4, 4, 0] } : { x: 0 }}
      transition={{ duration: 0.24, ease: 'easeOut' }}
      className={className}
    >
      {label && (
        <label className="block text-sm font-semibold text-ink" htmlFor={id}>
          {label}
        </label>
      )}
      <input
        id={id}
        aria-invalid={error ? 'true' : undefined}
        className={`mt-2 min-h-11 w-full rounded-lg border-[1.5px] bg-paper px-3.5 py-2.5 text-ink placeholder:text-muted ${error ? 'border-error' : 'border-ink'}`}
        {...props}
      />
      {hint && !error && <p className="mt-1.5 text-xs text-muted">{hint}</p>}
      {error && <p className="mt-1.5 text-xs text-error" role="alert">{error}</p>}
    </motion.div>
  );
}
