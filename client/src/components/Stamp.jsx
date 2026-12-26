import { motion } from 'motion/react';

export default function Stamp({ children, className = '' }) {
  return (
    <motion.span
      initial={{ opacity: 0, scale: 1.08, rotate: -9 }}
      animate={{ opacity: 1, scale: 1, rotate: -6 }}
      transition={{ duration: 0.18, ease: 'easeOut' }}
      className={`inline-flex min-h-8 items-center border-[1.5px] border-ink px-2 text-xs font-bold uppercase tracking-[0.12em] ${className}`}
    >
      {children}
    </motion.span>
  );
}
