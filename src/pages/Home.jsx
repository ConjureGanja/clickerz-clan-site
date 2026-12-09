import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { formatGained, fetchCompetitionWinners, fetchGroupCompetitions } from "../utils/wom";
import { cachedFetch } from "../utils/apiCache";
import SpineSection from "../components/SpineSection";
import useCountUp from "../hooks/useCountUp";
import useReducedMotion from "../hooks/useReducedMotion";

const TTL_DISCORD = 60 * 1000;
const TTL_WOM_STATS = 5 * 60 * 1000;

async function fetchJsonOk(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url} ${res.status}`);
  return res.json();
}

const WOM_GROUP_ID = 21596;
const DISCORD_GUILD_ID = "1466655968438779997";

const SITE_LINKS = {
  discord: "https://discord.gg/4hkMf6kvsS",
  join: "https://discord.gg/4hkMf6kvsS",
  wom: `https://wiseoldman.net/groups/${WOM_GROUP_ID}`,
};

const WEEKLY_EVENTS = {
  sotw: {
    enabled: true,
    prize: "5,000,000 GP (1st place)",
    notes: "Weekly payout is 5M GP to 1st place only. Track via Wise Old Man; screenshots can be requested as backup.",
    title: "SOTW — Weekly Rotation",
    subtitle: "Current SOTW updates automatically from Wise Old Man.",
    startDate: null,
    endDate: null,
    ctaLabel: "View SOTW Details",
    ctaHref: SITE_LINKS.discord,
  },
  botw: {
    enabled: true,
    prize: "5,000,000 GP (1st place)",
    notes: "Weekly payout is 5M GP to 1st place only. Screenshots or Wise Old Man tracking required.",
    title: "BOTW — Weekly Rotation",
    subtitle: "Current BOTW updates automatically from Wise Old Man.",
    startDate: null,
    endDate: null,
    ctaLabel: "View BOTW Details",
    ctaHref: SITE_LINKS.discord,
  },
};

const WOM_SKILLS = new Set([
  "overall", "attack", "defence", "strength", "hitpoints", "ranged",
  "prayer", "magic", "cooking", "woodcutting", "fletching", "fishing",
  "firemaking", "crafting", "smithing", "mining", "herblore", "agility",
  "thieving", "slayer", "farming", "runecrafting", "hunter", "construction",
]);

function formatMetricName(metric) {
  return String(metric || "")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function hiscoreRows(entries, formatValue) {
  if (!Array.isArray(entries)) return [];
  return entries.map((entry, index) => ({
    rank: index + 1,
    name: entry?.player?.displayName || "Unknown",
    value: formatValue(entry),
  }));
}

function formatCompDate(isoString) {
  if (!isoString) return null;
  const date = new Date(isoString);
  if (isNaN(date.getTime())) return null;
  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
    hour12: true,
  });
}

/* ==========================================================================
   HERO
   --------------------------------------------------------------------------
   The first screen. Its one big "moment": the headline types itself in
   line by line, then a pixel cursor glides in and clicks the end of it —
   the same cross marker the rest of the site uses pops where it clicks.
   After that the page is calm, and everything else only moves when you do.
   ========================================================================== */

/* The clan emblem on the right of the hero.
   - Tilts in 3D toward your mouse (desktop + fine pointer only, and never
     with reduced motion), so the logo feels like it's watching you.
   - It's a real button: clicking it squishes it and pops a "+1", because
     every click on this site already adds to your Clickerz score (see
     ClickingGameWidget). The emblem just makes that score visible here.
   Analogy: poking the pet that follows you around — it reacts every time. */
