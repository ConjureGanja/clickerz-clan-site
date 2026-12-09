import { useEffect, useRef, useState } from "react";

/* --------------------------------------------------------------------------
   SpineSection — a page section with a vertical "spine" heading.

   On wide screens each Home section has its name set sideways in the left
   gutter, in huge outlined pixel type, like the title on the spine of a book
   on a shelf. It's sticky, so it rides alongside you while you read that
   section, and it fills in with teal while the section is on screen — a
   "you are here" marker that changes as you scroll.
   On phones there's no gutter to spare, so the spine sits horizontally
   above the heading instead (see .spine-section in home.css).

   Accessibility: the spine is decorative (aria-hidden). The real <h2> title
   below it carries the meaning for screen readers and the document outline.

   Analogy: the quest journal — the chapter name stays pinned at the side
   while you read the steps, and the one you're on is highlighted.

   Example:
     <SpineSection id="rules" spine="The code" title="Our 6 laws" intro="…">
       …section content…
     </SpineSection>
   -------------------------------------------------------------------------- */

export default function SpineSection({ id, spine, title, intro, tone = "teal", className = "", children, aside }) {
  const sectionRef = useRef(null);
  const [current, setCurrent] = useState(false);

  /* IntersectionObserver tells us when the section's middle band crosses the
     viewport — cheaper than listening to every scroll event.
     Trimming 40% off the top and bottom = only the middle 20% of the screen counts,
     so exactly one section is "current" at a time while scrolling. */
  useEffect(() => {
    const node = sectionRef.current;
    if (!node || !("IntersectionObserver" in window)) return undefined;

    let observer = null;
    /* The margins are worked out in pixels from the window height. Percentages
       in rootMargin aren't reliable for top/bottom (the spec resolves them
       against the root's *width*), so on a wide, short screen "-40%" could
       swallow the whole viewport. A resize rebuilds the observer.
       Example: 900px tall → -360px top and bottom → a 180px band in the middle. */
    const build = () => {
      observer?.disconnect();
      const band = Math.round(window.innerHeight * 0.4);
      observer = new IntersectionObserver(([entry]) => setCurrent(entry.isIntersecting), {
        rootMargin: `-${band}px 0px -${band}px 0px`,
      });
      observer.observe(node);
    };

    build();
    window.addEventListener("resize", build, { passive: true });
    return () => {
      window.removeEventListener("resize", build);
      observer?.disconnect();
    };
  }, []);

  const headingId = `${id}-title`;

  return (
    <section
      id={id}
      ref={sectionRef}
      aria-labelledby={headingId}
      className={`spine-section spine-section--${tone} ${current ? "is-current" : ""} ${className}`.trim()}
    >
      <div className="spine-section__inner">
        <div className="spine" aria-hidden="true">
          <span className="spine__text">{spine}</span>
        </div>

        <div className="spine-section__body">
          <header className="spine-section__header">
            <h2 id={headingId} className="section-title">
              {title}
            </h2>
            {intro && <p className="section-subtitle">{intro}</p>}
            {aside}
          </header>
          {children}
        </div>
      </div>
    </section>
  );
}
