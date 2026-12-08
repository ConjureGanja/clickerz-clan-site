import { Link } from "react-router-dom";

/* --------------------------------------------------------------------------
   Footer — the sign-off on every page.

   Links are grouped by what people come for ("Play together", "Tools",
   "Find us") so the footer doubles as a sitemap for anyone who scrolled
   past the nav. It also carries the Jagex disclaimer every fan site should.

   Analogy: the footer is the Grand Exchange clerk at the end of the trip —
   one stop where you can get to anywhere you need.
   -------------------------------------------------------------------------- */

const SITE_LINKS = {
  discord: "https://discord.gg/4hkMf6kvsS",
  // TODO(clan): replace the placeholder handles below with real accounts.
  twitter: "https://x.com/YOUR_HANDLE",
  reddit: "https://reddit.com/",
};

const GROUPS = [
  {
    title: "Play together",
    links: [
      { to: "/events", label: "Events" },
      { to: "/bingo", label: "Clan bingo" },
      { to: "/leaderboards", label: "Leaderboards" },
      { to: "/stats", label: "Clan stats" },
    ],
  },
  {
    title: "Tools",
    links: [
      { to: "/poh-planner", label: "POH planner" },
      { to: "/guides", label: "Guides" },
      { to: "/clicking-game", label: "Our Soundcloud" },
    ],
  },
  {
    title: "Find us",
    links: [
      { href: SITE_LINKS.discord, label: "Discord" },
      { href: SITE_LINKS.twitter, label: "Twitter" },
      { href: SITE_LINKS.reddit, label: "Reddit" },
    ],
  },
];

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <div className="footer-brand">
          <img src="/logo-112.webp" alt="" width="56" height="67" loading="lazy" />
          <div>
            <div className="footer-logo">
              Clickerz<span>.cc</span>
            </div>
            <p className="footer-motto">Click together. Grow together.</p>
          </div>
        </div>

        <div className="footer-groups">
          {GROUPS.map((group) => (
            <nav key={group.title} className="footer-group" aria-label={group.title}>
              <h2 className="footer-group__title">{group.title}</h2>
              <ul>
                {group.links.map((link) => (
                  <li key={link.label}>
                    {link.to ? (
                      <Link to={link.to}>{link.label}</Link>
                    ) : (
                      <a href={link.href} target="_blank" rel="noreferrer">
                        {link.label}
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
      </div>

      <div className="container footer-base">
        <p>
          © 2026 Clickerz clan. A fan community, not affiliated with Jagex. Old School RuneScape is a trademark of
          Jagex Ltd.
        </p>
        {/* Plain anchor to the top of the page; scroll-behavior handles the glide. */}
        <a href="#top" className="footer-top">
          Back to top
        </a>
      </div>
    </footer>
  );
}
