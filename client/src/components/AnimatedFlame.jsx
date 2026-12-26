import { useRef } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import useMotionVisibility from './useMotionVisibility.js';

export default function AnimatedFlame({ streak, celebrationKey = 0, className = '' }) {
  const ref = useRef(null);
  const reduceMotion = useReducedMotion();
  const visible = useMotionVisibility(ref);
  const active = streak > 0;
  const level = streak >= 30 ? 'gold' : streak >= 7 ? 'warm' : 'small';
  const colors = !active
    ? { outer: '#D8D0C0', middle: '#E8DFCF', inner: '#F5F0E6' }
    : level === 'gold'
      ? { outer: '#C68B24', middle: '#E5AA43', inner: '#F4D989' }
      : { outer: '#B8472C', middle: '#D4833F', inner: '#EAD18B' };
  const animate = active && visible && !reduceMotion;

  return (
    <svg
      ref={ref}
      aria-hidden="true"
      className={`h-[clamp(2rem,4.5vh,2.65rem)] w-[clamp(2rem,4.5vh,2.65rem)] shrink-0 overflow-visible ${className}`}
      fill="none"
      viewBox="0 0 40 44"
    >
      <motion.path
        animate={animate
          ? { scale: level === 'small' ? [0.94, 0.97, 0.94] : [1, 1.055, 0.99, 1], rotate: [0, 1, -0.8, 0], y: [0, -0.3, 0] }
          : { scale: 1, rotate: 0, y: 0 }}
        d="M21 2c-1.2 6-7.1 9.2-7 15.1-2.9-1.8-4.4-4.5-4.5-7.4C5.1 14 2.9 20.2 3.7 27c.9 8 7 13.3 16.2 13.3 9.4 0 16.1-6 16.1-15.1 0-7.4-4-14.1-9.3-20.1.1 5.2-1.4 8.7-4.9 11.8C23.4 10 23 6.2 21 2Z"
        fill={colors.outer}
        initial={false}
        style={{ transformBox: 'fill-box', transformOrigin: 'center bottom' }}
        transition={animate ? {
          duration: level === 'small' ? 2.8 : 2.1,
          ease: 'easeInOut',
          repeat: Infinity,
        } : { duration: 0.2 }}
      />
      {active && (
        <motion.path
          animate={animate
            ? { scale: [1, 1.035, 0.99, 1], rotate: [0, -0.8, 0.7, 0] }
            : { scale: 1, rotate: 0 }}
          d="M20 14c-.6 4-4.7 6.1-4.9 10.3-1.7-1.1-2.3-2.8-2.4-4.3-2.1 2.5-3.2 5.5-2.7 8.4.6 4 3.8 6.7 8 6.7 4.8 0 8-3.1 8-7.6 0-3.7-2-7.1-5.3-10.8-.1 2.8-1.3 4.7-3.4 6.1C22 19.5 21.9 16.4 20 14Z"
          fill={colors.middle}
          initial={false}
          style={{ transformBox: 'fill-box', transformOrigin: 'center bottom' }}
          transition={animate ? {
            delay: 0.08,
            duration: level === 'small' ? 2.4 : 1.8,
            ease: 'easeInOut',
            repeat: Infinity,
          } : { duration: 0.2 }}
        />
      )}
      {active && (
        <motion.path
          animate={animate ? { scale: [1, 1.04, 1], y: [0, -0.25, 0] } : { scale: 1, y: 0 }}
          d="M19.7 25.1c-1.4 1.4-2.2 2.7-2.1 4.2.1 1.7 1.2 2.7 2.8 2.7 1.7 0 2.8-1.2 2.8-2.9 0-1.4-.8-2.8-2.2-4.3-.1 1.2-.6 1.9-1.3 2.4.4-.8.4-1.5 0-2.1Z"
          fill={colors.inner}
          initial={false}
          style={{ transformBox: 'fill-box', transformOrigin: 'center bottom' }}
          transition={animate ? {
            delay: 0.16,
            duration: level === 'small' ? 2.1 : 1.55,
            ease: 'easeInOut',
            repeat: Infinity,
          } : { duration: 0.2 }}
        />
      )}
      {level === 'gold' && animate && (
        <>
          <motion.circle
            animate={{ opacity: [0, 0.85, 0], y: [0, -5] }}
            cx="5"
            cy="19"
            fill="#DDA847"
            key={`left-ember-${celebrationKey}`}
            r="1.2"
            transition={{ duration: 2.4, repeat: Infinity, delay: 0.2, ease: 'easeInOut' }}
          />
          <motion.circle
            animate={{ opacity: [0, 0.75, 0], y: [0, -4] }}
            cx="35"
            cy="25"
            fill="#DDA847"
            key={`right-ember-${celebrationKey}`}
            r="1"
            transition={{ duration: 2.8, repeat: Infinity, delay: 1.1, ease: 'easeInOut' }}
          />
        </>
      )}
      {celebrationKey > 0 && animate && (
        <motion.g
          animate={{ opacity: [0, 1, 0], y: [1, -5, -9], scale: [0.7, 1, 0.75] }}
          key={`streak-celebration-${celebrationKey}`}
          transition={{ duration: 0.9, ease: 'easeOut' }}
        >
          <circle cx="8" cy="17" r="1.1" fill={colors.inner} />
          <circle cx="31" cy="12" r="1" fill={colors.inner} />
          <circle cx="34" cy="31" r="0.8" fill={colors.inner} />
        </motion.g>
      )}
    </svg>
  );
}