function HeroEmblem() {
  const wrapRef = useRef(null);
  const reduce = useReducedMotion();
  const [pops, setPops] = useState([]);

  useEffect(() => {
    const node = wrapRef.current;
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (!node || reduce || !finePointer) return undefined;

    let frame = 0;
    /* requestAnimationFrame throttles pointermove (which can fire 100+ times a
       second) down to one style update per screen refresh. */
    const handleMove = (event) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const x = event.clientX / window.innerWidth - 0.5; // -0.5 … 0.5
        const y = event.clientY / window.innerHeight - 0.5;
        node.style.setProperty("--tilt-y", `${(x * 18).toFixed(2)}deg`);
        node.style.setProperty("--tilt-x", `${(y * -14).toFixed(2)}deg`);
      });
    };

    window.addEventListener("pointermove", handleMove, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", handleMove);
    };
  }, [reduce]);

  const handleClick = () => {
    const id = Date.now() + Math.random();
    // Random sideways drift so rapid clicks fan out instead of stacking.
    const drift = Math.round((Math.random() - 0.5) * 80);
    setPops((current) => [...current.slice(-5), { id, drift }]);
    window.setTimeout(() => setPops((current) => current.filter((pop) => pop.id !== id)), 900);
  };

  return (
    <div className="emblem" ref={wrapRef}>
      <button type="button" className="emblem__button" onClick={handleClick}>
        <span className="visually-hidden">Click the clan emblem. Every click adds to your Clickerz score.</span>
        <span className="emblem__ring" aria-hidden="true" />
        {/* 560px WebP (≈90 KB) replaces the 5.8 MB PNG. width/height stop layout shift. */}
        <img
          src="/logo-560.webp"
          alt=""
          width="560"
          height="668"
          className="emblem__img"
          fetchPriority="high"
        />
      </button>
      <span className="emblem__pops" aria-hidden="true">
        {pops.map((pop) => (
          <span key={pop.id} className="emblem__pop" style={{ "--drift": `${pop.drift}px` }}>
            +1
          </span>
        ))}
      </span>
    </div>
  );
}

function HeroSection({ discordOnline, womMemberCount }) {
  // Numbers roll up when they arrive from the APIs (see hooks/useCountUp.js).
  const members = useCountUp(womMemberCount);
  const online = useCountUp(discordOnline);

  return (
    <section className="home-hero" aria-labelledby="hero-title">
      <div className="home-hero__field" aria-hidden="true" />

      <div className="home-hero__inner">
        <div className="home-hero__copy">
          <h1 id="hero-title" className="home-hero__title">
            {/* Each line is revealed left-to-right in pixel steps (home.css). */}
            <span className="home-hero__line home-hero__line--one">Click together.</span>
            <span className="home-hero__line home-hero__line--two">
              Grow together.
              {/* Decorative intro cursor: glides in and "clicks" the headline. */}
              <span className="home-hero__cursor" aria-hidden="true" />
            </span>
          </h1>

          <p className="home-hero__lede">
            An Old School RuneScape clan where the only thing toxic is our blowpipe specs. No ego, no drama, just
            gains.
          </p>

          <div className="home-hero__actions">
            <a href="#join" className="button button--join">
              Join the clan
            </a>
            <a href="#values" className="button button--secondary">
              See what we&apos;re about
            </a>
          </div>
        </div>

        <HeroEmblem />
      </div>

      {/* A <dl> because these are label → value pairs. Screen readers announce
          them as "Clan members, 142" instead of a bare number. */}
      <dl className="home-hero__stats">
        <div className="hero-stat">
          <dt>Clan members</dt>
          <dd>{members ?? "—"}</dd>
        </div>
        <div className="hero-stat hero-stat--live">
          <dt>
            <span className="live-dot" aria-hidden="true" />
            Online in Discord
          </dt>
          <dd>{online ?? "—"}</dd>
        </div>
        <div className="hero-stat">
          <dt>Tolerance for toxicity</dt>
          <dd>0</dd>
        </div>
        <div className="hero-stat">
          <dt>Founded</dt>
          <dd>2026</dd>
        </div>
      </dl>
    </section>
  );
}

/* ==========================================================================
   VALUES — four things the clan stands for.
   A plain list of "tiles" (no boxes around each one): the icon sits in a
   notched square, and hops when you hover the item, so it reacts to you
   without every card shouting at once.
   ========================================================================== */
