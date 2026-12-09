/* --------------------------------------------------------------------------
   scrollBehavior — "smooth" normally, "auto" (instant jump) when the visitor
   has asked their OS to reduce motion.

   The CSS reduced-motion switch in fx.css only covers scrolling the browser
   does by itself (e.g. clicking a plain #anchor). Code that calls
   scrollIntoView({ behavior: "smooth" }) overrides CSS, so every scroll call
   in JS should ask this helper instead.

   Analogy: the teleport vs. walking toggle — same destination, the visitor
   picks whether they watch the journey.
   Example: el.scrollIntoView({ behavior: scrollBehavior() });
   -------------------------------------------------------------------------- */
export function scrollBehavior() {
  if (typeof window === "undefined" || !window.matchMedia) return "auto";
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
}
