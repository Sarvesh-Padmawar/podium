import { useRef } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import useMotionVisibility from './useMotionVisibility.js';

function Cube({ fill, stroke, highlight }) {
  return (
    <>
      <path d="M20 3 37 12.5 20 22 3 12.5 20 3Z" fill={fill} stroke={stroke} strokeLinejoin="round" />
      <path d="M3 12.5 20 22v19L3 31.5v-19Z" fill={fill} stroke={stroke} strokeLinejoin="round" />
      <path d="M37 12.5 20 22v19l17-9.5v-19Z" fill={fill} stroke={stroke} strokeLinejoin="round" />
      <path d="m8 12.5 12-6.8 12 6.8-12 6.7-12-6.7Z" fill={highlight} opacity=".58" />
      <path d="M7 15v13l10 5.6" fill="none" stroke={highlight} strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.3" />
    </>
  );
}

export default function AnimatedIceCube({ freezesHeld, eventType, eventKey = 0 }) {
  const ref = useRef(null);
  const reduceMotion = useReducedMotion();
  const visible = useMotionVisibility(ref);
  const active = freezesHeld > 0;
  const animate = active && visible && !reduceMotion;
  const colors = active
    ? { fill: '#C9E0E3', stroke: '#7BA8B2', highlight: '#F9FFFF' }
    : { fill: '#F5F0E6', stroke: '#BEB9AF', highlight: '#D8D0C0' };

  return (
    <svg
      ref={ref}
      aria-hidden="true"
      className="h-9 w-9 shrink-0 overflow-visible"
      fill="none"
      viewBox="0 0 42 44"
    >
      <motion.g
        animate={animate ? { y: [0, -2, 0] } : { y: 0 }}
        transition={animate ? { duration: 4.2, ease: 'easeInOut', repeat: Infinity } : { duration: 0.2 }}
      >
        <Cube {...colors} />
        {freezesHeld > 1 && (
          <g opacity=".68" transform="translate(21 18) scale(.46)">
            <Cube {...colors} />
          </g>
        )}
        {active && (
          <motion.path
            animate={animate ? { opacity: [0.2, 0.75, 0.2], pathLength: [0.35, 0.85, 0.35] } : { opacity: 0.45, pathLength: 0.55 }}
            d="m11 11 9-5 9 5"
            stroke={colors.highlight}
            strokeLinecap="round"
            strokeWidth="1.4"
            transition={animate ? { duration: 3.8, ease: 'easeInOut', repeat: Infinity, delay: 0.7 } : { duration: 0.2 }}
          />
        )}
        {eventType && eventKey > 0 && visible && !reduceMotion && (
          <motion.path
            animate={eventType === 'earned'
              ? { opacity: [0, 1, 0], scale: [0.7, 1.1, 1], pathLength: [0, 1, 0.4] }
              : { opacity: [0.9, 0, 0], scale: [1, 0.95, 0.9], x: [0, 1, -1] }}
            d={eventType === 'earned'
              ? 'M20 1v-2M5 8 3.5 6.5M35 8l1.5-1.5M4 33l-2 1M36 33l2 1'
              : 'M19 23 16 29l4 2-2 5'}
            fill="none"
            key={`freeze-${eventKey}`}
            stroke={eventType === 'earned' ? '#90BBC4' : '#7BA8B2'}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.3"
            style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
            transition={{ duration: eventType === 'earned' ? 0.8 : 0.7, ease: 'easeOut' }}
          />
        )}
      </motion.g>
      {active && animate && (
        <>
          <motion.path
            animate={{ opacity: [0, 0.8, 0], scale: [0.7, 1, 0.7] }}
            d="M4 5 4.8 6.7 6.5 7.5 4.8 8.3 4 10 3.2 8.3 1.5 7.5 3.2 6.7 4 5Z"
            fill="#E9F4F5"
            style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
            transition={{ duration: 3.6, repeat: Infinity, ease: 'easeInOut', delay: 0.8 }}
          />
          <motion.path
            animate={{ opacity: [0, 0.7, 0], scale: [0.75, 1, 0.75] }}
            d="m39 26 .6 1.3 1.4.6-1.4.6-.6 1.4-.6-1.4-1.4-.6 1.4-.6.6-1.3Z"
            fill="#E9F4F5"
            style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
            transition={{ duration: 4.1, repeat: Infinity, ease: 'easeInOut', delay: 2 }}
          />
        </>
      )}
    </svg>
  );
}