function ValuesSection() {
  const values = [
    {
      icon: "🛡️",
      title: "Zero toxicity",
      desc: "We don't do 'sit kid.' Trash talk stays in PvP worlds. In our clan, everyone eats.",
      tone: "teal",
    },
    {
      icon: "🤝",
      title: "Actually helpful",
      desc: "Ask a 'noob question' and get a real answer, not a 'just Google it.' We all started at Tutorial Island.",
      tone: "gold",
    },
    {
      icon: "🎯",
      title: "All playstyles",
      desc: "Ironman? PvMer? Skiller? Bankstander? We don't care what you click, just that you click with us.",
      tone: "gold",
    },
    {
      icon: "🏆",
      title: "Growth mindset",
      desc: "Whether you're going for your first fire cape or speed-running the Inferno, we celebrate every W.",
      tone: "teal",
    },
  ];

  return (
    <SpineSection
      id="values"
      spine="Values"
      title="What we're about"
      intro="Think of us as the clan hall where everyone's welcome at the table."
    >
      <ul className="values-list">
        {values.map((value) => (
          <li key={value.title} className={`value value--${value.tone}`}>
            <span className="value__icon notched" aria-hidden="true">
              {value.icon}
            </span>
            <div>
              <h3 className="value__title">{value.title}</h3>
              <p className="value__desc">{value.desc}</p>
            </div>
          </li>
        ))}
      </ul>
    </SpineSection>
  );
}

/* ==========================================================================
   RULES — "Our 6 laws". These really are a numbered list (the clan refers
   to them by number), so they get big gold numerals in an <ol>.
   ========================================================================== */
function RulesSection() {
  const rules = [
    { emoji: "💬", text: "Be kind in CC and Discord. Banter is fine, punching down isn't." },
    { emoji: "🚫", text: "No slurs, no hate speech, no exceptions. We don't care if you're joking." },
    {
      emoji: "🆘",
      text: "Help when you can. Everyone's learning something. That level 40 might be your next raid buddy.",
    },
    { emoji: "🎭", text: "No scamming, no luring, no sketchy stuff. We play the game, not each other." },
    { emoji: "📢", text: "If someone's being toxic, speak up or report it. We've got your back." },
    { emoji: "🎉", text: "Celebrate others' achievements. A 99 is a 99, even if it's Cooking." },
  ];

  return (
    <SpineSection
      id="rules"
      spine="The code"
      tone="gold"
      className="spine-section--alt"
      title="Our 6 laws"
      intro="Simple rules. No 400-page terms of service."
    >
      <ol className="laws">
        {rules.map((rule, index) => (
          <li key={rule.text} className="law">
            <span className="law__number" aria-hidden="true">
              {index + 1}
            </span>
            <p className="law__text">
              <span className="law__emoji" aria-hidden="true">
                {rule.emoji}
              </span>
              {rule.text}
            </p>
          </li>
        ))}
      </ol>
    </SpineSection>
  );
}

/* ==========================================================================
   EVENTS — Skill of the Week / Boss of the Week, live from Wise Old Man.
   ========================================================================== */
