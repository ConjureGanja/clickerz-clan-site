import { useEffect, useRef, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { scrollBehavior } from "../utils/scroll";

/* --------------------------------------------------------------------------
   NavBar — the fixed top bar on every page.

   What changed in the redesign:
   1. "Join us" moved out of the link list into its own gold-edged button, so
      the single most important action is always one click away.
   2. The active page gets a pixel "you are here" bar under it, and hovering a
      link draws the bar in 4 chunky steps (see .nav-link::after in chrome.css).
   3. The mobile menu is now a full-height panel with proper keyboard support:
      Escape closes it, focus moves into it when it opens and back to the
      toggle when it closes, and the page behind can't scroll.

   Analogy: think of the nav like the OSRS minimap orbs — always in the same
   corner, always showing where you are, and the important one (Join) glows.
   -------------------------------------------------------------------------- */

const NAV_LINKS = [
  { to: "/", label: "Home", exact: true },
  { to: "/events", label: "Events" },
  { to: "/bingo", label: "Bingo" },
  { to: "/leaderboards", label: "Leaderboards" },
  { to: "/clicking-game", label: "Our Soundcloud" },
  { to: "/guides", label: "Guides" },
  { to: "/poh-planner", label: "POH Planner" },
  { to: "/stats", label: "Clan Stats" },
];

const JOIN_HREF = "/#join";

export default function NavBar() {
  const [scrolled, setScrolled] = useState(() => window.scrollY > 24);
  const location = useLocation();

  /* The menu remembers which URL it was opened on. If the route changes
     (user tapped a link), the keys no longer match and the menu is closed —
     no extra effect needed to "reset" it.
     Example: open menu on "/", tap "Events" → key is now "/events" → closed. */
  const locationKey = `${location.pathname}${location.hash}`;
  const [openKey, setOpenKey] = useState(null);
  const mobileOpen = openKey === locationKey;

  const toggleRef = useRef(null);
  const menuRef = useRef(null);

  // Solid background once the user scrolls, transparent over the home hero.
  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  /* Mobile menu accessibility:
     - focus the first link when the panel opens (so keyboard/screen-reader
       users land inside it),
     - Escape closes it and returns focus to the hamburger button,
     - Tab is trapped inside the panel while it's open,
     - body scroll is locked while it's open.
     Analogy: like opening the bank interface — you can't walk around behind
     it, and Esc puts you right back where you were. */
  useEffect(() => {
    if (!mobileOpen) return undefined;

    const firstLink = menuRef.current?.querySelector("a");
    firstLink?.focus();

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        setOpenKey(null);
        toggleRef.current?.focus();
        return;
      }

      /* Focus trap: while the panel covers the page, Tab and Shift+Tab cycle
         through the close button and the menu links only, so keyboard focus
         can't wander onto hidden controls behind the panel.
         Example: Tab on "Join the clan" (last) wraps to the close button. */
      if (event.key !== "Tab") return;
      const focusables = [toggleRef.current, ...(menuRef.current?.querySelectorAll("a") ?? [])].filter(Boolean);
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const inside = focusables.includes(document.activeElement);

      if (event.shiftKey && (document.activeElement === first || !inside)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !inside)) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);

    /* If the window widens past the mobile breakpoint (1180px, see chrome.css)
       while the menu is open, CSS hides the panel, but the scroll lock would
       stay on. Closing the menu releases it.
       Example: rotating a tablet to landscape with the menu open. */
    const desktopQuery = window.matchMedia("(min-width: 1181px)");
    const onBreakpoint = (event) => {
      if (event.matches) setOpenKey(null);
    };
    desktopQuery.addEventListener("change", onBreakpoint);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
      desktopQuery.removeEventListener("change", onBreakpoint);
    };
  }, [mobileOpen]);

  // "/#join" on the home page: scroll in place instead of re-routing.
  const handleAnchorClick = (event, to) => {
    if (to.startsWith("/#") && location.pathname === "/") {
      event.preventDefault();
      document.getElementById(to.substring(2))?.scrollIntoView({ behavior: scrollBehavior() });
    }
    setOpenKey(null);
  };

  const linkClass = ({ isActive }) => (isActive ? "nav-link nav-link--active" : "nav-link");

  return (
    <header
      className={[
        "site-nav",
        scrolled || mobileOpen ? "site-nav--scrolled" : "",
        mobileOpen ? "site-nav--menu-open" : "",
      ].join(" ").trim()}
    >
      <div className="nav-inner">
        <NavLink to="/" className="logo" aria-label="Clickerz.cc home">
          {/* 112px WebP (9 KB) instead of the 5.8 MB original PNG. */}
          <img src="/logo-112.webp" alt="" width="40" height="48" className="nav-logo-img" />
          <span className="nav-logo-text">
            Clickerz<span>.cc</span>
          </span>
        </NavLink>

        <nav className="nav-links desktop-only" aria-label="Primary">
          {NAV_LINKS.map((link) => (
            <NavLink key={link.to} to={link.to} className={linkClass} end={link.exact}>
              {link.label}
            </NavLink>
          ))}
        </nav>

        <NavLink
          to={JOIN_HREF}
          className="button button--primary nav-cta desktop-only"
          onClick={(event) => handleAnchorClick(event, JOIN_HREF)}
        >
          Join us
        </NavLink>

        <button
          ref={toggleRef}
          className="mobile-menu-button mobile-only"
          type="button"
          onClick={() => setOpenKey((current) => (current === locationKey ? null : locationKey))}
          aria-expanded={mobileOpen}
          aria-controls="mobile-menu"
        >
          <span className="visually-hidden">{mobileOpen ? "Close menu" : "Open menu"}</span>
          <span className={mobileOpen ? "bar bar--top-open" : "bar"} aria-hidden="true" />
          <span className={mobileOpen ? "bar bar--middle-open" : "bar"} aria-hidden="true" />
          <span className={mobileOpen ? "bar bar--bottom-open" : "bar"} aria-hidden="true" />
        </button>
      </div>

      {mobileOpen && (
        <nav id="mobile-menu" ref={menuRef} className="mobile-menu mobile-only" aria-label="Mobile">
          {NAV_LINKS.map((link, index) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.exact}
              className={({ isActive }) => (isActive ? "mobile-menu-link mobile-menu-link--active" : "mobile-menu-link")}
              /* --i staggers each link's entrance by 35ms (see chrome.css). */
              style={{ "--i": index }}
              onClick={(event) => handleAnchorClick(event, link.to)}
            >
              {link.label}
            </NavLink>
          ))}
          <NavLink
            to={JOIN_HREF}
            className="button button--join mobile-menu-join"
            style={{ "--i": NAV_LINKS.length }}
            onClick={(event) => handleAnchorClick(event, JOIN_HREF)}
          >
            Join the clan
          </NavLink>
        </nav>
      )}
    </header>
  );
}
