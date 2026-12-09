import { useSyncExternalStore } from "react";

/* --------------------------------------------------------------------------
   useReducedMotion — true when the visitor's OS asks for less motion.

   Some people get motion sickness or headaches from animation, and set
   "Reduce motion" in Windows / macOS / iOS / Android. Every animation on this
   site checks this first and either skips or simplifies itself.

   useSyncExternalStore subscribes to the media query, so if someone flips the
   setting while the page is open, the site reacts immediately.

   Analogy: it's the "Hide roofs" toggle — the player picked a preference in
   their settings, and the game respects it everywhere without asking again.
   Example: const reduce = useReducedMotion(); if (reduce) return finalValue;
   -------------------------------------------------------------------------- */

const QUERY = "(prefers-reduced-motion: reduce)";

function subscribe(callback) {
  const mql = window.matchMedia(QUERY);
  mql.addEventListener("change", callback);
  return () => mql.removeEventListener("change", callback);
}

const getSnapshot = () => window.matchMedia(QUERY).matches;
const getServerSnapshot = () => false;

export default function useReducedMotion() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