function PreviousWinnersRow({ sotwWinners, botwWinners }) {
  if (!sotwWinners && !botwWinners) return null;
  const medals = ["🥇", "🥈", "🥉"];

  const renderMini = (winners, isSkill) => {
    if (!winners) return null;
    const top3 = (Array.isArray(winners.participations) ? winners.participations : []).slice(0, 3);
    const comp = winners.comp;
    return (
      <div className={`winner-card ${isSkill ? "winner-card--sky" : "winner-card--gold"}`}>
        <div className="winner-card__header">
          <span className="winner-card__icon" aria-hidden="true">
            {isSkill ? "🎒" : "🐉"}
          </span>
          <div>
            <div className="winner-card__type">{isSkill ? "Skill of the week" : "Boss of the week"}</div>
            <div className="winner-card__metric">{formatMetricName(comp?.metric)}</div>
          </div>
          <span className="event-status event-status--finished">Finished</span>
        </div>
        <ol className="podium-list">
          {top3.map((p, i) => (
            <li key={p.player?.displayName ?? i} className="podium-entry">
              <span className="podium-medal" aria-hidden="true">
                {medals[i]}
              </span>
              <span className="podium-player">{p.player?.displayName ?? "—"}</span>
              <span className="podium-gained">{formatGained(p.progress?.gained, isSkill)}</span>
            </li>
          ))}
          {top3.length === 0 && <li className="podium-empty">No data yet.</li>}
        </ol>
      </div>
    );
  };

  return (
    <div className="winners-block">
      <h3 className="winners-block__title">Last week&apos;s champions</h3>
      <div className="winners-grid">
        {renderMini(sotwWinners, true)}
        {renderMini(botwWinners, false)}
      </div>
    </div>
  );
}

/* Picks the most relevant competition: live first, then upcoming, then the
   most recently finished. Unchanged from the previous version. */
function getPreferredCompetition(womComps, predicate) {
  const statusPriority = { ongoing: 0, upcoming: 1 };

  return womComps
    .filter(predicate)
    .sort((a, b) => {
      const priorityA = statusPriority[a.status] ?? 2;
      const priorityB = statusPriority[b.status] ?? 2;
      const statusDiff = priorityA - priorityB;

      if (statusDiff !== 0) return statusDiff;

      if (priorityA === 2) {
        const timestampA = new Date(a.endsAt ?? a.startsAt ?? 0).getTime();
        const timestampB = new Date(b.endsAt ?? b.startsAt ?? 0).getTime();
        return (Number.isFinite(timestampB) ? timestampB : 0) - (Number.isFinite(timestampA) ? timestampA : 0);
      }

      const timestampA = a.startsAt ? new Date(a.startsAt).getTime() : Infinity;
      const timestampB = b.startsAt ? new Date(b.startsAt).getTime() : Infinity;

      return (
        (Number.isFinite(timestampA) ? timestampA : Infinity) - (Number.isFinite(timestampB) ? timestampB : Infinity)
      );
    })[0];
}

function buildEventCard(kind, comp) {
  const isSkill = kind === "sotw";
  const fallback = WEEKLY_EVENTS[kind];
  const base = {
    key: kind,
    kind,
    icon: isSkill ? "🎒" : "🐉",
    tone: isSkill ? "teal" : "gold",
    label: isSkill ? "Skill of the week" : "Boss of the week",
    prize: fallback.prize,
    notes: fallback.notes,
  };

  if (comp) {
    const metric = formatMetricName(comp.metric);
    return {
      ...base,
      title: comp.title || `${kind.toUpperCase()}: ${metric}`,
      subtitle: isSkill
        ? `${comp.participantCount ?? 0} participants competing for the most ${metric} XP this week.`
        : `${comp.participantCount ?? 0} participants competing for the highest ${metric} kill count this week.`,
      startDate: formatCompDate(comp.startsAt),
      endDate: formatCompDate(comp.endsAt),
      ctaLabel: "View on Wise Old Man",
      ctaHref: `https://wiseoldman.net/competitions/${comp.id}`,
      status: comp.status,
    };
  }

  if (!fallback.enabled) return null;
  return {
    ...base,
    title: fallback.title,
    subtitle: fallback.subtitle,
    startDate: fallback.startDate,
    endDate: fallback.endDate,
    ctaLabel: fallback.ctaLabel,
    ctaHref: fallback.ctaHref,
    status: null,
  };
}

const STATUS_LABEL = { ongoing: "Live now", upcoming: "Starting soon", finished: "Finished" };

