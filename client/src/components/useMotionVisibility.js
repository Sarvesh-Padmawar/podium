import { useEffect, useState } from 'react';

export default function useMotionVisibility(ref) {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    let intersectsViewport = true;
    const updateVisibility = () => {
      setVisible(document.visibilityState === 'visible' && intersectsViewport);
    };
    const observer = typeof IntersectionObserver === 'undefined'
      ? null
      : new IntersectionObserver(([entry]) => {
        intersectsViewport = entry.isIntersecting;
        updateVisibility();
      });

    if (ref.current) observer?.observe(ref.current);
    document.addEventListener('visibilitychange', updateVisibility);
    updateVisibility();

    return () => {
      observer?.disconnect();
      document.removeEventListener('visibilitychange', updateVisibility);
    };
  }, [ref]);

  return visible;
}
