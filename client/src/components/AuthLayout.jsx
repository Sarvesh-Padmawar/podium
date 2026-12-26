import { AnimatePresence, motion } from 'motion/react';
import { useLocation, useOutlet } from 'react-router-dom';
import AnimatedHighlight from './AnimatedHighlight.jsx';
import './AuthLayout.css';

const waveformBars = [12, 21, 15, 28, 18, 34, 20, 29, 14, 24, 16, 31, 12];

const lineVariants = {
  hidden: { opacity: 0, y: 18 },
  visible: { opacity: 1, y: 0 },
};

export default function AuthLayout() {
  const location = useLocation();
  const outlet = useOutlet();

  return (
    <main className="auth-layout">
      <aside className="auth-brand-panel" aria-label="Oratrum">
        <div className="auth-wordmark">Oratrum</div>

        <div className="auth-brand-copy">
          <p className="auth-editorial-label">The art of speaking</p>
          <motion.h1
            className="auth-brand-headline"
            initial="hidden"
            animate="visible"
            variants={{
              hidden: {},
              visible: {
                transition: { delayChildren: 0.08, staggerChildren: 0.16 },
              },
            }}
          >
            <motion.span variants={lineVariants}>Great speakers</motion.span>
            <motion.span variants={lineVariants}>aren&apos;t born.</motion.span>
            <motion.span variants={lineVariants}>
              They&apos;re <AnimatedHighlight delay={0.9}>built.</AnimatedHighlight>
            </motion.span>
          </motion.h1>
          <p className="auth-supporting-copy">
            One question. A few minutes. A little more confidence every day.
          </p>
          <div className="auth-waveform" aria-hidden="true">
            {waveformBars.map((height, index) => (
              <span
                key={index}
                style={{ '--bar-height': `${height}px`, animationDelay: `${index * 75}ms` }}
              />
            ))}
          </div>
        </div>

        <p className="auth-brand-footer">Think. Speak. Improve.</p>
      </aside>

      <section className="auth-main" aria-label="Account access">
        <div className="auth-main-inner">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={location.pathname}
              className="auth-form-stage"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.3, ease: 'easeOut' }}
            >
              {outlet}
            </motion.div>
          </AnimatePresence>
        </div>
      </section>
    </main>
  );
}