function EventsSection({ womComps, sotwWinners, botwWinners }) {
  const sotwComp = getPreferredCompetition(womComps, (c) => WOM_SKILLS.has(c.metric));
  const botwComp = getPreferredCompetition(womComps, (c) => !WOM_SKILLS.has(c.metric));
  const cards = [buildEventCard("sotw", sotwComp), buildEventCard("botw", botwComp)].filter(Boolean);

  return (
    <SpineSection
      id="events"
      spine="Events"
      title="Skill and boss of the week"
      intro="Compete with your fellow Clickerz for glory and GP. Check Discord for details and to submit your scores."
      aside={<p className="reset-note">Events reset every Monday at 8 PM EST.</p>}
    >
      <div className="events-grid">
        {cards.length > 0 ? (
          cards.map((event) => (
            <article key={event.key} className={`event-panel event-panel--${event.tone} notched`}>
              <header className="event-panel__head">
                <span className="event-panel__icon" aria-hidden="true">
                  {event.icon}
                </span>
                <span className="event-panel__kind">{event.label}</span>
                {event.status && (
                  <span className={`event-status event-status--${event.status}`}>
                    {STATUS_LABEL[event.status] ?? event.status}
                  </span>
                )}
              </header>

              <h3 className="event-panel__title">{event.title}</h3>
              <p className="event-panel__subtitle">{event.subtitle}</p>

              {/* The prize is the hook, so it's the biggest thing in the panel. */}
              <p className="event-panel__prize">
                <span className="visually-hidden">Prize: </span>
                {event.prize}
              </p>

              <dl className="event-panel__meta">
                <div>
                  <dt>Starts</dt>
                  <dd>{event.startDate ?? "TBD"}</dd>
                </div>
                <div>
                  <dt>Ends</dt>
                  <dd>{event.endDate ?? "TBD"}</dd>
                </div>
              </dl>

              <p className="event-panel__notes">{event.notes}</p>

              <a href={event.ctaHref} target="_blank" rel="noreferrer" className="button button--secondary">
                {event.ctaLabel}
              </a>
            </article>
          ))
        ) : (
          <div className="empty-state">
            No weekly events are running right now. They fill in automatically from{" "}
            <a href={SITE_LINKS.wom} target="_blank" rel="noreferrer">
              Wise Old Man
            </a>{" "}
            when a competition starts.
          </div>
        )}
      </div>

      <PreviousWinnersRow sotwWinners={sotwWinners} botwWinners={botwWinners} />
    </SpineSection>
  );
}

/* ==========================================================================
   LEADERBOARD — top clickers by total level / boss EHB.
   The two tabs are a proper ARIA tablist (arrow keys move between them) and
   a gold "slider" block glides under the active tab, so switching boards
   visibly moves something instead of just recolouring a button.
   ========================================================================== */
const TOP_N = 10;
const WOM_HISCORES_PAGE_SIZE = 100;
const MAX_HISCORE_PAGES = 20;

const LEADERBOARD_TABS = [
  { id: "skills", label: "Total level", icon: "⚔️" },
  { id: "bosses", label: "Boss EHB", icon: "🐉" },
];

