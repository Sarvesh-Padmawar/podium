import { useCallback, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import Prep from './Prep.jsx';
import Practice from './Practice.jsx';

export default function Home() {
  const [session, setSession] = useState(null);
  const returnToTopicSelection = useCallback(() => setSession(null), []);

  return (
    <AnimatePresence initial={false}>
      {session ? (
        <motion.div
          animate={{ opacity: 1, y: 0 }}
          className="dashboard-home-screen"
          exit={{ opacity: 0, y: -5 }}
          initial={{ opacity: 0, y: 6 }}
          key="practice-screen"
          transition={{ duration: 0.24, ease: 'easeOut' }}
        >
          <Practice
            key={`${session.track}-${session.topicSource}-${session.topic.id}`}
            onBack={returnToTopicSelection}
            session={session}
          />
        </motion.div>
      ) : (
        <motion.div
          animate={{ opacity: 1, y: 0 }}
          className="dashboard-home-screen"
          exit={{ opacity: 0, y: 5 }}
          initial={{ opacity: 0, y: -6 }}
          key="prep-screen"
          transition={{ duration: 0.24, ease: 'easeOut' }}
        >
          <Prep onStart={setSession} />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
