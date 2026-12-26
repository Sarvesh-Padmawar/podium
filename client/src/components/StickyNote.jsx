import { motion } from 'motion/react';

export default function StickyNote({ label, children, className = '' }) {
  return (
    <motion.aside
      initial={{ opacity: 0, y: -12, rotate: 0 }}
      animate={{ opacity: 1, y: 0, rotate: -0.8 }}
      transition={{ type: 'spring', stiffness: 260, damping: 18 }}
      className={`rounded-[4px] border border-ink bg-marker p-4 ${className}`}
    >
      {label && <p className="section-label mb-2 text-ink">{label}</p>}
      <div className="font-caveat text-xl leading-7">{children}</div>
    </motion.aside>
  );
}
