import { motion } from 'motion/react';

export default function Button({
  children,
  variant = 'primary',
  loading = false,
  className = '',
  disabled,
  type = 'button',
  ...props
}) {
  const variants = {
    primary: 'border border-accent bg-accent text-white text-[18px] font-bold hover:bg-accent-hover',
    secondary: 'border border-rule bg-paper text-ink hover:bg-paper-deep',
    ghost: 'border border-transparent text-muted hover:border-rule hover:text-ink',
    danger: 'border border-error bg-paper text-error',
  };

  return (
    <motion.button
      type={type}
      disabled={disabled || loading}
      whileHover={disabled || loading ? undefined : { y: -1 }}
      whileTap={disabled || loading ? undefined : { scale: 0.98, y: 1 }}
      transition={{ duration: 0.15, ease: 'easeOut' }}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-4 py-2.5 font-semibold transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-60 ${variants[variant]} ${className}`}
      {...props}
    >
      {loading && (
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent" aria-hidden="true" />
      )}
      {children}
    </motion.button>
  );
}
