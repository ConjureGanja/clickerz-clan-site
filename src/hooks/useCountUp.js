import { useEffect, useRef, useState } from "react";
import useReducedMotion from "./useReducedMotion";

/* --------------------------------------------------------------------------
   useCountUp — animates a number from its previous value to a new one.

   Used for the live hero stats (members, online now). The numbers arrive
   from Wise Old Man / Discord a moment after the page loads; rolling them up
   turns "the data showed up" into a visible event instead of a silent swap.

   - requestAnimationFrame keeps it in sync with the screen refresh (smooth,
     and it pauses automatically in background tabs).
   - easeOutCubic: starts fast, slows near the end, like an XP drop landing.
   - Reduced motion: jumps straight to the final number.

   Analogy: the XP counter in the top right ticking up after a kill.
   Example: const shown = useCountUp(142); // 0 → 142 over ~0.9s
   -------------------------------------------------------------------------- */

const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

export default function useCountUp(target, duration = 900) {
  const reduce = useReducedMotion();
  const [value, setValue] = useState(0);
  const fromRef = useRef(0);

  useEffect(() => {
    if (target == null || !Number.isFinite(target) || reduce) return undefined;

    const from = fromRef.current;
    const start = performance.now();
    let frame = 0;

    const tick = (now) => {
      const progress = Math.min(1, (now - start) / duration);
      const next = Math.round(from + (target - from) * easeOutCubic(progress));
      setValue(next);
      if (progress < 1) {
        frame = requestAnimationFrame(tick);
      } else {
        fromRef.current = target;
      }
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, duration, reduce]);

  if (target == null || !Number.isFinite(target)) return null;
  // With reduced motion we never animate, so just show the real number.
  return reduce ? target : value;
}
