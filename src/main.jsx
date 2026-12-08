import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";

/* Style layers, imported in cascade order (later files can build on earlier ones):
   1. tokens  — colours, fonts, sizes (the "bank" every other file withdraws from)
   2. base    — reset, typography, focus, buttons, shared section/hero scaffolding
   3. chrome  — nav bar + footer
   4. index   — shared components and sub-page styles (events, leaderboards, widget…)
   5. home    — the landing page sections
   6. fx      — site-wide click markers + the reduced-motion switch (last, so it wins)
   Analogy: like getting dressed — base layer first, armour on top, cape last. */
import "./styles/tokens.css";
import "./styles/base.css";
import "./styles/chrome.css";
import "./index.css";
import "./styles/home.css";
import "./styles/fx.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
