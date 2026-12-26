import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';

export default function AnimatedNumber({
  value,
  fromValue = 0,
  duration = 800,
  className = '',
  decimals = 0,
}) {
  const reduceMotion = useReducedMotion();
  const [shown, setShown] = useState(reduceMotion ? value : fromValue);
  const displayedValue = useRef(reduceMotion ? value : fromValue);
  const hasAnimated = useRef(false);

  useEffect(() => {
    if (reduceMotion) {
      setShown(value);
      displayedValue.current = value;
      hasAnimated.current = true;
      return undefined;
    }

    let frameId;
    const started = performance.now();
    const startValue = hasAnimated.current ? displayedValue.current : fromValue;
    hasAnimated.current = true;
    function tick(now) {
      const progress = Math.min((now - started) / duration, 1);
      const eased = 1 - (1 - progress) ** 3;
      const nextValue = startValue + (value - startValue) * eased;
      displayedValue.current = nextValue;
      setShown(nextValue);
      if (progress < 1) frameId = requestAnimationFrame(tick);
    }
    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [value, fromValue, duration, reduceMotion]);

  return <span className={className}>{shown.toFixed(decimals)}</span>;
}
