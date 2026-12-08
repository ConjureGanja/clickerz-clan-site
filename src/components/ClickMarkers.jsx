import { useEffect, useRef } from "react";

/* --------------------------------------------------------------------------
   ClickMarkers — the site answers every click with a little cross.

   Every OSRS player knows the feeling: you click, and a cross spins down
   where you clicked. Yellow means "walk here", red means "you clicked on
   something". We borrow that *idea* (drawn from scratch in CSS, no game
   assets) so the whole site reacts to the visitor:

   - click empty space        → yellow cross
   - click a link/button/tab  → red cross

   How it works / why it's fast:
   - One pointerdown listener on window, passive, for the whole site.
   - Markers are plain DOM nodes appended to a fixed layer — no React state,
     so a click never triggers a re-render of the page.
   - Each marker deletes itself when its CSS animation ends, and we never
     keep more than MAX_MARKERS around (spam-clicking can't pile them up).
   - Skipped entirely when the visitor prefers reduced motion (checked at
     click time, so changing the OS setting applies immediately).

   Analogy: it's the game's click feedback — confirmation that your input
   "landed" before anything else happens.
   -------------------------------------------------------------------------- */

const MAX_MARKERS = 12;
const INTERACTIVE = "a, button, input, select, textarea, label, summary, [role='button'], [role='tab'], iframe";

export default function ClickMarkers() {
  const layerRef = useRef(null);

  useEffect(() => {
    const layer = layerRef.current;
    if (!layer) return undefined;
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

    const handlePointerDown = (event) => {
      if (motionQuery.matches) return;
      // Ignore right/middle clicks — only the primary "action" click counts.
      if (event.button !== 0) return;

      const target = event.target instanceof Element ? event.target : null;
      const isInteractive = Boolean(target?.closest(INTERACTIVE));

      const marker = document.createElement("span");
      marker.className = isInteractive ? "click-marker click-marker--red" : "click-marker";
      marker.style.left = `${event.clientX}px`;
      marker.style.top = `${event.clientY}px`;
      marker.addEventListener("animationend", () => marker.remove(), { once: true });

      layer.appendChild(marker);
      while (layer.childElementCount > MAX_MARKERS) {
        layer.firstElementChild?.remove();
      }
    };

    window.addEventListener("pointerdown", handlePointerDown, { passive: true });
    return () => window.removeEventListener("pointerdown", handlePointerDown);
  }, []);

  // aria-hidden: purely visual feedback, screen readers should ignore it.
  return <div ref={layerRef} className="click-layer" aria-hidden="true" />;
}