function LeaderboardSection({ leaderboard }) {
  const [activeTab, setActiveTab] = useState("skills");
  const [showAll, setShowAll] = useState(false);
  const tabRefs = useRef([]);
  const { data, loading, error } = leaderboard;
  const allEntries = activeTab === "skills" ? data.skills : data.bosses;
  const entries = showAll ? allEntries : allEntries.slice(0, TOP_N);
  const canToggle = allEntries.length > TOP_N;
  const activeIndex = LEADERBOARD_TABS.findIndex((tab) => tab.id === activeTab);

  const selectTab = (index) => {
    setActiveTab(LEADERBOARD_TABS[index].id);
    setShowAll(false);
  };

  /* Keyboard pattern for tabs (WAI-ARIA): Left/Right arrows move between
     tabs and select them; only the active tab is in the Tab order. */
  const handleTabKey = (event) => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    const step = event.key === "ArrowRight" ? 1 : -1;
    const next = (activeIndex + step + LEADERBOARD_TABS.length) % LEADERBOARD_TABS.length;
    selectTab(next);
    tabRefs.current[next]?.focus();
  };

  return (
    <SpineSection
      id="leaderboards"
      spine="Hiscores"
      tone="gold"
      className="spine-section--alt"
      title="Top clickers"
      intro="Our finest Clickerz, live from Wise Old Man. The full boards have deeper progress spotlights."
    >
      <div className="board">
        <div
          className="board-tabs"
          role="tablist"
          aria-label="Leaderboard type"
          style={{ "--active": activeIndex, "--count": LEADERBOARD_TABS.length }}
        >
          <span className="board-tabs__slider" aria-hidden="true" />
          {LEADERBOARD_TABS.map((tab, index) => (
            <button
              key={tab.id}
              ref={(node) => {
                tabRefs.current[index] = node;
              }}
              type="button"
              role="tab"
              id={`board-tab-${tab.id}`}
              aria-selected={activeTab === tab.id}
              aria-controls="board-panel"
              tabIndex={activeTab === tab.id ? 0 : -1}
              className="board-tab"
              onClick={() => selectTab(index)}
              onKeyDown={handleTabKey}
            >
              <span aria-hidden="true">{tab.icon}</span> {tab.label}
            </button>
          ))}
        </div>

        <div
          id="board-panel"
          role="tabpanel"
          aria-labelledby={`board-tab-${activeTab}`}
          className="leaderboard-card board-panel"
          /* key forces a fresh mount on tab switch so the rows replay their
             quick cascade — the visible "the board changed" signal. */
          key={activeTab}
        >
          {loading ? (
            <div className="leaderboard-loading">Loading from Wise Old Man…</div>
          ) : entries.length === 0 ? (
            <div className="leaderboard-loading">
              {error
                ? "Couldn't reach Wise Old Man. Try again in a few minutes."
                : "No data yet. Add members to the Wise Old Man group to fill this board."}
            </div>
          ) : (
            <ol className="board-rows">
              {entries.map((player, index) => (
                <li
                  key={`${activeTab}-${player.name}`}
                  className={`board-row ${player.rank <= 3 ? `board-row--top board-row--rank-${player.rank}` : ""}`}
                  style={{ "--i": Math.min(index, 12) }}
                >
                  <span className="board-row__rank">{player.rank}</span>
                  <span className="board-row__name">{player.name}</span>
                  <span className="board-row__value">{player.value}</span>
                </li>
              ))}
            </ol>
          )}
        </div>

        <div className="board-footer">
          <p className="leaderboard-note">
            {error ? (
              "Couldn't reach Wise Old Man, so this data may be out of date."
            ) : (
              <>
                Live data from{" "}
                <a href={SITE_LINKS.wom} target="_blank" rel="noreferrer">
                  Wise Old Man group #{WOM_GROUP_ID}
                </a>
              </>
            )}
          </p>
          <div className="board-footer__actions">
            {canToggle && (
              <button
                type="button"
                className="button button--secondary"
                aria-expanded={showAll}
                aria-controls="board-panel"
                onClick={() => setShowAll((prev) => !prev)}
              >
                {showAll ? "Show top 10" : `Show all ${allEntries.length}`}
              </button>
            )}
            <Link to="/leaderboards" className="button button--secondary">
              Open full leaderboards
            </Link>
          </div>
        </div>
      </div>
    </SpineSection>
  );
}

/* ==========================================================================
   DISCORD — where the clan actually hangs out, plus the live giveaway.
   ========================================================================== */
