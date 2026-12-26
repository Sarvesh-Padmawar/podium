import { motion } from 'motion/react';

export default function Card({ children, className = '', as: Element = 'section' }) {
  return (
    <motion.div
      whileHover={{ y: -2, borderColor: 'var(--color-ink)' }}
      transition={{ duration: 0.15, ease: 'easeOut' }}
      className=""
    >
      <Element className={`rounded-[10px] border-[1.5px] border-ink bg-paper ${className}`}>
        {children}
      </Element>
    </motion.div>
  );
}
