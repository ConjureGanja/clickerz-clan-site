import { TONE_COLORS } from "../utils/colors";

/* --------------------------------------------------------------------------
   SectionBadge — a small "map marker" label above a page title.

   It used to be an ALL-CAPS pill. Now it's sentence case with a tiny pixel
   cursor in front (drawn by .section-badge::before in base.css), tinted by
   tone. Only the colour is passed inline, as a CSS variable, so the look
   itself lives in CSS where it belongs.

   Analogy: the little location name that pops up when you enter a new area.
   Example: <SectionBadge tone="gold">Clan event</SectionBadge>
   -------------------------------------------------------------------------- */

export { TONE_COLORS };

export default function SectionBadge({ children, tone = "sky" }) {
  const color = TONE_COLORS[tone] ?? TONE_COLORS.sky;
  return (
    <span className="section-badge" style={{ "--badge-color": color }}>
      {children}
    </span>
  );
}
