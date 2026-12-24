import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

/**
 * Eases a value from 0 to 1 whenever `key` changes, so charts can grow in.
 * Jumps straight to 1 when the user prefers reduced motion.
 */
export function useRise(key: string, duration = 650): number {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let frame = 0;
    let cancelled = false;

    void AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (cancelled) return;
      if (reduce) {
        setProgress(1);
        return;
      }
      const start = Date.now();
      const tick = () => {
        const t = Math.min(1, (Date.now() - start) / duration);
        setProgress(1 - Math.pow(1 - t, 3));
        if (t < 1 && !cancelled) frame = requestAnimationFrame(tick);
      };
      setProgress(0);
      frame = requestAnimationFrame(tick);
    });

    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
    };
  }, [key, duration]);

  return progress;
}
