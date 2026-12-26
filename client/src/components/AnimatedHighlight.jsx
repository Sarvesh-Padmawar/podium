import { motion } from 'motion/react';

export default function AnimatedHighlight({ children, className = '', animationKey, delay = 0.42 }) {
  return (
    <span className={`marker-highlight relative -mx-[2px] inline-block align-baseline px-[2px] leading-[inherit] ${className}`}>
      <motion.span
        aria-hidden="true"
        className="absolute inset-x-0 top-[0.11em] bottom-[0.1em] -z-0 origin-left bg-marker"
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        key={animationKey}
        transition={{ delay, duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
      />
      <span className="relative z-10">{children}</span>
    </span>
  );
}