function DiscordSection({ discordOnline }) {
  return (
    <SpineSection
      id="discord"
      spine="Discord"
      tone="purple"
      title="Come hang out"
      intro="Our Discord is where the magic happens. Events, giveaways and good vibes, all in one place."
    >
      <div className="hangout">
        <div className="hangout__status">
          <p className="hangout__online">
            <span className="live-dot" aria-hidden="true" />
            {discordOnline !== null ? (
              <>
                <strong>{discordOnline}</strong> members online right now
              </>
            ) : (
              "Active now"
            )}
          </p>
          <a href={SITE_LINKS.discord} target="_blank" rel="noreferrer" className="button button--discord">
            Join Discord and enter the giveaway
          </a>
        </div>

        {/* The giveaway is a "loot drop": gold notched panel with a gift that
            wobbles once when you hover it. */}
        <aside className="loot notched" aria-labelledby="giveaway-title">
          <span className="loot__icon" aria-hidden="true">
            🎁
          </span>
          <div>
            <h3 id="giveaway-title" className="loot__title">
              Giveaway live now
            </h3>
            <p className="loot__text">
              We run regular giveaways as a thank-you to everyone in the clan. There&apos;s one running now: head
              to <strong>#giveaways</strong> in Discord to sign up. The winner is picked from everyone who entered.
            </p>
          </div>
        </aside>
      </div>
    </SpineSection>
  );
}

/* ==========================================================================
   JOIN — the finale. Biggest type on the page after the hero, and the gold
   "loot" button. Two short checklists: what you need, and who we're after.
   ========================================================================== */
function JoinSection() {
  const requirements = ["Any combat level", "Join our Discord", "Be respectful", "Have fun"];
  const recruitingFor = [
    "Recruiters who can welcome and onboard new members",
    "PvM-focused players for raids and group bossing",
    "Clan helpers and leadership support: assistants, managers, moderators",
    "Members who want to keep the clan efficient, active and fun",
  ];

  return (
    <section id="join" className="join" aria-labelledby="join-title">
      <div className="join__field" aria-hidden="true" />
      <div className="container join__inner">
        <h2 id="join-title" className="join__title">
          Ready to click?
        </h2>
        <p className="join__lede">
          No application fee. No 2,000 total level requirement. Just be a decent human who likes clicking things.
        </p>

        <div className="join__lists">
          <div>
            <h3 className="join__list-title">What you need</h3>
            <ul className="checklist">
              {requirements.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="join__list-title">We&apos;re recruiting</h3>
            <ul className="checklist checklist--gold">
              {recruitingFor.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        </div>

        <a href={SITE_LINKS.join} target="_blank" rel="noreferrer" className="button button--join join__cta">
          Join Clickerz on Discord
        </a>
      </div>
    </section>
  );
}


export default function Home() {
  const [discordOnline, setDiscordOnline] = useState(null);
  const [womMemberCount, setWomMemberCount] = useState(null);
  const [leaderboard, setLeaderboard] = useState({
    data: { skills: [], bosses: [] },
    loading: true,
    error: false,
  });
  const [womComps, setWomComps] = useState([]);
  const [sotwWinners, setSotwWinners] = useState(null);
  const [botwWinners, setBotwWinners] = useState(null);

  // Discord widget
  useEffect(() => {
    let active = true;
    cachedFetch(`discord:widget:${DISCORD_GUILD_ID}`, TTL_DISCORD, () =>
      fetchJsonOk(`https://discord.com/api/guilds/${DISCORD_GUILD_ID}/widget.json`),
    )
      .then((d) => {
        if (active) setDiscordOnline(Number.isFinite(Number(d?.presence_count)) ? Number(d.presence_count) : null);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // WOM stats
  useEffect(() => {
    let active = true;
    const loadHiscoresPage = (metric, limit, offset = 0) => cachedFetch(
      `wom:hiscores:${WOM_GROUP_ID}:${metric}:${limit}:${offset}`,
      TTL_WOM_STATS,
      () =>
        fetchJsonOk(
          `https://api.wiseoldman.net/v2/groups/${WOM_GROUP_ID}/hiscores?metric=${metric}&limit=${limit}&offset=${offset}`,
        ),
    );

    const loadAllHiscoresPages = async (metric) => {
      const pages = [];
      let offset = 0;

      for (let pageIndex = 0; pageIndex < MAX_HISCORE_PAGES; pageIndex += 1) {
        const page = await loadHiscoresPage(metric, WOM_HISCORES_PAGE_SIZE, offset).catch((error) => {
          if (pages.length > 0) {
            return [];
          }
          throw error;
        });

        if (!Array.isArray(page) || page.length === 0) {
          return pages;
        }

        pages.push(...page);

        if (page.length < WOM_HISCORES_PAGE_SIZE) {
          return pages;
        }

        offset += WOM_HISCORES_PAGE_SIZE;
      }

      return pages;
    };

    const loadLeaderboardMetric = (metric, memberCount) => {
      if (memberCount == null) {
        return loadAllHiscoresPages(metric);
      }

      const entryCount = Math.max(memberCount ?? 0, TOP_N);
      if (entryCount <= TOP_N) {
        return loadHiscoresPage(metric, TOP_N);
      }
      if (entryCount <= WOM_HISCORES_PAGE_SIZE) {
        return loadHiscoresPage(metric, entryCount);
      }

      const pageOffsets = Array.from(
        { length: Math.min(MAX_HISCORE_PAGES, Math.ceil(entryCount / WOM_HISCORES_PAGE_SIZE)) },
        (_, pageIndex) => pageIndex * WOM_HISCORES_PAGE_SIZE,
      );

      return Promise.all(
        pageOffsets.map((offset) => loadHiscoresPage(metric, WOM_HISCORES_PAGE_SIZE, offset)),
      ).then((pages) => pages.flat());
    };

    const loadLeaderboard = (memberCount) => Promise.allSettled([
      loadLeaderboardMetric("overall", memberCount),
      loadLeaderboardMetric("ehb", memberCount),
    ]).then(([skillsResult, bossesResult]) => {
      const skills = skillsResult.status === "fulfilled"
        ? hiscoreRows(skillsResult.value, (entry) => (entry?.data?.level ?? 0).toLocaleString())
        : [];
      const bosses = bossesResult.status === "fulfilled"
        ? hiscoreRows(bossesResult.value, (entry) => `${Math.round(entry?.data?.value ?? 0).toLocaleString()} EHB`)
        : [];
      if (!active) return;
      setLeaderboard({ data: { skills, bosses }, loading: false, error: false });
    });

    cachedFetch(`wom:group:${WOM_GROUP_ID}`, TTL_WOM_STATS, () =>
      fetchJsonOk(`https://api.wiseoldman.net/v2/groups/${WOM_GROUP_ID}`),
    )
      .then((g) => {
        if (!active) return null;
        const memberCount = Number(g?.memberCount);
        setWomMemberCount(Number.isFinite(memberCount) ? memberCount : null);
        return loadLeaderboard(Number.isFinite(memberCount) ? memberCount : null);
      })
      .catch(() => {
        if (active) return loadLeaderboard();
        return null;
      });

    fetchGroupCompetitions()
      .then(comps => {
        if (!active || !Array.isArray(comps)) return;
        setWomComps(comps);

        const finished = comps
          .filter(c => c.status === "finished")
          .sort((a, b) => new Date(b.endsAt ?? b.startsAt ?? 0).getTime() - new Date(a.endsAt ?? a.startsAt ?? 0).getTime());
        const lastSotw = finished.find(c => WOM_SKILLS.has(c.metric));
        const lastBotw = finished.find(c => !WOM_SKILLS.has(c.metric));

        if (lastSotw) fetchCompetitionWinners(lastSotw).then((value) => { if (active) setSotwWinners(value); });
        if (lastBotw) fetchCompetitionWinners(lastBotw).then((value) => { if (active) setBotwWinners(value); });
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  return (
    <>
      <HeroSection discordOnline={discordOnline} womMemberCount={womMemberCount} />
      <ValuesSection />
      <RulesSection />
      <EventsSection womComps={womComps} sotwWinners={sotwWinners} botwWinners={botwWinners} />
      <LeaderboardSection leaderboard={leaderboard} />
      <DiscordSection discordOnline={discordOnline} />
      <JoinSection />
    </>
  );
}
