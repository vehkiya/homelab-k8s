/**
 * Casa Modular Tatami — Bespoke Home Assistant Web Component Dashboard
 * Zero-PII reusable ES module. All entity IDs & room bindings are supplied via Lovelace config.
 * Register as resource /local/tatami-dashboard.js and mount as a `panel: true` view card:
 *   type: custom:tatami-home-dashboard
 */

const FONT_STYLESHEET_ID = 'tatami-home-fonts';
const FONT_STYLESHEET_URL =
  'https://fonts.googleapis.com/css2?family=Hanken+Grotesk:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap';

function ensureFontsLoaded() {
  if (typeof document === 'undefined') return;
  if (!document.getElementById(FONT_STYLESHEET_ID)) {
    const link = document.createElement('link');
    link.id = FONT_STYLESHEET_ID;
    link.rel = 'stylesheet';
    link.href = FONT_STYLESHEET_URL;
    document.head.appendChild(link);
  }
}

function esc(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function fmtNum(val, decimals = 1) {
  const n = Number(val);
  if (!Number.isFinite(n)) return '—';
  return decimals === 0 ? String(Math.round(n)) : n.toFixed(decimals);
}

function fmtValUnit(valStr, unit = '') {
  if (!unit) return valStr;
  if (unit.startsWith('%') || unit.startsWith('°')) return `${valStr}${unit}`;
  return `${valStr} ${unit}`;
}

function fmtLabel(str) {
  return String(str ?? '')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function fmtDurationSec(sec) {
  const s = Math.max(0, Math.ceil(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  const pad = (x) => String(x).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(r)}` : `${pad(m)}:${pad(r)}`;
}

function fmtRelativeTime(iso) {
  if (!iso) return '';
  const diff = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

function parseTimerRemainingSec(stateObj) {
  if (!stateObj || stateObj.state !== 'active') return 0;
  if (stateObj.attributes?.finishes_at) {
    return Math.max(0, (new Date(stateObj.attributes.finishes_at).getTime() - Date.now()) / 1000);
  }
  const rem = stateObj.attributes?.remaining || '0:00:00';
  const parts = String(rem).split(':').map(Number);
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return 0;
}

function parseDurationToSec(dur) {
  if (!dur) return 300;
  const parts = String(dur).split(':').map(Number);
  if (parts.length === 3) return Math.max(1, parts[0] * 3600 + parts[1] * 60 + parts[2]);
  if (parts.length === 2) return Math.max(1, parts[0] * 60 + parts[1]);
  return Math.max(1, Number(dur) || 300);
}

const WEATHER_LABELS = {
  'clear-night': 'Clear Night',
  cloudy: 'Cloudy',
  fog: 'Fog',
  hail: 'Hail',
  lightning: 'Storm',
  'lightning-rainy': 'Thunderstorm',
  partlycloudy: 'Partly Cloudy',
  pouring: 'Heavy Rain',
  rainy: 'Rain',
  snowy: 'Snow',
  'snowy-rainy': 'Sleet',
  sunny: 'Clear',
  windy: 'Windy',
  'windy-variant': 'Windy',
  exceptional: 'Alert',
};

const STYLES = `
  :host {
    display: block;
    width: 100%;
    min-height: 100%;
    box-sizing: border-box;
    --font-ui: 'Hanken Grotesk', system-ui, -apple-system, sans-serif;
    --font-mono: 'JetBrains Mono', ui-monospace, SFMono-Regular, monospace;

    /* Sumi Charcoal Dark (default) */
    --bg: #151412;
    --surface: #201D19;
    --surface-2: #1B1916;
    --surface-hover: #27231E;
    --surface-lit: linear-gradient(180deg, #28221A 0%, #201D19 100%);
    --surface-cool: #1A2127;
    --surface-cool-chip: #22303B;
    --border: #302B24;
    --border-subtle: #26221C;
    --border-lit: #6F562C;
    --border-cool: #314759;
    --ink: #EDE8DF;
    --ink-2: #ABA293;
    --ink-3: #9B9284;
    --gold: #E5A84B;
    --gold-bar: #E5A84B;
    --gold-dim: rgba(229, 168, 75, 0.16);
    --gold-soft: rgba(229, 168, 75, 0.11);
    --btn-ink: #151412;
    --indigo: #6EA4CC;
    --ac-kicker: #86B2D4;
    --indigo-muted: #92B6D1;
    --indigo-text: #CBE1F2;
    --btn-ink-cool: #0E1419;
    --moss: #6E9B7B;
    --moss-soft: rgba(110, 155, 123, 0.16);
    --vermilion: #D9534F;
    --vermilion-bg: rgba(217, 83, 79, 0.14);
    --vermilion-border: rgba(217, 83, 79, 0.56);
    --vermilion-text: #F6C6C4;
    --amber: #DF9E46;
    --amber-bg: rgba(223, 158, 70, 0.14);
    --amber-border: rgba(223, 158, 70, 0.48);
    --amber-text: #F5D5A6;
    --scrim: rgba(10, 9, 8, 0.72);
    --sheet-shadow: 0 -10px 36px rgba(0, 0, 0, 0.55);
    --ease-out-expo: cubic-bezier(0.22, 1, 0.36, 1);
    --radius: 4px;
    --radius-sm: 2px;
  }

  :host([data-theme="light"]) {
    --bg: #F3EFE7;
    --surface: #FAF7F2;
    --surface-2: #ECE7DD;
    --surface-hover: #E6E0D4;
    --surface-lit: linear-gradient(180deg, #FBF4E5 0%, #FAF7F2 100%);
    --surface-cool: #EDF3F7;
    --surface-cool-chip: #DDE9F2;
    --border: #D5CEC1;
    --border-subtle: #E3DDD2;
    --border-lit: #B87B1D;
    --border-cool: #88AFC9;
    --ink: #1C1A17;
    --ink-2: #595248;
    --ink-3: #635B50;
    --gold: #8C580B;
    --gold-bar: #B87B1D;
    --gold-dim: rgba(184, 123, 29, 0.14);
    --gold-soft: rgba(184, 123, 29, 0.09);
    --btn-ink: #FAF7F2;
    --indigo: #2F6891;
    --ac-kicker: #285B80;
    --indigo-muted: #355E7C;
    --indigo-text: #1E4968;
    --btn-ink-cool: #FAF7F2;
    --moss: #3B734E;
    --moss-soft: rgba(59, 115, 78, 0.12);
    --vermilion: #C03935;
    --vermilion-bg: rgba(192, 57, 53, 0.10);
    --vermilion-border: rgba(192, 57, 53, 0.48);
    --vermilion-text: #8B221F;
    --amber: #B26C17;
    --amber-bg: rgba(178, 108, 23, 0.10);
    --amber-border: rgba(178, 108, 23, 0.44);
    --amber-text: #7D4A0E;
    --scrim: rgba(28, 26, 23, 0.42);
    --sheet-shadow: 0 -10px 32px rgba(28, 26, 23, 0.18);
  }

  *, *::before, *::after {
    box-sizing: border-box;
    -webkit-tap-highlight-color: transparent;
  }

  ::selection {
    background: var(--gold-dim);
    color: var(--ink);
  }

  ::-webkit-scrollbar { width: 6px; height: 6px; }
  ::-webkit-scrollbar-track { background: transparent; }
  ::-webkit-scrollbar-thumb { background: var(--border); border-radius: 2px; }

  button {
    font: inherit;
    color: inherit;
    background: none;
    border: none;
    cursor: pointer;
    padding: 0;
  }

  button:focus-visible, [tabindex]:focus-visible {
    outline: 2px solid var(--gold);
    outline-offset: 2px;
  }

  .mono {
    font-family: var(--font-mono);
    font-variant-numeric: tabular-nums;
  }

  /* =========================================================
     ADAPTIVE APP SHELL (Phone-first -> 3-Region Desktop Grid)
     ========================================================= */
  .app {
    min-height: 100dvh;
    width: 100%;
    background: var(--bg);
    color: var(--ink);
    font-family: var(--font-ui);
    display: flex;
    flex-direction: column;
  }

  .layout {
    width: 100%;
    max-width: 1440px;
    margin: 0 auto;
    padding: calc(16px + env(safe-area-inset-top, 0px)) 14px 18px;
    display: flex;
    flex-direction: column;
    gap: 12px;
    flex: 1;
  }

  .rail-col { display: none; }
  .ops-col { display: none; }
  .main-col {
    display: flex;
    flex-direction: column;
    gap: 12px;
    min-width: 0;
  }
  .region-stack {
    display: flex;
    flex-direction: column;
    gap: 12px;
    min-width: 0;
  }
  .region-stack:empty { display: none; }
  .mobile-below-fold {
    margin-top: 84px;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  /* Top Mobile Apartment Pulse Bar */
  .pulse-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 8px 10px;
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: var(--radius);
  }

  .pulse-left {
    display: flex;
    align-items: center;
    gap: 7px;
    font-size: 13px;
    color: var(--ink);
    min-width: 0;
    white-space: nowrap;
  }

  .pulse-dot {
    width: 7px;
    height: 7px;
    border-radius: 1px;
    background: var(--moss);
    flex: 0 0 auto;
  }
  .pulse-dot.lit { background: var(--gold); }
  .pulse-dot.alert { background: var(--vermilion); }

  .pulse-right {
    display: flex;
    align-items: center;
    gap: 7px;
    font-size: 12px;
    color: var(--ink-2);
    flex: 0 0 auto;
    white-space: nowrap;
  }

  .theme-btn {
    width: 26px;
    height: 26px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border: 1px solid var(--border);
    border-radius: var(--radius-sm);
    color: var(--ink-2);
    background: var(--surface-2);
    transition: border-color 140ms ease, color 140ms ease;
  }
  .theme-btn:hover { border-color: var(--gold); color: var(--ink); }

  /* Conditional Exception Alert Bars */
  .alerts-stack {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .alerts-stack:empty { display: none; }

  .alert-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 9px 12px;
    border-radius: var(--radius);
    font-size: 13px;
    border: 1px solid var(--vermilion-border);
    background: var(--vermilion-bg);
    color: var(--vermilion-text);
  }
  .alert-row.warn {
    border-color: var(--amber-border);
    background: var(--amber-bg);
    color: var(--amber-text);
  }
  .alert-row.clickable { cursor: pointer; }

  .alert-main {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
    flex: 1;
  }
  .alert-text {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .alert-right {
    display: flex;
    align-items: center;
    gap: 8px;
    flex: 0 0 auto;
    font-size: 12px;
  }

  .mini-action {
    padding: 3px 8px;
    border-radius: var(--radius-sm);
    border: 1px solid currentColor;
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    opacity: 0.9;
    transition: opacity 120ms ease, transform 90ms ease;
  }
  .mini-action:hover { opacity: 1; }
  .mini-action:active { transform: scale(0.96); }

  /* =========================================================
     HERO TATAMI BAND (Asymmetric 1.35fr / 1fr Proportional)
     ========================================================= */
  .hero-band {
    display: grid;
    grid-template-columns: 1.32fr 1fr;
    gap: 8px;
  }
  .hero-band.single {
    grid-template-columns: 1fr;
  }

  .tatami-card {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: var(--radius);
    padding: 14px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    min-width: 0;
  }
  .tatami-card.lit {
    border-color: var(--border-lit);
    background: var(--surface-lit);
  }
  .tatami-card.quiet {
    background: var(--surface-2);
    border-color: var(--border-subtle);
  }
  .tatami-card.cool {
    background: var(--surface-cool);
    border-color: var(--border-cool);
  }
  .tatami-card.cool .meta-foot {
    border-top-color: var(--border-cool);
    color: var(--indigo-muted);
  }
  .ac-details {
    color: var(--indigo-muted);
    font-size: 11.5px;
    font-weight: 500;
  }
  .status-focal {
    font-size: 28px;
    font-weight: 500;
    letter-spacing: -0.025em;
    line-height: 1.08;
    margin: 10px 0 4px;
    color: var(--ink);
  }
  .status-focal.open { color: var(--vermilion-text); }
  .status-focal.ok { color: var(--moss); }
  .status-focal.cool { color: var(--indigo-text); }

  .room-head-row {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 8px;
  }

  .room-title {
    margin: 0;
    font-size: 25px;
    font-weight: 600;
    letter-spacing: -0.025em;
    line-height: 1.08;
    color: var(--ink);
  }

  .hero-temp {
    display: inline-flex;
    align-items: flex-start;
    font-size: 46px;
    font-weight: 500;
    letter-spacing: -0.04em;
    line-height: 1;
    color: var(--ink);
    margin-top: 14px;
  }
  .hero-temp .deg {
    font-size: 22px;
    line-height: 1.05;
    color: var(--ink-3);
    margin-left: 2px;
    margin-top: 2px;
  }

  .hero-status-big {
    font-size: 22px;
    font-weight: 500;
    letter-spacing: -0.02em;
    color: var(--ink);
    margin-top: 16px;
  }

  .meta-foot {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    font-size: 12px;
    color: var(--ink-2);
    margin-top: 12px;
    padding-top: 8px;
    border-top: 1px solid var(--border-subtle);
  }

  .contact-badge {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    font-size: 11px;
    color: var(--ink-2);
  }
  .contact-badge.open { color: var(--vermilion-text); }
  .contact-badge .pip {
    width: 6px;
    height: 6px;
    border-radius: 1px;
    background: var(--moss);
  }
  .contact-badge.open .pip { background: var(--vermilion); }
  .contact-badge .contact-since {
    color: var(--ink-3);
    font-size: 10.5px;
  }

  /* Climate Hero Module */
  .ac-top {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 6px;
  }
  .ac-kicker {
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--ac-kicker);
  }
  .ac-setpoint {
    font-size: 32px;
    font-weight: 500;
    letter-spacing: -0.03em;
    line-height: 1.05;
    margin: 8px 0 4px;
    color: var(--ink);
  }
  .ac-setpoint.off { color: var(--ink-3); }

  .ac-controls {
    display: flex;
    align-items: center;
    gap: 5px;
    margin-top: 10px;
  }
  .chip-btn {
    padding: 5px 9px;
    border-radius: var(--radius-sm);
    border: 1px solid var(--border);
    background: var(--surface-2);
    color: var(--ink-2);
    font-size: 11.5px;
    font-weight: 500;
    transition: border-color 140ms ease, background 140ms ease, color 140ms ease, transform 90ms ease;
  }
  .chip-btn:hover { border-color: var(--ink-3); color: var(--ink); }
  .chip-btn:active { transform: scale(0.95); }
  .chip-btn.cool-active {
    border-color: var(--indigo);
    background: var(--surface-cool-chip);
    color: var(--indigo-text);
  }
  .chip-btn.gold-active {
    border-color: var(--gold);
    background: var(--gold-soft);
    color: var(--gold);
  }
  .chip-btn.step {
    width: 28px;
    padding: 5px 0;
    text-align: center;
    font-family: var(--font-mono);
    font-size: 13px;
  }

  /* Quick Scene Strip */
  .quick-strip {
    display: flex;
    gap: 6px;
    flex-wrap: wrap;
    margin-top: 10px;
  }

  /* =========================================================
     SECTION RULES & FLUSH-RIGHT HEADINGS
     ========================================================= */
  .section-bar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding-top: 6px;
    padding-bottom: 5px;
    border-bottom: 1px solid var(--border-subtle);
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.09em;
    text-transform: uppercase;
    color: var(--ink-3);
  }

  .section-action {
    font-family: var(--font-mono);
    font-size: 11px;
    letter-spacing: 0.06em;
    color: var(--ink-2);
    padding: 2px 7px;
    border: 1px solid var(--border);
    border-radius: var(--radius-sm);
    background: var(--surface-2);
    transition: border-color 140ms ease, color 140ms ease;
  }
  .section-action:hover { border-color: var(--gold); color: var(--gold); }

  /* =========================================================
     CALIBRATED HORIZONTAL DIMMER SLIDERS & SWITCHES
     ========================================================= */
  .control-stack {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .dimmer-row {
    position: relative;
    height: 54px;
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: var(--radius);
    overflow: hidden;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 14px 0 8px;
    user-select: none;
    touch-action: pan-y;
    cursor: pointer;
    transition: border-color 150ms ease;
  }
  .dimmer-row.is-on { border-color: var(--border-lit); }
  .dimmer-row.is-unavail { opacity: 0.5; cursor: not-allowed; }

  .dimmer-fill {
    position: absolute;
    inset: 0 auto 0 0;
    background: var(--gold-dim);
    border-right: none;
    pointer-events: none;
    transition: width 180ms var(--ease-out-expo);
  }
  .dimmer-rail {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    height: 3px;
    background: var(--border-subtle);
    pointer-events: none;
    z-index: 1;
  }
  .dimmer-rail-fill {
    position: absolute;
    inset: 0 auto 0 0;
    background: var(--gold-bar);
    transition: width 180ms var(--ease-out-expo);
  }
  .dimmer-row.is-on .dimmer-rail-fill::after {
    content: '';
    position: absolute;
    right: -1px;
    bottom: 0;
    width: 2px;
    height: 7px;
    background: var(--gold-bar);
  }
  .dimmer-row.dragging .dimmer-fill,
  .dimmer-row.dragging .dimmer-rail-fill { transition: none; }

  .dimmer-ticks {
    position: absolute;
    inset: auto 0 0 0;
    height: 5px;
    z-index: 2;
    pointer-events: none;
    background-image:
      linear-gradient(to right, transparent calc(25% - 0.5px), var(--border) 25%, transparent calc(25% + 0.5px)),
      linear-gradient(to right, transparent calc(50% - 0.5px), var(--border) 50%, transparent calc(50% + 0.5px)),
      linear-gradient(to right, transparent calc(75% - 0.5px), var(--border) 75%, transparent calc(75% + 0.5px));
    opacity: 0.7;
  }

  .dimmer-left {
    position: relative;
    z-index: 2;
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
  }

  .icon-toggle {
    width: 36px;
    height: 36px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border-radius: var(--radius-sm);
    border: 1px solid var(--border-subtle);
    background: var(--surface-2);
    color: var(--ink-3);
    flex: 0 0 auto;
    transition: color 140ms ease, border-color 140ms ease, background 140ms ease;
  }
  .dimmer-row.is-on .icon-toggle {
    color: var(--gold);
    border-color: var(--border-lit);
    background: var(--gold-soft);
  }
  .dimmer-row.fan-on .icon-toggle {
    color: var(--indigo);
    border-color: var(--border-cool);
    background: var(--surface-cool-chip);
  }
  .icon-toggle.has-ring {
    border-color: transparent !important;
    background: transparent !important;
  }

  .dimmer-name {
    font-size: 14px;
    font-weight: 500;
    color: var(--ink);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .dimmer-row:not(.is-on):not(.fan-on) .dimmer-name { color: var(--ink-2); }

  .dimmer-right {
    position: relative;
    z-index: 2;
    display: flex;
    align-items: center;
    gap: 8px;
    flex: 0 0 auto;
  }

  .dimmer-val {
    font-size: 13px;
    font-weight: 500;
    color: var(--gold);
    min-width: 38px;
    text-align: right;
  }
  .dimmer-val.off { color: var(--ink-3); }
  .dimmer-val.cool { color: var(--indigo-text); }

  @keyframes spinSlow {
    from { transform: rotate(0deg); }
    to { transform: rotate(360deg); }
  }
  .spin { animation: spinSlow 1.4s linear infinite; }

  /* Circular timer ring on Fan / Hallway icon */
  .ring-wrap {
    position: relative;
    width: 36px;
    height: 36px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }
  .ring-svg {
    position: absolute;
    inset: -2px;
    width: 40px;
    height: 40px;
    transform: rotate(-90deg);
    pointer-events: none;
  }

  /* =========================================================
     PROPORTIONAL WHOLE-CELL GRIDS (Stats, Feeders, Media, Cams)
     ========================================================= */
  .grid-2 {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
  }

  .stat-cell {
    background: var(--surface-2);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius);
    padding: 12px 13px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 6px;
    min-width: 0;
  }
  .stat-cell.clickable { cursor: pointer; }
  .stat-cell.clickable:hover { border-color: var(--border); }

  .stat-k {
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--ink-3);
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  .stat-v-row {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 8px;
  }

  .stat-v {
    font-size: 21px;
    font-weight: 500;
    letter-spacing: -0.02em;
    color: var(--ink);
  }

  .stat-sub {
    font-size: 11.5px;
    color: var(--moss);
  }
  .stat-sub.cool { color: var(--indigo); }
  .stat-sub.muted { color: var(--ink-2); }

  /* Cat Feeder Proportional Cell */
  .feeder-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 6px;
  }
  .feeder-name {
    display: flex;
    align-items: center;
    gap: 7px;
    font-size: 14px;
    font-weight: 600;
  }
  .feeder-dot {
    width: 8px;
    height: 8px;
    border-radius: 1px;
  }
  .kv-list {
    display: flex;
    flex-direction: column;
    gap: 5px;
  }
  .kv-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 12px;
    padding-top: 5px;
    border-top: 1px solid var(--border-subtle);
  }
  .kv-row .k { color: var(--ink-2); }
  .kv-row .v { color: var(--ink); font-weight: 500; }

  /* Water Fountain Full-Width Cell */
  .fountain-bar {
    height: 4px;
    background: var(--border-subtle);
    border-radius: 1px;
    overflow: hidden;
    margin: 8px 0 10px;
  }
  .fountain-fill {
    height: 100%;
    background: var(--indigo);
  }
  .fountain-metrics {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 8px;
    padding-top: 8px;
    border-top: 1px solid var(--border-subtle);
  }
  .fm-k { font-size: 10.5px; text-transform: uppercase; letter-spacing: 0.05em; color: var(--ink-3); }
  .fm-v { font-size: 14px; font-weight: 500; color: var(--ink); margin-top: 2px; }

  /* Media Player */
  .media-card {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: var(--radius);
    padding: 13px 14px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }
  .media-info { min-width: 0; }
  .media-title { font-size: 14px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .media-sub { font-size: 12px; color: var(--ink-2); margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .media-btns { display: flex; gap: 6px; flex: 0 0 auto; }

  /* Camera Viewport */
  .cam-frame {
    position: relative;
    width: 100%;
    aspect-ratio: 16 / 9;
    background: #0D0C0B;
    border: 1px solid var(--border);
    border-radius: var(--radius);
    overflow: hidden;
  }
  .cam-mount {
    width: 100%;
    height: 100%;
  }
  .cam-placeholder {
    width: 100%;
    height: 100%;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    padding: 12px 14px;
    background:
      radial-gradient(circle at 72% 38%, rgba(99, 151, 191, 0.16), transparent 55%),
      linear-gradient(180deg, #181715 0%, #100F0D 100%);
    color: var(--ink-2);
  }
  .cam-pill-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 11px;
    letter-spacing: 0.06em;
    text-transform: uppercase;
  }
  .live-badge {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 3px 7px;
    background: rgba(21, 20, 18, 0.78);
    border: 1px solid var(--border);
    border-radius: var(--radius-sm);
    color: var(--ink);
  }
  .live-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--moss); }

  /* Live SVG Sparkline Chart Card */
  .chart-card {
    background: var(--surface-2);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius);
    padding: 12px 13px;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .chart-head {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 8px;
  }
  .chart-title {
    font-size: 12px;
    font-weight: 600;
    letter-spacing: 0.05em;
    text-transform: uppercase;
    color: var(--ink-2);
  }
  .chart-vals {
    display: flex;
    gap: 12px;
    font-size: 13px;
    font-weight: 500;
    align-items: center;
  }
  .chart-series-item {
    display: inline-flex;
    align-items: center;
    gap: 5px;
  }
  .chart-swatch {
    width: 5px;
    height: 5px;
    border-radius: 1px;
    flex: 0 0 auto;
  }
  .chart-series-lbl {
    font-family: var(--font-ui);
    font-size: 11px;
    font-weight: 500;
    color: var(--ink-3);
  }
  .chart-body {
    position: relative;
  }
  .chart-svg {
    width: 100%;
    height: 76px;
    display: block;
    overflow: visible;
  }
  .chart-dot {
    position: absolute;
    width: 6px;
    height: 6px;
    border-radius: 50%;
    transform: translate(-50%, -50%);
    pointer-events: none;
  }
  .chart-foot {
    display: flex;
    justify-content: space-between;
    font-size: 10.5px;
    color: var(--ink-3);
  }

  /* Weather Summary Card */
  .weather-card {
    background: var(--surface-2);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius);
    padding: 13px 14px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
  }
  .weather-temp { font-size: 32px; font-weight: 500; letter-spacing: -0.03em; line-height: 1; }
  .weather-cond { font-size: 13px; color: var(--ink-2); margin-top: 4px; }
  .weather-meta { text-align: right; font-size: 12px; color: var(--ink-2); display: flex; flex-direction: column; gap: 3px; }

  /* =========================================================
     MOBILE PINNED BOTTOM 6-ROOM TATAMI DOCK
     ========================================================= */
  .bottom-dock-wrap {
    position: sticky;
    bottom: 0;
    margin-top: auto;
    z-index: 20;
    padding: 8px 14px calc(12px + env(safe-area-inset-bottom, 0px));
    background: linear-gradient(180deg, transparent 0%, var(--bg) 26%, var(--bg) 100%);
    pointer-events: none;
  }

  .bottom-dock {
    max-width: 520px;
    margin: 0 auto;
    display: grid;
    grid-template-columns: repeat(6, 1fr);
    gap: 4px;
    padding: 5px;
    background: var(--surface-2);
    border: 1px solid var(--border);
    border-radius: var(--radius);
    pointer-events: auto;
  }

  .dock-btn {
    position: relative;
    padding: 8px 2px 7px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    border: 1px solid transparent;
    border-radius: var(--radius-sm);
    color: var(--ink-3);
    font-size: 10.5px;
    font-weight: 600;
    letter-spacing: 0.05em;
    transition: background 140ms var(--ease-out-expo), border-color 140ms var(--ease-out-expo), color 140ms ease;
  }
  .dock-btn.active {
    background: var(--gold-soft);
    border-color: var(--border-lit);
    color: var(--gold);
  }

  .dock-pips {
    display: flex;
    gap: 3px;
    height: 4px;
    align-items: center;
  }
  .dpip { width: 4px; height: 4px; border-radius: 1px; }
  .dpip.lit { background: var(--gold); }
  .dpip.cool { background: var(--indigo); }
  .dpip.open { background: var(--vermilion); }

  /* =========================================================
     SLIDE-UP DETAIL SHEET / DESKTOP DRAWER
     ========================================================= */
  .sheet-backdrop {
    position: fixed;
    inset: 0;
    z-index: 40;
    background: var(--scrim);
    display: flex;
    align-items: flex-end;
    justify-content: center;
    padding: 0;
    opacity: 0;
    visibility: hidden;
    pointer-events: none;
    transition: opacity 220ms var(--ease-out-expo), visibility 220ms linear;
  }
  .sheet-backdrop.open {
    opacity: 1;
    visibility: visible;
    pointer-events: auto;
  }

  .sheet {
    width: 100%;
    max-width: 480px;
    max-height: 86dvh;
    overflow-y: auto;
    background: var(--surface);
    border: 1px solid var(--border);
    border-bottom: none;
    border-radius: 6px 6px 0 0;
    box-shadow: var(--sheet-shadow);
    padding: 16px 16px calc(20px + env(safe-area-inset-bottom, 0px));
    display: flex;
    flex-direction: column;
    gap: 12px;
    transform: translateY(20px);
    transition: transform 260ms var(--ease-out-expo);
  }
  .sheet-backdrop.open .sheet {
    transform: translateY(0);
  }

  .sheet-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding-bottom: 10px;
    border-bottom: 1px solid var(--border-subtle);
  }
  .sheet-title { font-size: 18px; font-weight: 600; letter-spacing: -0.02em; }
  .sheet-close {
    padding: 5px 10px;
    border: 1px solid var(--border);
    border-radius: var(--radius-sm);
    font-size: 12px;
    color: var(--ink-2);
  }
  .sheet-close:hover { border-color: var(--ink-2); color: var(--ink); }

  .chip-grid {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .preset-grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 8px;
  }
  .preset-btn {
    padding: 13px 8px;
    background: var(--surface-2);
    border: 1px solid var(--border);
    border-radius: var(--radius);
    text-align: center;
    font-family: var(--font-mono);
    font-size: 14px;
    font-weight: 500;
    color: var(--ink);
    transition: border-color 140ms var(--ease-out-expo), background 140ms var(--ease-out-expo), color 140ms ease, transform 90ms ease;
  }
  .preset-btn:hover { border-color: var(--indigo); }
  .preset-btn.selected {
    border-color: var(--indigo);
    background: var(--surface-cool-chip);
    color: var(--indigo-text);
  }
  .preset-btn:active { transform: scale(0.97); }

  /* Custom Mitered Tatami Range Scrubber */
  .tatami-range {
    -webkit-appearance: none;
    appearance: none;
    width: 100%;
    height: 24px;
    background: transparent;
    cursor: pointer;
    margin: 0;
  }
  .tatami-range::-webkit-slider-runnable-track {
    height: 4px;
    border-radius: 1px;
    background: linear-gradient(
      to right,
      var(--indigo) 0%,
      var(--indigo) var(--range-pct, 50%),
      var(--border) var(--range-pct, 50%),
      var(--border) 100%
    );
  }
  .tatami-range::-webkit-slider-thumb {
    -webkit-appearance: none;
    appearance: none;
    width: 14px;
    height: 20px;
    margin-top: -8px;
    border-radius: 2px;
    background: var(--ac-kicker);
    border: 1px solid var(--surface);
    box-shadow: 0 0 0 1px var(--indigo);
  }
  .tatami-range::-moz-range-track {
    height: 4px;
    border-radius: 1px;
    background: var(--border);
  }
  .tatami-range::-moz-range-progress {
    height: 4px;
    border-radius: 1px;
    background: var(--indigo);
  }
  .tatami-range::-moz-range-thumb {
    width: 14px;
    height: 20px;
    border-radius: 2px;
    background: var(--ac-kicker);
    border: 1px solid var(--surface);
    box-shadow: 0 0 0 1px var(--indigo);
  }

  .primary-btn {
    width: 100%;
    padding: 13px 16px;
    border-radius: var(--radius);
    background: var(--gold);
    color: var(--btn-ink);
    font-size: 14px;
    font-weight: 600;
    letter-spacing: 0.02em;
    text-align: center;
    transition: opacity 120ms ease, transform 90ms ease;
  }
  .primary-btn.cool {
    background: var(--indigo);
    color: var(--btn-ink-cool);
  }
  .primary-btn:hover { opacity: 0.92; }
  .primary-btn:active { transform: scale(0.985); }
  .primary-btn.danger {
    background: var(--vermilion-bg);
    border: 1px solid var(--vermilion-border);
    color: var(--vermilion-text);
  }

  /* =========================================================
     DESKTOP / WIDE ADAPTIVE 3-REGION LAYOUT (>= 960px)
     ========================================================= */
  @media (min-width: 960px) {
    .layout {
      display: grid;
      grid-template-columns: 224px minmax(0, 1fr) 336px;
      gap: 18px;
      padding: 22px 24px 28px;
      align-items: start;
    }

    .pulse-bar { display: none; }
    .bottom-dock-wrap { display: none; }
    .mobile-only { display: none !important; }
    .mobile-below-fold { margin-top: 0; }

    .rail-col {
      display: flex;
      flex-direction: column;
      gap: 10px;
      position: sticky;
      top: 20px;
    }

    .rail-brand {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      padding: 14px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .rail-brand-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
    }
    .rail-brand-left {
      display: flex;
      align-items: center;
      gap: 8px;
      min-width: 0;
    }
    .rail-title { font-size: 18px; font-weight: 600; letter-spacing: -0.02em; }
    .rail-out { font-size: 12px; color: var(--ink-2); display: flex; justify-content: space-between; align-items: baseline; }

    .rail-rooms {
      display: flex;
      flex-direction: column;
      gap: 4px;
      background: var(--surface-2);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      padding: 6px;
    }

    .rail-btn {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 9px 10px;
      border: 1px solid transparent;
      border-radius: var(--radius-sm);
      color: var(--ink-2);
      text-align: left;
      transition: background 140ms var(--ease-out-expo), border-color 140ms var(--ease-out-expo), color 140ms ease;
    }
    .rail-btn:hover { background: var(--surface-hover); color: var(--ink); }
    .rail-btn.active {
      background: var(--gold-soft);
      border-color: var(--border-lit);
      color: var(--ink);
    }
    .rail-btn-l { display: flex; align-items: center; gap: 9px; min-width: 0; }
    .rail-code { font-size: 10.5px; color: var(--ink-3); width: 26px; }
    .rail-btn.active .rail-code { color: var(--gold); }
    .rail-name { font-size: 13.5px; font-weight: 500; }
    .rail-btn-r { display: flex; align-items: center; gap: 7px; font-size: 12px; color: var(--ink-2); }

    .rail-legend {
      background: var(--surface-2);
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius);
      padding: 10px 12px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 11px;
      color: var(--ink-3);
    }
    .legend-item { display: inline-flex; align-items: center; gap: 5px; }

    .ops-col {
      display: flex;
      flex-direction: column;
      gap: 10px;
      position: sticky;
      top: 20px;
    }

    .sheet-backdrop {
      align-items: center;
      padding: 24px;
    }
    .sheet {
      border-bottom: 1px solid var(--border);
      border-radius: var(--radius);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .spin { animation: none; }
    *, *::before, *::after { transition-duration: 0.01ms !important; }
  }
`;

class TatamiHomeDashboard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._config = null;
    this._hass = null;
    this._activeRoomId = null;
    this._themeOverride = null; // null | 'dark' | 'light'
    this._sheet = null; // null | { type: 'climate', roomId } | { type: 'fan', roomId }
    this._dragging = null; // { entity, pct }
    this._draggingSheet = false;
    this._history = {}; // entity_id -> [{ t, v }]
    this._historyFetchedAt = 0;
    this._activeCameraNode = null; // live <webrtc-camera> for currently visible room only
    this._mountedCamRoomId = null;
    this._timerTick = null;
    this._skeletonReady = false;
    this._rafPending = false;
    this._onKeyDown = (e) => {
      if (e.key === 'Escape' && this._sheet) {
        this._sheet = null;
        this._renderAllRegions();
      }
    };
    this._onVisibilityChange = () => {
      if (typeof document !== 'undefined' && document.hidden) {
        this._unmountCamera();
      } else if (this._config && this.isConnected) {
        const room = this._config.rooms.find((r) => r.id === this._activeRoomId) || this._config.rooms[0];
        this._syncCameraRegion(room);
      }
    };
  }

  static getStubConfig() {
    return { title: 'Apartment', rooms: [] };
  }

  getCardSize() {
    return 12;
  }

  setConfig(config) {
    if (!config || !Array.isArray(config.rooms) || config.rooms.length === 0) {
      throw new Error('tatami-home-dashboard requires a non-empty `rooms` array');
    }
    this._config = config;
    if (!this._activeRoomId || !config.rooms.some((r) => r.id === this._activeRoomId)) {
      this._activeRoomId = config.rooms[0].id;
    }
    ensureFontsLoaded();
    this._ensureSkeleton();
    this._renderAllRegions();
  }

  set hass(hass) {
    const prevDark = this._hass?.themes?.darkMode;
    this._hass = hass;
    if (!this._config) return;
    if (prevDark !== hass?.themes?.darkMode) {
      this._syncThemeAttr();
    }
    this._ensureSkeleton();
    this._schedulePatch();
    this._maybeFetchHistory();
    this._syncTimerInterval();
  }

  connectedCallback() {
    ensureFontsLoaded();
    this._syncTimerInterval();
    this._syncHostChrome();
    // Re-assert cascade priority once after card-mod async theme injection
    this._chromeTimer = setTimeout(() => this._syncHostChrome(), 350);
    if (typeof window !== 'undefined') {
      window.addEventListener('keydown', this._onKeyDown);
    }
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', this._onVisibilityChange);
    }
  }

  disconnectedCallback() {
    if (this._timerTick) {
      clearInterval(this._timerTick);
      this._timerTick = null;
    }
    if (this._chromeTimer) {
      clearTimeout(this._chromeTimer);
      this._chromeTimer = null;
    }
    this._unmountCamera();
    this._teardownHostChrome();
    if (typeof window !== 'undefined') {
      window.removeEventListener('keydown', this._onKeyDown);
    }
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this._onVisibilityChange);
    }
  }

  _findHuiRoot() {
    let node = this;
    for (let i = 0; i < 12 && node; i++) {
      const root = node.getRootNode?.();
      if (!root || root === document) break;
      const host = root.host;
      if (!host) break;
      if (host.tagName === 'HUI-ROOT') return host;
      node = host;
    }
    return null;
  }

  _syncHostChrome() {
    const huiRoot = this._findHuiRoot();
    if (!huiRoot?.shadowRoot) return;
    const bg = this.getAttribute('data-theme') === 'light' ? '#F3EFE7' : '#151412';
    huiRoot.style.setProperty('--tatami-host-bg', bg);
    const id = 'tatami-hui-root-chrome';
    let styleEl = huiRoot.shadowRoot.getElementById(id);
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = id;
      styleEl.textContent = `
        div:not(.edit-mode) > .header,
        div:not(.edit-mode) > app-header {
          display: none !important;
        }
        div:not(.edit-mode) > #view,
        div:not(.edit-mode) > hui-view-container#view {
          padding-top: 0 !important;
          padding-bottom: 0 !important;
          min-height: 100dvh !important;
          background: var(--tatami-host-bg, #151412) !important;
        }
        div:not(.edit-mode) > #view hui-view-background,
        div:not(.edit-mode) > hui-view-container#view hui-view-background {
          display: none !important;
        }
      `;
      huiRoot.shadowRoot.appendChild(styleEl);
    } else if (huiRoot.shadowRoot.lastElementChild !== styleEl) {
      huiRoot.shadowRoot.appendChild(styleEl);
    }
  }

  _teardownHostChrome() {
    const huiRoot = this._findHuiRoot();
    if (!huiRoot?.shadowRoot) return;
    const styleEl = huiRoot.shadowRoot.getElementById('tatami-hui-root-chrome');
    if (styleEl) styleEl.remove();
    huiRoot.style.removeProperty('--tatami-host-bg');
  }

  _schedulePatch() {
    if (this._rafPending) return;
    this._rafPending = true;
    const raf = typeof requestAnimationFrame === 'function' ? requestAnimationFrame : (fn) => setTimeout(fn, 16);
    raf(() => {
      this._rafPending = false;
      this._patchLive();
    });
  }

  _syncThemeAttr() {
    const dark =
      this._themeOverride != null
        ? this._themeOverride === 'dark'
        : this._hass?.themes?.darkMode !== false;
    this.setAttribute('data-theme', dark ? 'dark' : 'light');
    this._syncHostChrome();
  }

  _state(eid) {
    return eid ? this._hass?.states?.[eid] : null;
  }

  _call(domain, service, serviceData = {}, target = null) {
    if (!this._hass?.callService) return;
    if (target) {
      this._hass.callService(domain, service, serviceData, target);
    } else {
      this._hass.callService(domain, service, serviceData);
    }
  }

  _allLights() {
    if (Array.isArray(this._config?.allLights) && this._config.allLights.length) {
      return this._config.allLights;
    }
    const list = [];
    for (const r of this._config?.rooms || []) {
      for (const l of r.lights || []) list.push(l.entity);
    }
    return list;
  }

  _countLitLights(entities) {
    let n = 0;
    for (const eid of entities) {
      if (this._state(eid)?.state === 'on') n++;
    }
    return n;
  }

  _isLightVisible(l) {
    if (!l?.hideWhenUnavailable) return true;
    const st = this._state(l.entity);
    return Boolean(st && st.state !== 'unavailable' && st.state !== 'unknown');
  }

  _visibleLights(room) {
    return (room?.lights || []).filter((l) => this._isLightVisible(l));
  }

  _roomFlags(room) {
    const lightEntities = this._visibleLights(room).map((l) => l.entity);
    const hasLight = lightEntities.some((eid) => this._state(eid)?.state === 'on');
    const climState = room.climate?.entity ? this._state(room.climate.entity)?.state : null;
    const hasClimate = climState && !['off', 'unavailable', 'unknown'].includes(climState);
    const hasFan = room.fan?.entity && this._state(room.fan.entity)?.state === 'on';
    const hasOpen = (room.contacts || []).some((c) => this._state(c.entity)?.state === 'on');
    return { hasLight, hasClimate: Boolean(hasClimate || hasFan), hasOpen };
  }

  _computeAlerts() {
    const out = [];
    for (const rule of this._config?.alerts || []) {
      if (rule.dismissEntity && this._state(rule.dismissEntity)?.state === 'on') continue;

      if (rule.type === 'state') {
        const s = this._state(rule.entity);
        if (s && s.state === (rule.state ?? 'on')) {
          out.push({
            id: rule.id,
            severity: rule.severity || 'critical',
            text: rule.label,
            badge: rule.badge || 'ALERT',
            room: rule.room,
          });
        }
      } else if (rule.type === 'ups') {
        const mains = this._state(rule.mainsEntity)?.state;
        const outage = this._state(rule.outageEntity)?.state;
        if (mains === 'off' || outage === 'on') {
          const pct = this._state(rule.batteryEntity)?.state;
          out.push({
            id: rule.id,
            severity: 'critical',
            text: rule.label,
            badge: pct != null ? `${fmtNum(pct, 0)}%` : 'BATTERY',
            room: rule.room,
          });
        }
      } else if (rule.type === 'any_on') {
        const hit = (rule.entities || []).some((eid) => this._state(eid)?.state === 'on');
        if (hit) {
          out.push({
            id: rule.id,
            severity: rule.severity || 'warn',
            text: rule.label,
            badge: rule.badge || 'CHECK',
            room: rule.room,
            dismissEntity: rule.dismissEntity,
          });
        }
      } else if (rule.type === 'contacts') {
        const openLabels = [];
        for (const c of rule.contacts || []) {
          if (this._state(c.entity)?.state === 'on') openLabels.push(c.label);
        }
        if (openLabels.length > 0) {
          const summary =
            openLabels.length <= 2
              ? `${openLabels.join(' · ')} open`
              : `${openLabels.slice(0, 2).join(', ')} +${openLabels.length - 2} open`;
          out.push({
            id: rule.id,
            severity: 'critical',
            text: summary,
            badge: `${openLabels.length} OPEN`,
            room: rule.room,
          });
        }
      }
    }
    return out;
  }

  _syncTimerInterval() {
    const activeTimers = [];
    for (const r of this._config?.rooms || []) {
      if (r.fan?.timer && this._state(r.fan.timer)?.state === 'active') {
        activeTimers.push(r.fan.timer);
      }
      for (const l of r.lights || []) {
        if (l.timer && this._state(l.timer)?.state === 'active') activeTimers.push(l.timer);
      }
    }
    if (activeTimers.length > 0 && !this._timerTick) {
      this._timerTick = setInterval(() => this._tickTimers(), 1000);
    } else if (activeTimers.length === 0 && this._timerTick) {
      clearInterval(this._timerTick);
      this._timerTick = null;
    }
  }

  _tickTimers() {
    const root = this.shadowRoot;
    if (!root) return;
    root.querySelectorAll('[data-timer-text]').forEach((el) => {
      const eid = el.getAttribute('data-timer-text');
      const st = this._state(eid);
      el.textContent = st?.state === 'active' ? fmtDurationSec(parseTimerRemainingSec(st)) : '';
    });
    root.querySelectorAll('[data-timer-ring]').forEach((circle) => {
      const eid = circle.getAttribute('data-timer-ring');
      const st = this._state(eid);
      const circ = Number(circle.getAttribute('data-circ') || 106.8);
      if (st?.state === 'active') {
        const total = parseDurationToSec(st.attributes?.duration);
        const rem = parseTimerRemainingSec(st);
        const frac = Math.min(1, Math.max(0, rem / total));
        circle.style.strokeDashoffset = String(circ * (1 - frac));
      } else {
        circle.style.strokeDashoffset = String(circ);
      }
    });
  }

  async _maybeFetchHistory() {
    if (!this._hass?.callWS || !this._config) return;
    const now = Date.now();
    if (now - this._historyFetchedAt < 180_000) return;
    const eids = new Set();
    let maxHours = 12;
    for (const r of this._config.rooms || []) {
      for (const ch of r.charts || []) {
        maxHours = Math.max(maxHours, ch.hours || 12);
        for (const e of ch.entities || []) eids.add(e.entity);
      }
    }
    for (const ch of this._config.opsCharts || []) {
      maxHours = Math.max(maxHours, ch.hours || 12);
      for (const e of ch.entities || []) eids.add(e.entity);
    }
    if (eids.size === 0) return;
    this._historyFetchedAt = now;
    try {
      const start = new Date(now - maxHours * 3600 * 1000).toISOString();
      const res = await this._hass.callWS({
        type: 'history/history_during_period',
        start_time: start,
        end_time: new Date(now).toISOString(),
        entity_ids: Array.from(eids),
        minimal_response: true,
        significant_changes_only: false,
      });
      if (res && typeof res === 'object') {
        for (const [eid, pts] of Object.entries(res)) {
          if (!Array.isArray(pts)) continue;
          const clean = [];
          for (const p of pts) {
            const v = Number(p.s ?? p.state);
            const t = p.lu ? p.lu * 1000 : new Date(p.last_updated || p.last_changed || now).getTime();
            if (Number.isFinite(v)) clean.push({ t, v });
          }
          if (clean.length > 0) this._history[eid] = clean;
        }
        this._patchCharts();
      }
    } catch {
      // Recorder WS unavailable — charts gracefully fall back to current state
    }
  }

  _renderSparklineSvg(chart) {
    const W = 300;
    const H = 70;
    const padY = 6;
    const entities = chart.entities || [];
    const now = Date.now();
    const spanMs = (chart.hours || 12) * 3600 * 1000;
    const cutoff = now - spanMs;

    const paths = [];
    const dots = [];
    let minLabel = '';
    let maxLabel = '';

    // Pre-sample each series so same-unit multi-series charts (e.g. DL/UL MB/s) share one honest Y scale
    const prepared = entities.map((series) => {
      const raw = (this._history[series.entity] || []).filter((p) => p.t >= cutoff);
      const curNum = Number(this._state(series.entity)?.state);
      let pts = raw;
      if (pts.length < 2 && Number.isFinite(curNum)) {
        pts = [
          { t: cutoff, v: curNum },
          { t: now, v: curNum },
        ];
      }
      if (pts.length < 2) return { series, sampled: [] };
      const step = Math.max(1, Math.floor(pts.length / 48));
      const sampled = pts.filter((_, i) => i % step === 0 || i === pts.length - 1);
      const unit = series.unit ?? this._state(series.entity)?.attributes?.unit_of_measurement ?? '';
      return { series, sampled, unit };
    });

    const units = new Set(prepared.filter((p) => p.sampled.length >= 2).map((p) => p.unit));
    const sharedScale = prepared.length > 1 && units.size === 1;
    let sharedMin = Infinity;
    let sharedMax = -Infinity;
    if (sharedScale) {
      for (const item of prepared) {
        for (const p of item.sampled) {
          if (p.v < sharedMin) sharedMin = p.v;
          if (p.v > sharedMax) sharedMax = p.v;
        }
      }
      if (sharedMin === sharedMax) {
        if (sharedMin >= 0) {
          sharedMax = sharedMin === 0 ? 1 : sharedMin * 1.2;
          sharedMin = 0;
        } else {
          sharedMin -= 1;
          sharedMax += 1;
        }
      }
    }

    prepared.forEach(({ series, sampled, unit }, idx) => {
      if (sampled.length < 2) return;

      let min = sharedScale ? sharedMin : Infinity;
      let max = sharedScale ? sharedMax : -Infinity;
      if (!sharedScale) {
        for (const p of sampled) {
          if (p.v < min) min = p.v;
          if (p.v > max) max = p.v;
        }
        if (min === max) {
          if (min >= 0) {
            max = min === 0 ? 1 : min * 1.2;
            min = 0;
          } else {
            min -= 1;
            max += 1;
          }
        }
      }
      if (idx === 0) {
        const dec = series.decimals ?? 1;
        minLabel = fmtNum(min, dec);
        maxLabel = fmtValUnit(fmtNum(max, dec), unit);
      }

      const coords = sampled.map((p) => {
        const x = ((p.t - cutoff) / spanMs) * W;
        const y = H - padY - ((p.v - min) / (max - min)) * (H - padY * 2);
        return [x, y];
      });
      const d = coords.map((c, i) => `${i === 0 ? 'M' : 'L'}${c[0].toFixed(1)},${c[1].toFixed(1)}`).join(' ');
      const color = series.color || (idx === 0 ? 'var(--gold)' : 'var(--indigo)');
      if (idx === 0) {
        const areaD = `${d} L${coords[coords.length - 1][0].toFixed(1)},${H} L${coords[0][0].toFixed(1)},${H} Z`;
        paths.push(`<path d="${areaD}" fill="${color}" opacity="0.12" />`);
      }
      paths.push(`<path d="${d}" fill="none" stroke="${color}" stroke-width="1.8" vector-effect="non-scaling-stroke" stroke-linejoin="round" stroke-linecap="round" />`);
      const last = coords[coords.length - 1];
      const leftPct = Math.min(100, Math.max(0, (last[0] / W) * 100)).toFixed(2);
      const topPct = Math.min(100, Math.max(0, (last[1] / H) * 100)).toFixed(2);
      dots.push(`<span class="chart-dot" style="left:${leftPct}%;top:${topPct}%;background:${color}"></span>`);
    });

    const gridLines = `
      <line x1="0" y1="${padY}" x2="${W}" y2="${padY}" stroke="var(--border-subtle)" stroke-dasharray="2 3" vector-effect="non-scaling-stroke" />
      <line x1="0" y1="${H / 2}" x2="${W}" y2="${H / 2}" stroke="var(--border-subtle)" stroke-dasharray="2 3" vector-effect="non-scaling-stroke" />
      <line x1="0" y1="${H - padY}" x2="${W}" y2="${H - padY}" stroke="var(--border-subtle)" vector-effect="non-scaling-stroke" />
    `;
    return {
      svg: `<svg class="chart-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">${gridLines}${paths.join('')}</svg>${dots.join('')}`,
      minLabel,
      maxLabel,
    };
  }

  _svgIcon(name, size = 16) {
    const paths = {
      menu: '<line x1="4" y1="7" x2="20" y2="7"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="17" x2="20" y2="17"/>',
      sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32l1.41-1.41"/>',
      moon: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>',
      bulb: '<path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z"/>',
      fan: '<path d="M12 12c-2-2.5-1.5-6 1.5-6S16 9 12 12zm0 0c2.5-2 6-1.5 6 1.5S15 16 12 12zm0 0c2 2.5 1.5 6-1.5 6S8 15 12 12zm0 0c-2.5 2-6 1.5-6-1.5S9 8 12 12z"/><circle cx="12" cy="12" r="1.5"/>',
      power: '<path d="M12 2v10M18.36 6.64a9 9 0 1 1-12.73 0"/>',
      play: '<polygon points="6 4 20 12 6 20 6 4"/>',
      pause: '<rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/>',
      volDown: '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="15" y1="12" x2="21" y2="12"/>',
      volUp: '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="18" y1="9" x2="18" y2="15"/><line x1="15" y1="12" x2="21" y2="12"/>',
      timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 1.5M9 2h6"/>',
      chevronDown: '<polyline points="6 9 12 15 18 9"/>',
      close: '<path d="M18 6L6 18M6 6l12 12"/>',
      alert: '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
    };
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || ''}</svg>`;
  }

  _renderAlertsHtml(alerts) {
    return alerts
      .map(
        (a) => `
      <div class="alert-row ${a.severity === 'warn' ? 'warn' : ''} ${a.room ? 'clickable' : ''}" data-alert-room="${esc(a.room || '')}">
        <div class="alert-main">
          ${this._svgIcon('alert', 14)}
          <span class="alert-text">${esc(a.text)}</span>
        </div>
        <div class="alert-right">
          <span class="mono">${esc(a.badge)}</span>
          ${
            a.dismissEntity
              ? `<button class="mini-action" data-dismiss="${esc(a.dismissEntity)}">Dismiss</button>`
              : ''
          }
        </div>
      </div>`
      )
      .join('');
  }

  _renderHeroHtml(room) {
    const temp = this._state(room.temp);
    const hum = this._state(room.humidity);
    const aq = room.airQuality ? this._state(room.airQuality) : null;
    const flags = this._roomFlags(room);

    const contactChips = (room.contacts || [])
      .map((c) => {
        const st = this._state(c.entity);
        const open = st?.state === 'on';
        const since =
          c.showLastChanged && st && !['unavailable', 'unknown'].includes(st.state)
            ? fmtRelativeTime(st.last_changed)
            : '';
        return `<span class="contact-badge ${open ? 'open' : ''}"><span class="pip"></span>${esc(c.label)}${
          since ? `<span class="mono contact-since">· ${esc(since)}</span>` : ''
        }</span>`;
      })
      .join('');

    const presenceMeta = room.presence
      ? (() => {
          const ps = this._state(room.presence.entity);
          if (!ps) return '';
          const val = ps.state === 'on' ? 'Active' : ps.state === 'off' ? 'Clear' : ps.state;
          return `<span>${esc(room.presence.label)} · ${esc(val)}</span>`;
        })()
      : '';

    const quickHtml = (room.quickActions || []).length
      ? `<div class="quick-strip">${room.quickActions
          .map(
            (qa, idx) =>
              `<button class="chip-btn" data-qa="${idx}">${esc(qa.label)}</button>`
          )
          .join('')}</div>`
      : '';

    const leftBody = temp
      ? `<div class="hero-temp mono" data-live-temp="${esc(room.temp)}">${fmtNum(temp.state, 1)}<span class="deg">°</span></div>`
      : `<div class="hero-status-big">${esc(
          (room.contacts || [])[0]
            ? this._state(room.contacts[0].entity)?.state === 'on'
              ? 'Door Open'
              : 'Secured'
            : 'Ready'
        )}</div>`;

    const metaLeft = hum
      ? `<span>Humidity</span>`
      : contactChips
      ? contactChips
      : `<span>Status</span>`;
    const metaRight = hum
      ? `<span class="mono" data-live-hum="${esc(room.humidity)}">${fmtNum(hum.state, 0)}%${
          aq && aq.state && !['unknown', 'unavailable'].includes(aq.state)
            ? ` · ${esc(aq.state)}`
            : ''
        }</span>`
      : presenceMeta || `<span class="mono">${flags.hasLight ? 'LIT' : 'CALM'}</span>`;

    const leftCard = `
      <div class="tatami-card ${flags.hasLight ? 'lit' : ''}">
        <div class="room-head-row">
          <h1 class="room-title">${esc(room.name)}</h1>
          ${room.camera?.battery ? `<span class="mono" style="font-size:11.5px;color:var(--ink-2)">${fmtNum(this._state(room.camera.battery)?.state, 0)}%</span>` : ''}
        </div>
        ${leftBody}
        ${quickHtml}
        <div class="meta-foot">${metaLeft}${metaRight}</div>
      </div>`;

    if (room.climate) {
      const cs = this._state(room.climate.entity);
      const hvac = cs?.state || 'off';
      const isOff = ['off', 'unavailable', 'unknown'].includes(hvac);
      const targetTemp = cs?.attributes?.temperature;
      const wfOn = room.climate.windfree && this._state(room.climate.windfree)?.state === 'on';
      const rightCard = `
        <div class="tatami-card ${isOff ? '' : 'cool'}" data-open-sheet="climate" role="button" tabindex="0" aria-label="Open ${esc(room.name)} climate controls" style="cursor:pointer">
          <div class="ac-top">
            <span class="ac-kicker">Climate · ${esc(hvac)}</span>
          </div>
          <div class="ac-setpoint mono ${isOff ? 'off' : ''}">${
            targetTemp != null ? `${fmtNum(targetTemp, 0)}°C` : 'OFF'
          }</div>
          <div class="meta-foot" style="margin-top:4px">
            <span>${wfOn ? 'Wind-Free' : isOff ? 'Standby' : 'Active'}</span>
            <span class="ac-details">Details</span>
          </div>
          <div class="ac-controls">
            <button class="chip-btn step" data-ac-step="-1" aria-label="Decrease temperature">−</button>
            <button class="chip-btn step" data-ac-step="1" aria-label="Increase temperature">+</button>
            ${
              hvac === 'cool' && room.climate.windfree
                ? `<button class="chip-btn ${wfOn ? 'cool-active' : ''}" data-toggle-entity="${esc(room.climate.windfree)}">Quiet</button>`
                : `<button class="chip-btn ${isOff ? '' : 'cool-active'}" data-open-sheet="climate">Mode</button>`
            }
          </div>
        </div>`;
      return `<div class="hero-band">${leftCard}${rightCard}</div>`;
    }

    if ((room.contacts?.length || room.presence) && hum) {
      const openCount = (room.contacts || []).filter((c) => this._state(c.entity)?.state === 'on').length;
      const rightRows = (room.contacts || [])
        .map((c) => {
          const st = this._state(c.entity);
          const open = st?.state === 'on';
          const since =
            c.showLastChanged && st && !['unavailable', 'unknown'].includes(st.state)
              ? fmtRelativeTime(st.last_changed)
              : '';
          return `
            <div class="kv-row">
              <span class="k">${esc(c.label)}</span>
              <span class="v mono" style="color:${open ? 'var(--vermilion-text)' : 'var(--moss)'}">${open ? 'OPEN' : 'SHUT'}${
                since ? `<span style="color:var(--ink-3)"> · ${esc(since)}</span>` : ''
              }</span>
            </div>`;
        })
        .join('');
      const presRow = room.presence
        ? (() => {
            const ps = this._state(room.presence.entity);
            const active = ps?.state === 'on';
            return `
              <div class="kv-row">
                <span class="k">${esc(room.presence.label)}</span>
                <span class="v mono">${active ? 'ACTIVE' : fmtRelativeTime(ps?.last_changed) || 'CLEAR'}</span>
              </div>`;
          })()
        : '';
      const fanRow = room.fan
        ? (() => {
            const fs = this._state(room.fan.entity);
            const on = fs?.state === 'on';
            return `
              <div class="kv-row">
                <span class="k">${esc(room.fan.label)}</span>
                <span class="v mono" style="color:${on ? 'var(--indigo-text)' : 'var(--ink-3)'}">${on ? 'RUNNING' : 'IDLE'}</span>
              </div>`;
          })()
        : '';
      const title = room.contacts?.length ? 'Perimeter' : 'Status';
      let focalText = 'Shut';
      let focalTone = 'ok';
      if (room.contacts?.length) {
        focalText = openCount > 0 ? `${openCount} Open` : 'Shut';
        focalTone = openCount > 0 ? 'open' : 'ok';
      } else if (room.fan) {
        const fanOn = this._state(room.fan.entity)?.state === 'on';
        const timerObj = room.fan.timer ? this._state(room.fan.timer) : null;
        if (timerObj?.state === 'active') {
          focalText = fmtDurationSec(parseTimerRemainingSec(timerObj));
          focalTone = 'cool';
        } else {
          focalText = fanOn ? 'Active' : 'Idle';
          focalTone = fanOn ? 'cool' : '';
        }
      }
      const focalAttr =
        !room.contacts?.length && room.fan?.timer && this._state(room.fan.timer)?.state === 'active'
          ? `data-timer-text="${esc(room.fan.timer)}"`
          : '';
      const rightCard = `
        <div class="tatami-card quiet">
          <div class="stat-k"><span>${title}</span><span class="mono">${flags.hasOpen ? 'OPEN' : 'OK'}</span></div>
          <div class="status-focal mono ${focalTone}" ${focalAttr}>${esc(focalText)}</div>
          <div class="kv-list" style="margin-top:6px">${rightRows}${presRow}${fanRow}</div>
        </div>`;
      return `<div class="hero-band">${leftCard}${rightCard}</div>`;
    }

    return `<div class="hero-band single">${leftCard}</div>`;
  }

  _renderLightRow(l) {
    const st = this._state(l.entity);
    const isOn = st?.state === 'on';
    const unavail = !st || st.state === 'unavailable';
    const isSlider = l.kind !== 'switch';
    const rawBri = st?.attributes?.brightness;
    const pct =
      this._dragging?.entity === l.entity
        ? this._dragging.pct
        : isOn
        ? rawBri != null
          ? Math.max(1, Math.round((rawBri / 255) * 100))
          : 100
        : 0;

    const timerObj = l.timer ? this._state(l.timer) : null;
    const timerActive = timerObj?.state === 'active';
    const circ = 106.8;
    const dashOffset = timerActive
      ? circ * (1 - Math.min(1, parseTimerRemainingSec(timerObj) / parseDurationToSec(timerObj.attributes?.duration)))
      : circ;

    return `
      <div class="dimmer-row ${isOn ? 'is-on' : ''} ${unavail ? 'is-unavail' : ''} ${this._dragging?.entity === l.entity ? 'dragging' : ''}"
           data-light-entity="${esc(l.entity)}"
           data-light-kind="${isSlider ? 'slider' : 'switch'}">
        ${
          isSlider
            ? `<div class="dimmer-fill" style="width:${pct}%"></div>
               <div class="dimmer-rail"><div class="dimmer-rail-fill" style="width:${pct}%"></div></div>
               <div class="dimmer-ticks"></div>`
            : ''
        }
        <div class="dimmer-left">
          <button class="icon-toggle ${l.timer ? 'has-ring' : ''}" data-toggle-entity="${esc(l.entity)}" aria-label="Toggle ${esc(l.label)}">
            ${
              l.timer
                ? `<span class="ring-wrap">
                    <svg class="ring-svg" viewBox="0 0 40 40"><circle cx="20" cy="20" r="17" fill="none" stroke="var(--gold-bar)" stroke-width="2" stroke-dasharray="${circ}" stroke-dashoffset="${dashOffset}" data-timer-ring="${esc(l.timer)}" data-circ="${circ}"/></svg>
                    ${this._svgIcon('bulb', 16)}
                  </span>`
                : this._svgIcon('bulb', 16)
            }
          </button>
          <span class="dimmer-name">${esc(l.label)}</span>
        </div>
        <div class="dimmer-right">
          ${timerActive ? `<span class="mono" style="font-size:12px;color:var(--moss)" data-timer-text="${esc(l.timer)}">${fmtDurationSec(parseTimerRemainingSec(timerObj))}</span>` : ''}
          <span class="dimmer-val mono ${isOn ? '' : 'off'}">${
            unavail ? 'N/A' : isOn ? (isSlider ? `${pct}%` : 'ON') : 'OFF'
          }</span>
        </div>
      </div>`;
  }

  _renderFanRow(fan) {
    const st = this._state(fan.entity);
    const isOn = st?.state === 'on';
    const hasTimer = Boolean(fan.timer || fan.startAutomation);
    const timerObj = fan.timer ? this._state(fan.timer) : null;
    const timerActive = timerObj?.state === 'active';
    const durMin = hasTimer ? fmtNum(this._state(fan.durationInput)?.state ?? 5, 0) : '';
    const circ = 106.8;
    const dashOffset = timerActive
      ? circ * (1 - Math.min(1, parseTimerRemainingSec(timerObj) / parseDurationToSec(timerObj.attributes?.duration)))
      : circ;

    const unavail = !st || st.state === 'unavailable';
    return `
      <div class="dimmer-row ${isOn ? 'fan-on' : ''} ${unavail ? 'is-unavail' : ''}"
           data-fan-entity="${esc(fan.entity)}"
           data-fan-timer="${esc(fan.timer || '')}"
           style="border-color:${isOn ? 'var(--border-cool)' : 'var(--border)'}">
        <div class="dimmer-left">
          <button class="icon-toggle ${hasTimer ? 'has-ring' : ''}" data-toggle-entity="${esc(fan.entity)}" data-cancel-on-off="${esc(fan.timer || '')}" aria-label="Toggle ${esc(fan.label)}">
            ${
              hasTimer
                ? `<span class="ring-wrap">
                    <svg class="ring-svg" viewBox="0 0 40 40">
                      <circle cx="20" cy="20" r="17" fill="none" stroke="var(--ac-kicker)" stroke-width="2"
                              stroke-dasharray="${circ}" stroke-dashoffset="${dashOffset}"
                              data-timer-ring="${esc(fan.timer)}" data-circ="${circ}"/>
                    </svg>
                    <span class="${isOn ? 'spin' : ''}" style="display:inline-flex">${this._svgIcon('fan', 16)}</span>
                  </span>`
                : `<span class="${isOn ? 'spin' : ''}" style="display:inline-flex">${this._svgIcon('fan', 16)}</span>`
            }
          </button>
          <span class="dimmer-name">${esc(fan.label)}</span>
        </div>
        <div class="dimmer-right">
          ${
            hasTimer
              ? timerActive
                ? `<button class="chip-btn cool-active mono" data-open-sheet="fan" data-timer-text="${esc(fan.timer)}">${fmtDurationSec(parseTimerRemainingSec(timerObj))}</button>
                   <button class="chip-btn" data-cancel-timer="${esc(fan.timer)}">Stop</button>`
                : `<button class="chip-btn mono" data-open-sheet="fan" style="display:inline-flex;align-items:center;gap:4px">${durMin}m ${this._svgIcon('chevronDown', 12)}</button>
                   <button class="chip-btn cool-active" data-start-fan-timer="${esc(fan.startAutomation)}">Start</button>`
              : `<span class="dimmer-val mono ${isOn ? 'cool' : 'off'}">${unavail ? 'N/A' : isOn ? 'ON' : 'OFF'}</span>`
          }
        </div>
      </div>`;
  }

  _renderMediaHtml(media) {
    const st = this._state(media.entity);
    const state = st?.state || 'off';
    const isPlaying = state === 'playing';
    const isOff = ['off', 'unavailable', 'unknown'].includes(state);
    const sub = st?.attributes?.media_title || st?.attributes?.app_name || (isOff ? 'Standby' : state);
    return `
      <div class="media-card">
        <div class="media-info">
          <div class="media-title">${esc(media.label)}</div>
          <div class="media-sub">${esc(sub)}</div>
        </div>
        <div class="media-btns">
          <button class="chip-btn" data-media-act="volume_down" data-entity="${esc(media.entity)}" aria-label="Volume down">${this._svgIcon('volDown', 14)}</button>
          <button class="chip-btn" data-media-act="volume_up" data-entity="${esc(media.entity)}" aria-label="Volume up">${this._svgIcon('volUp', 14)}</button>
          <button class="chip-btn ${isPlaying ? 'gold-active' : ''}" data-media-act="media_play_pause" data-entity="${esc(media.entity)}" aria-label="Play or pause">${this._svgIcon(isPlaying ? 'pause' : 'play', 14)}</button>
          <button class="chip-btn ${isOff ? '' : 'gold-active'}" data-media-act="toggle" data-entity="${esc(media.entity)}" aria-label="Power">${this._svgIcon('power', 14)}</button>
        </div>
      </div>`;
  }

  _renderFeedersHtml(feeders) {
    return `<div class="grid-2">${feeders
      .map((f) => {
        const ate = this._state(f.eating)?.state ?? '—';
        const fed = this._state(f.feeding)?.state ?? '—';
        return `
          <div class="tatami-card quiet">
            <div class="feeder-head">
              <div class="feeder-name">
                <span class="feeder-dot" style="background:${esc(f.accent || 'var(--gold)')}"></span>
                <span>${esc(f.name)}</span>
              </div>
              <span class="mono" style="font-size:10.5px;color:var(--ink-3)">RFID</span>
            </div>
            <div class="kv-list">
              <div class="kv-row"><span class="k">Ate today</span><span class="v mono">${esc(ate)}</span></div>
              <div class="kv-row"><span class="k">Fed today</span><span class="v mono">${esc(fed)}</span></div>
            </div>
          </div>`;
      })
      .join('')}</div>`;
  }

  _renderFountainHtml(ft) {
    const pct = Number(this._state(ft.percent)?.state);
    const pctClamped = Number.isFinite(pct) ? Math.min(100, Math.max(0, pct)) : 0;
    const vol = this._state(ft.volume);
    const today = this._state(ft.today);
    const clean = this._state(ft.cleanDays);
    return `
      <div class="tatami-card quiet">
        <div class="stat-k">
          <span>${esc(ft.label || 'Water Fountain')}</span>
          <span class="mono" style="color:var(--indigo-text);font-size:13px">${Number.isFinite(pct) ? `${Math.round(pct)}%` : '—'}</span>
        </div>
        <div class="fountain-bar"><div class="fountain-fill" style="width:${pctClamped}%"></div></div>
        <div class="fountain-metrics">
          <div><div class="fm-k">Remaining</div><div class="fm-v mono">${vol ? `${fmtNum(vol.state, 0)} ${esc(vol.attributes?.unit_of_measurement || 'mL')}` : '—'}</div></div>
          <div><div class="fm-k">Today</div><div class="fm-v mono">${today ? `${fmtNum(today.state, 0)} ${esc(today.attributes?.unit_of_measurement || 'mL')}` : '—'}</div></div>
          <div><div class="fm-k">Clean in</div><div class="fm-v mono">${clean ? `${fmtNum(clean.state, 0)} d` : '—'}</div></div>
        </div>
      </div>`;
  }

  _renderStatsGridHtml(stats) {
    return `<div class="grid-2">${stats
      .map((s) => {
        const st = this._state(s.entity);
        const sec = s.secondaryEntity ? this._state(s.secondaryEntity) : null;
        const unit = s.unit ?? st?.attributes?.unit_of_measurement ?? '';
        const valStr = st
          ? Number.isFinite(Number(st.state))
            ? fmtValUnit(fmtNum(st.state, s.decimals ?? 0), unit)
            : st.state
          : '—';
        const secUnit = s.secondaryUnit ?? sec?.attributes?.unit_of_measurement ?? '';
        const secStr = sec
          ? Number.isFinite(Number(sec.state))
            ? fmtValUnit(fmtNum(sec.state, s.secondaryDecimals ?? 0), secUnit)
            : sec.state
          : '';
        return `
          <div class="stat-cell ${s.room ? 'clickable' : ''}" ${s.room ? `data-nav-room="${esc(s.room)}"` : ''}>
            <div class="stat-k"><span>${esc(s.label)}</span></div>
            <div class="stat-v-row">
              <span class="stat-v mono">${esc(valStr)}</span>
              ${secStr ? `<span class="stat-sub mono ${esc(s.tone || '')}">${esc(secStr)}</span>` : ''}
            </div>
          </div>`;
      })
      .join('')}</div>`;
  }

  _renderChartCardHtml(chart, key) {
    const vals = (chart.entities || [])
      .map((e, i) => {
        const st = this._state(e.entity);
        const u = e.unit ?? st?.attributes?.unit_of_measurement ?? '';
        const color = e.color || (i === 0 ? 'var(--gold)' : 'var(--indigo)');
        const lbl = e.shortLabel ? `<span class="chart-series-lbl">${esc(e.shortLabel)}</span>` : '';
        const valText = st ? esc(fmtValUnit(fmtNum(st.state, e.decimals ?? 1), u)) : '—';
        return `<span class="chart-series-item"><span class="chart-swatch" style="background:${color}"></span>${lbl}<span class="mono" style="color:${color}">${valText}</span></span>`;
      })
      .join('');
    const { svg, minLabel, maxLabel } = this._renderSparklineSvg(chart);
    return `
      <div class="chart-card" data-chart-key="${esc(key)}">
        <div class="chart-head">
          <span class="chart-title">${esc(chart.title)}</span>
          <div class="chart-vals">${vals}</div>
        </div>
        <div class="chart-body">${svg}</div>
        <div class="chart-foot mono">
          <span>-${chart.hours || 12}h</span>
          <span>${minLabel && maxLabel ? `${minLabel} – ${maxLabel}` : ''}</span>
          <span>now</span>
        </div>
      </div>`;
  }

  _renderWeatherHtml(weatherCfg) {
    const w = this._state(weatherCfg.entity);
    const outT = this._state(this._config.outdoor?.temp);
    const outH = this._state(this._config.outdoor?.humidity);
    const tempVal = outT ? fmtNum(outT.state, 1) : w?.attributes?.temperature != null ? fmtNum(w.attributes.temperature, 1) : '—';
    const cond = WEATHER_LABELS[w?.state] || w?.state || 'Outdoor';
    const wind = w?.attributes?.wind_speed != null ? `${fmtNum(w.attributes.wind_speed, 0)} ${w.attributes.wind_speed_unit || 'km/h'}` : '';
    return `
      <div class="weather-card">
        <div>
          <div class="weather-temp mono">${tempVal}°C</div>
          <div class="weather-cond">${esc(cond)}</div>
        </div>
        <div class="weather-meta mono">
          ${outH ? `<span>RH ${fmtNum(outH.state, 0)}%</span>` : ''}
          ${wind ? `<span>Wind ${esc(wind)}</span>` : ''}
        </div>
      </div>`;
  }

  _renderRoomSegments(room, alerts = []) {
    const beforeCam = [];
    const afterCam = [];

    beforeCam.push(this._renderHeroHtml(room));

    // Lights & Fan
    const visibleLights = this._visibleLights(room);
    const hasLights = visibleLights.length > 0;
    const hasFan = Boolean(room.fan);
    if (hasLights || hasFan) {
      const roomControlIds = visibleLights.map((l) => l.entity);
      if (hasFan && room.fan.entity) roomControlIds.push(room.fan.entity);
      const anyRoomActive = this._countLitLights(roomControlIds) > 0;
      const roomTimerIds = [];
      for (const l of visibleLights) {
        if (l.timer) roomTimerIds.push(l.timer);
      }
      if (hasFan && room.fan.timer) roomTimerIds.push(room.fan.timer);
      beforeCam.push(`
        <div class="section-bar">
          <span>${hasFan && !hasLights ? 'Ventilation' : hasFan ? 'Controls' : 'Lighting'}</span>
          <button class="section-action"
                  data-turn-off-all="${esc(roomControlIds.join(','))}"
                  data-cancel-timers="${esc(roomTimerIds.join(','))}"
                  ${anyRoomActive ? '' : 'style="opacity:0.55"'}>ALL OFF</button>
        </div>
        <div class="control-stack">
          ${visibleLights.map((l) => this._renderLightRow(l)).join('')}
          ${hasFan ? this._renderFanRow(room.fan) : ''}
        </div>`);
    }

    // Mobile-only Apartment Pulse 2-cell summary directly after Lighting on primary room
    const hasMobilePulse = room.id === this._config.rooms[0].id && Boolean(this._config.pulseSummary?.length);
    if (hasMobilePulse) {
      const pulseStatus = alerts.length ? `${alerts.length} ACTIVE` : 'NOMINAL';
      afterCam.push(`
        <div class="section-bar mobile-only"><span>Apartment Pulse</span><span class="mono">${esc(pulseStatus)}</span></div>
        <div class="mobile-only">${this._renderStatsGridHtml(this._config.pulseSummary)}</div>`);
    }

    // Cat Feeders & Water Fountain
    if (room.feeders?.length) {
      afterCam.push(`<div class="section-bar"><span>Feeders</span><span class="mono">TODAY</span></div>`);
      afterCam.push(this._renderFeedersHtml(room.feeders));
    }
    if (room.fountain) {
      afterCam.push(this._renderFountainHtml(room.fountain));
    }

    // Media Player (paced cleanly below mobile first-viewport fold when paired with mobile pulse summary)
    if (room.media) {
      const mediaBlock = `
        <div class="section-bar"><span>Media</span><span class="mono">${esc(this._state(room.media.entity)?.state || 'off').toUpperCase()}</span></div>
        ${this._renderMediaHtml(room.media)}`;
      afterCam.push(hasMobilePulse ? `<div class="mobile-below-fold">${mediaBlock}</div>` : mediaBlock);
    }

    // Weather
    if (room.weather) {
      afterCam.push(`<div class="section-bar"><span>Outdoor</span><span class="mono">LIVE</span></div>`);
      afterCam.push(this._renderWeatherHtml(room.weather));
    }

    // Room Stats Grid (e.g. Server Rack — status derived from live alerts & entities)
    if (room.stats?.length) {
      const upsAlert = alerts.find((a) => a.id === 'ups');
      const roomFault = alerts.find((a) => a.room === room.id && a.id !== 'contacts' && a.severity === 'critical');
      const anyStatValid = room.stats.some((s) => {
        const st = this._state(s.entity)?.state;
        return st && !['unavailable', 'unknown'].includes(st);
      });
      const statsBadge = upsAlert
        ? 'ON BATTERY'
        : roomFault
        ? 'ALERT'
        : !anyStatValid
        ? 'OFFLINE'
        : 'ONLINE';
      afterCam.push(`<div class="section-bar"><span>${esc(room.statsTitle || 'Telemetry')}</span><span class="mono">${statsBadge}</span></div>`);
      afterCam.push(this._renderStatsGridHtml(room.stats));
    }

    // Charts
    if (room.charts?.length) {
      afterCam.push(`<div class="section-bar"><span>Trends</span><span class="mono">HISTORY</span></div>`);
      afterCam.push(
        room.charts
          .map((ch, idx) => this._renderChartCardHtml(ch, `room:${room.id}:${idx}`))
          .join('')
      );
    }

    return {
      beforeCam: beforeCam.join(''),
      hasCam: Boolean(room.camera),
      camTitle: room.camera?.title || 'Live Camera',
      afterCam: afterCam.join(''),
    };
  }

  _renderOpsColumnHtml(alerts, activeRoom) {
    const parts = [];
    parts.push(`<div class="section-bar" style="padding-top:0"><span>Apartment Pulse</span><span class="mono">${alerts.length ? `${alerts.length} ACTIVE` : 'NOMINAL'}</span></div>`);
    if (alerts.length) {
      parts.push(`<div class="alerts-stack">${this._renderAlertsHtml(alerts)}</div>`);
    }
    if (this._config.outdoor?.weather) {
      parts.push(this._renderWeatherHtml({ entity: this._config.outdoor.weather }));
    }
    if (this._config.pulseSummary?.length) {
      parts.push(this._renderStatsGridHtml(this._config.pulseSummary));
    }
    if (this._config.opsFeeders?.length && !activeRoom?.feeders?.length) {
      parts.push(`<div class="section-bar"><span>Pet Care</span><span class="mono">TODAY</span></div>`);
      parts.push(this._renderFeedersHtml(this._config.opsFeeders));
    }
    if (this._config.opsCharts?.length) {
      const roomChartEntities = new Set();
      for (const ch of activeRoom?.charts || []) {
        for (const e of ch.entities || []) roomChartEntities.add(e.entity);
      }
      const visibleOpsCharts = this._config.opsCharts
        .map((ch, idx) => ({ ch, idx }))
        .filter(({ ch }) => !(ch.entities || []).every((e) => roomChartEntities.has(e.entity)));
      if (visibleOpsCharts.length) {
        parts.push(
          visibleOpsCharts
            .map(({ ch, idx }) => this._renderChartCardHtml(ch, `ops:${idx}`))
            .join('')
        );
      }
    }
    return parts.join('');
  }

  _renderSheetHtml() {
    if (!this._sheet) return '';
    const room = this._config.rooms.find((r) => r.id === this._sheet.roomId);
    if (!room) return '';

    if (this._sheet.type === 'climate' && room.climate) {
      const c = room.climate;
      const st = this._state(c.entity);
      const hvac = st?.state || 'off';
      const modes = st?.attributes?.hvac_modes || ['off', 'cool', 'heat', 'dry', 'fan_only'];
      const fanModes = st?.attributes?.fan_modes || [];
      const swingModes = st?.attributes?.swing_modes || [];
      const curTemp = st?.attributes?.temperature ?? 23;
      const curFan = st?.attributes?.fan_mode || '';
      const curSwing = st?.attributes?.swing_mode || '';
      const wfOn = c.windfree && this._state(c.windfree)?.state === 'on';
      const ledOn = c.displayLed && this._state(c.displayLed)?.state === 'on';
      const sndOn = c.soundEffect && this._state(c.soundEffect)?.state === 'on';

      return `
        <div class="sheet" role="dialog" aria-label="${esc(room.name)} Climate">
          <div class="sheet-head">
            <span class="sheet-title">${esc(room.name)} A/C</span>
            <button class="sheet-close" data-close-sheet>Close</button>
          </div>
          <div class="tatami-card cool" style="flex-direction:row;align-items:center">
            <div>
              <div class="ac-kicker">Target Temperature</div>
              <div class="ac-setpoint mono" style="margin:4px 0 0">${fmtNum(curTemp, 0)}°C</div>
            </div>
            <div class="ac-controls" style="margin:0">
              <button class="chip-btn step" style="width:40px;height:40px;font-size:18px" data-ac-step="-1">−</button>
              <button class="chip-btn step" style="width:40px;height:40px;font-size:18px" data-ac-step="1">+</button>
            </div>
          </div>
          <div class="section-bar"><span>Operation Mode</span><span class="mono">${esc(fmtLabel(hvac)).toUpperCase()}</span></div>
          <div class="chip-grid">
            ${modes
              .map(
                (m) =>
                  `<button class="chip-btn ${m === hvac ? 'cool-active' : ''}" data-ac-mode="${esc(m)}">${esc(fmtLabel(m))}</button>`
              )
              .join('')}
          </div>
          ${
            fanModes.length
              ? `<div class="section-bar"><span>Fan Speed</span><span class="mono">${esc(fmtLabel(curFan)).toUpperCase()}</span></div>
                 <div class="chip-grid">${fanModes
                   .map(
                     (m) =>
                       `<button class="chip-btn ${m === curFan ? 'cool-active' : ''}" data-ac-fan="${esc(m)}">${esc(fmtLabel(m))}</button>`
                   )
                   .join('')}</div>`
              : ''
          }
          ${
            swingModes.length
              ? `<div class="section-bar"><span>Swing</span><span class="mono">${esc(fmtLabel(curSwing)).toUpperCase()}</span></div>
                 <div class="chip-grid">${swingModes
                   .map(
                     (m) =>
                       `<button class="chip-btn ${m === curSwing ? 'cool-active' : ''}" data-ac-swing="${esc(m)}">${esc(fmtLabel(m))}</button>`
                   )
                   .join('')}</div>`
              : ''
          }
          <div class="section-bar"><span>Unit Options</span><span class="mono">TOGGLES</span></div>
          <div class="chip-grid">
            ${hvac === 'cool' && c.windfree ? `<button class="chip-btn ${wfOn ? 'cool-active' : ''}" data-toggle-entity="${esc(c.windfree)}">Wind-Free: ${wfOn ? 'ON' : 'OFF'}</button>` : ''}
            ${c.displayLed ? `<button class="chip-btn ${ledOn ? 'gold-active' : ''}" data-toggle-entity="${esc(c.displayLed)}">Display LED: ${ledOn ? 'ON' : 'OFF'}</button>` : ''}
            ${c.soundEffect ? `<button class="chip-btn ${sndOn ? 'gold-active' : ''}" data-toggle-entity="${esc(c.soundEffect)}">Beep Sound: ${sndOn ? 'ON' : 'OFF'}</button>` : ''}
          </div>
          <button class="primary-btn ${hvac === 'off' ? '' : 'danger'}" data-toggle-entity="${esc(c.entity)}">
            ${hvac === 'off' ? 'Turn A/C On' : 'Turn A/C Off'}
          </button>
        </div>`;
    }

    if (this._sheet.type === 'fan' && room.fan) {
      const f = room.fan;
      const dur = Math.round(Number(this._state(f.durationInput)?.state ?? 5));
      const rangePct = Math.round(((Math.min(15, Math.max(1, dur)) - 1) / 14) * 100);
      const timerActive = this._state(f.timer)?.state === 'active';
      const presets = f.presets || [5, 10, 15];
      return `
        <div class="sheet" role="dialog" aria-label="Fan Timer">
          <div class="sheet-head">
            <span class="sheet-title">Fan Timer</span>
            <button class="sheet-close" data-close-sheet>Close</button>
          </div>
          <div class="preset-grid">
            ${presets
              .map(
                (m) =>
                  `<button class="preset-btn ${dur === m ? 'selected' : ''}" data-fan-preset="${m}">${m} min</button>`
              )
              .join('')}
          </div>
          <div class="tatami-card quiet" style="gap:10px">
            <div class="stat-k"><span>Custom Duration</span><span class="mono" data-fan-range-label style="color:var(--ac-kicker);font-size:14px">${dur} min</span></div>
            <input type="range" class="tatami-range" min="1" max="15" step="1" value="${dur}" style="--range-pct:${rangePct}%" data-fan-range aria-label="Custom fan timer duration in minutes" />
          </div>
          ${
            timerActive
              ? `<button class="primary-btn danger" data-cancel-timer="${esc(f.timer)}">Cancel Active Timer</button>`
              : `<button class="primary-btn cool" data-start-fan-timer="${esc(f.startAutomation)}" data-fan-start-btn>Start ${dur}-Minute Timer</button>`
          }
        </div>`;
    }

    return '';
  }

  _ensureSkeleton() {
    if (this._skeletonReady) return;
    this.shadowRoot.innerHTML = `
      <style>${STYLES}</style>
      <div class="app">
        <div class="layout">
          <aside class="rail-col" aria-label="Room Navigation" data-region="rail"></aside>
          <main class="main-col">
            <header class="pulse-bar" data-region="pulse"></header>
            <div class="alerts-stack mobile-only" data-region="mobile-alerts"></div>
            <div class="region-stack" data-region="room-before-cam"></div>
            <div class="region-stack" data-region="room-cam"></div>
            <div class="region-stack" data-region="room-after-cam"></div>
          </main>
          <aside class="ops-col" aria-label="Apartment Overview" data-region="ops"></aside>
        </div>
        <nav class="bottom-dock-wrap" aria-label="Rooms">
          <div class="bottom-dock" data-region="dock"></div>
        </nav>
        <div class="sheet-backdrop" aria-hidden="true" data-backdrop></div>
      </div>`;
    this._skeletonReady = true;
    this._bindDelegatedEvents();
  }

  _unmountCamera() {
    const camRegion = this.shadowRoot?.querySelector('[data-region="room-cam"]');
    if (camRegion && camRegion.innerHTML) {
      camRegion.innerHTML = '';
    }
    this._activeCameraNode = null;
    this._mountedCamRoomId = null;
  }

  _syncCameraRegion(room) {
    const camRegion = this.shadowRoot?.querySelector('[data-region="room-cam"]');
    if (!camRegion) return;

    const pageHidden = typeof document !== 'undefined' && document.hidden;
    if (!room.camera || pageHidden || !this.isConnected) {
      if (this._mountedCamRoomId !== null || this._activeCameraNode) {
        this._unmountCamera();
      }
      return;
    }

    const cam = room.camera;
    const hasWebrtc = typeof customElements !== 'undefined' && Boolean(customElements.get('webrtc-camera')) && Boolean(this._hass);

    // If the same room's camera is already mounted in the DOM, never detach/rebuild it!
    if (this._mountedCamRoomId === room.id) {
      if (hasWebrtc && this._activeCameraNode) {
        this._activeCameraNode.hass = this._hass;
        return;
      }
      const statusEl = camRegion.querySelector('[data-cam-status]');
      if (statusEl) {
        statusEl.textContent = this._state(cam.poster)?.state || 'stream ready';
      }
      return;
    }

    // Tear down any previous room's camera cleanly before mounting the newly opened room's stream
    this._unmountCamera();

    camRegion.innerHTML = `
      <div class="section-bar">
        <span>${esc(cam.title || 'Live Camera')}</span>
        <span class="mono">WEBRTC · 16:9</span>
      </div>
      <div class="cam-frame" data-cam-slot="${esc(room.id)}"></div>`;
    const slot = camRegion.querySelector('[data-cam-slot]');

    if (hasWebrtc) {
      const node = document.createElement('webrtc-camera');
      node.className = 'cam-mount';
      node.setConfig({
        poster: cam.poster,
        background: false,
        streams: [
          { url: cam.stream, name: 'WebRTC', mode: 'webrtc', media: 'video,audio' },
          { url: cam.stream, name: 'MSE', mode: 'mse' },
        ],
        digital_zoom: true,
        ui: true,
      });
      node.hass = this._hass;
      this._activeCameraNode = node;
      slot.appendChild(node);
    } else {
      const posterSt = this._state(cam.poster);
      slot.innerHTML = `
        <div class="cam-placeholder">
          <div class="cam-pill-row">
            <span class="live-badge"><span class="live-dot"></span>${esc(cam.title || 'Live Feed')}</span>
            <span class="mono">go2rtc · ${esc(cam.stream)}</span>
          </div>
          <div class="cam-pill-row">
            <span data-cam-status>${esc(posterSt?.state || 'stream ready')}</span>
            <span class="mono">WebRTC / MSE</span>
          </div>
        </div>`;
    }
    this._mountedCamRoomId = room.id;
  }

  _patchCharts() {
    const room = this._config.rooms.find((r) => r.id === this._activeRoomId);
    const lookup = new Map();
    if (room?.charts) {
      room.charts.forEach((ch, idx) => lookup.set(`room:${room.id}:${idx}`, ch));
    }
    (this._config.opsCharts || []).forEach((ch, idx) => lookup.set(`ops:${idx}`, ch));

    this.shadowRoot.querySelectorAll('[data-chart-key]').forEach((card) => {
      const key = card.getAttribute('data-chart-key');
      const ch = lookup.get(key);
      if (!ch) return;
      const { svg, minLabel, maxLabel } = this._renderSparklineSvg(ch);
      const body = card.querySelector('.chart-body');
      if (body) body.innerHTML = svg;
      const foot = card.querySelectorAll('.chart-foot span');
      if (foot[1]) foot[1].textContent = minLabel && maxLabel ? `${minLabel} – ${maxLabel}` : '';
    });
  }

  _patchLive() {
    if (this._dragging) return;
    this._renderAllRegions({ skipSheetIfDragging: true });
  }

  _renderAllRegions(opts = {}) {
    if (!this._config) return;
    this._ensureSkeleton();
    this._syncThemeAttr();

    const root = this.shadowRoot;
    const room = this._config.rooms.find((r) => r.id === this._activeRoomId) || this._config.rooms[0];
    const alerts = this._computeAlerts();
    const allLights = this._allLights();
    const litCount = this._countLitLights(allLights);
    const outTemp = this._state(this._config.outdoor?.temp);
    const outHum = this._state(this._config.outdoor?.humidity);
    const isDark = this.getAttribute('data-theme') !== 'light';

    const pulseText = litCount > 0 ? `${litCount} light${litCount === 1 ? '' : 's'} on` : 'All lights off';
    const outText =
      outTemp != null
        ? `${fmtNum(outTemp.state, 1)}°C${outHum ? ` · ${fmtNum(outHum.state, 0)}%` : ''}`
        : '';

    const railItems = this._config.rooms
      .map((r) => {
        const f = this._roomFlags(r);
        const rt = this._state(r.temp);
        return `
          <button class="rail-btn ${r.id === room.id ? 'active' : ''}" data-nav-room="${esc(r.id)}">
            <span class="rail-btn-l">
              <span class="rail-code mono">${esc(r.code)}</span>
              <span class="rail-name">${esc(r.name)}</span>
            </span>
            <span class="rail-btn-r">
              <span class="dock-pips">
                ${f.hasLight ? '<span class="dpip lit"></span>' : ''}
                ${f.hasClimate ? '<span class="dpip cool"></span>' : ''}
                ${f.hasOpen ? '<span class="dpip open"></span>' : ''}
              </span>
              <span class="mono">${rt ? `${fmtNum(rt.state, 1)}°` : '—'}</span>
            </span>
          </button>`;
      })
      .join('');

    const dockItems = this._config.rooms
      .map((r) => {
        const f = this._roomFlags(r);
        return `
          <button class="dock-btn ${r.id === room.id ? 'active' : ''}" data-nav-room="${esc(r.id)}">
            <span class="mono">${esc(r.code)}</span>
            <span class="dock-pips">
              ${f.hasLight ? '<span class="dpip lit"></span>' : ''}
              ${f.hasClimate ? '<span class="dpip cool"></span>' : ''}
              ${f.hasOpen ? '<span class="dpip open"></span>' : ''}
            </span>
          </button>`;
      })
      .join('');

    const railEl = root.querySelector('[data-region="rail"]');
    railEl.innerHTML = `
      <div class="rail-brand">
        <div class="rail-brand-top">
          <div class="rail-brand-left">
            <button class="theme-btn" data-toggle-sidebar aria-label="Toggle Home Assistant sidebar">
              ${this._svgIcon('menu', 14)}
            </button>
            <span class="rail-title">${esc(this._config.title || 'Apartment')}</span>
          </div>
          <button class="theme-btn" data-toggle-theme aria-label="Toggle dark or light mode">
            ${this._svgIcon(isDark ? 'sun' : 'moon', 14)}
          </button>
        </div>
        <div class="rail-out">
          <span>${esc(pulseText)}</span>
          <span class="mono">${esc(outText)}</span>
        </div>
        ${
          litCount > 0
            ? `<button class="section-action" style="width:100%;padding:7px" data-turn-off-all="${esc(allLights.join(','))}">TURN ALL LIGHTS OFF</button>`
            : ''
        }
      </div>
      <nav class="rail-rooms">${railItems}</nav>
      <div class="rail-legend">
        <span class="legend-item"><span class="dpip lit"></span>Light</span>
        <span class="legend-item"><span class="dpip cool"></span>Climate</span>
        <span class="legend-item"><span class="dpip open"></span>Open</span>
      </div>`;

    const pulseEl = root.querySelector('[data-region="pulse"]');
    pulseEl.innerHTML = `
      <div class="pulse-left">
        <button class="theme-btn" data-toggle-sidebar aria-label="Open Home Assistant sidebar">
          ${this._svgIcon('menu', 14)}
        </button>
        <span class="pulse-dot ${alerts.some((a) => a.severity === 'critical') ? 'alert' : litCount > 0 ? 'lit' : ''}"></span>
        <span>${esc(pulseText)}</span>
      </div>
      <div class="pulse-right">
        ${litCount > 0 ? `<button class="section-action" data-turn-off-all="${esc(allLights.join(','))}">LIGHTS OFF</button>` : ''}
        <span class="mono">${esc(outText)}</span>
        <button class="theme-btn" data-toggle-theme aria-label="Toggle dark or light mode">
          ${this._svgIcon(isDark ? 'sun' : 'moon', 13)}
        </button>
      </div>`;

    root.querySelector('[data-region="mobile-alerts"]').innerHTML = this._renderAlertsHtml(alerts);

    const segs = this._renderRoomSegments(room, alerts);
    root.querySelector('[data-region="room-before-cam"]').innerHTML = segs.beforeCam;
    this._syncCameraRegion(room);
    root.querySelector('[data-region="room-after-cam"]').innerHTML = segs.afterCam;

    root.querySelector('[data-region="ops"]').innerHTML = this._renderOpsColumnHtml(alerts, room);
    root.querySelector('[data-region="dock"]').innerHTML = dockItems;

    if (!(opts.skipSheetIfDragging && this._draggingSheet)) {
      const backdrop = root.querySelector('[data-backdrop]');
      if (this._sheet) {
        const wasOpen = backdrop.classList.contains('open');
        backdrop.innerHTML = this._renderSheetHtml();
        backdrop.setAttribute('aria-hidden', 'false');
        if (!wasOpen) {
          // Force reflow once so slide-up & fade-in animate smoothly on open
          void backdrop.offsetHeight;
          backdrop.classList.add('open');
        }
      } else {
        backdrop.classList.remove('open');
        backdrop.setAttribute('aria-hidden', 'true');
      }
    }
  }

  _bindDelegatedEvents() {
    const root = this.shadowRoot;
    const app = root.querySelector('.app');
    if (!app) return;

    // Single delegated click handler (never re-bound on hass ticks)
    app.addEventListener('click', (e) => {
      const target = e.target;

      // Backdrop click closes sheet
      if (target.hasAttribute && target.hasAttribute('data-backdrop')) {
        this._sheet = null;
        this._renderAllRegions();
        return;
      }

      const closeBtn = target.closest('[data-close-sheet]');
      if (closeBtn) {
        this._sheet = null;
        this._renderAllRegions();
        return;
      }

      const dismissBtn = target.closest('[data-dismiss]');
      if (dismissBtn) {
        e.stopPropagation();
        const eid = dismissBtn.getAttribute('data-dismiss');
        if (eid) this._call('input_boolean', 'turn_on', {}, { entity_id: eid });
        return;
      }

      const sidebarBtn = target.closest('[data-toggle-sidebar]');
      if (sidebarBtn) {
        e.stopPropagation();
        this.dispatchEvent(new CustomEvent('hass-toggle-menu', { bubbles: true, composed: true }));
        return;
      }

      const themeBtn = target.closest('[data-toggle-theme]');
      if (themeBtn) {
        const cur = this.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
        this._themeOverride = cur === 'dark' ? 'light' : 'dark';
        this._renderAllRegions();
        return;
      }

      const offAllBtn = target.closest('[data-turn-off-all]');
      if (offAllBtn) {
        const list = (offAllBtn.getAttribute('data-turn-off-all') || '').split(',').filter(Boolean);
        const byDomain = new Map();
        for (const eid of list) {
          const st = this._state(eid)?.state;
          if (!st || st === 'unavailable' || st === 'unknown') continue;
          const dom = eid.split('.')[0];
          if (!byDomain.has(dom)) byDomain.set(dom, []);
          byDomain.get(dom).push(eid);
        }
        for (const [dom, ids] of byDomain.entries()) {
          this._call(dom, 'turn_off', {}, { entity_id: ids });
        }
        const timers = (offAllBtn.getAttribute('data-cancel-timers') || '').split(',').filter(Boolean);
        for (const tid of timers) {
          if (this._state(tid)?.state === 'active') {
            this._call('timer', 'cancel', {}, { entity_id: tid });
          }
        }
        return;
      }

      const acStepBtn = target.closest('[data-ac-step]');
      if (acStepBtn) {
        e.stopPropagation();
        const room = this._config.rooms.find((r) => r.id === this._activeRoomId);
        if (!room?.climate) return;
        const delta = Number(acStepBtn.getAttribute('data-ac-step'));
        const st = this._state(room.climate.entity);
        const cur = Number(st?.attributes?.temperature ?? 23);
        const next = Math.min(30, Math.max(16, cur + delta));
        this._call('climate', 'set_temperature', { temperature: next }, { entity_id: room.climate.entity });
        return;
      }

      const toggleBtn = target.closest('[data-toggle-entity]');
      if (toggleBtn) {
        e.stopPropagation();
        const eid = toggleBtn.getAttribute('data-toggle-entity');
        if (!eid) return;
        const domain = eid.split('.')[0];
        const wasOn = this._state(eid)?.state === 'on';
        this._call(domain, 'toggle', {}, { entity_id: eid });
        const cancelTid = toggleBtn.getAttribute('data-cancel-on-off');
        if (wasOn && cancelTid && this._state(cancelTid)?.state === 'active') {
          this._call('timer', 'cancel', {}, { entity_id: cancelTid });
        }
        return;
      }

      const qaBtn = target.closest('[data-qa]');
      if (qaBtn) {
        e.stopPropagation();
        const room = this._config.rooms.find((r) => r.id === this._activeRoomId);
        const qa = room?.quickActions?.[Number(qaBtn.getAttribute('data-qa'))];
        if (qa) this._call(qa.domain, qa.service, qa.data || {}, qa.target || null);
        return;
      }

      const acModeBtn = target.closest('[data-ac-mode]');
      if (acModeBtn) {
        const room = this._config.rooms.find((r) => r.id === this._activeRoomId);
        if (room?.climate) {
          this._call('climate', 'set_hvac_mode', { hvac_mode: acModeBtn.getAttribute('data-ac-mode') }, { entity_id: room.climate.entity });
        }
        return;
      }

      const acFanBtn = target.closest('[data-ac-fan]');
      if (acFanBtn) {
        const room = this._config.rooms.find((r) => r.id === this._activeRoomId);
        if (room?.climate) {
          this._call('climate', 'set_fan_mode', { fan_mode: acFanBtn.getAttribute('data-ac-fan') }, { entity_id: room.climate.entity });
        }
        return;
      }

      const acSwingBtn = target.closest('[data-ac-swing]');
      if (acSwingBtn) {
        const room = this._config.rooms.find((r) => r.id === this._activeRoomId);
        if (room?.climate) {
          this._call('climate', 'set_swing_mode', { swing_mode: acSwingBtn.getAttribute('data-ac-swing') }, { entity_id: room.climate.entity });
        }
        return;
      }

      const presetBtn = target.closest('[data-fan-preset]');
      if (presetBtn) {
        const room = this._config.rooms.find((r) => r.id === this._activeRoomId);
        if (room?.fan?.durationInput) {
          this._call('input_number', 'set_value', { value: Number(presetBtn.getAttribute('data-fan-preset')) }, { entity_id: room.fan.durationInput });
        }
        return;
      }

      const startFanBtn = target.closest('[data-start-fan-timer]');
      if (startFanBtn) {
        e.stopPropagation();
        const autoId = startFanBtn.getAttribute('data-start-fan-timer');
        if (autoId) {
          this._call('automation', 'trigger', { skip_condition: false }, { entity_id: autoId });
          if (this._sheet?.type === 'fan') {
            this._sheet = null;
            this._renderAllRegions();
          }
        }
        return;
      }

      const cancelTimerBtn = target.closest('[data-cancel-timer]');
      if (cancelTimerBtn) {
        e.stopPropagation();
        const tid = cancelTimerBtn.getAttribute('data-cancel-timer');
        if (tid) {
          this._call('timer', 'cancel', {}, { entity_id: tid });
          if (this._sheet?.type === 'fan') {
            this._sheet = null;
            this._renderAllRegions();
          }
        }
        return;
      }

      const mediaBtn = target.closest('[data-media-act]');
      if (mediaBtn) {
        const act = mediaBtn.getAttribute('data-media-act');
        const eid = mediaBtn.getAttribute('data-entity');
        if (act && eid) this._call('media_player', act, {}, { entity_id: eid });
        return;
      }

      const openSheetEl = target.closest('[data-open-sheet]');
      if (openSheetEl) {
        const clickedBtn = target.closest('button');
        if (clickedBtn && clickedBtn !== openSheetEl && !clickedBtn.hasAttribute('data-open-sheet')) return;
        const type = openSheetEl.getAttribute('data-open-sheet');
        this._sheet = { type, roomId: this._activeRoomId };
        this._renderAllRegions();
        return;
      }

      const navRoomEl = target.closest('[data-nav-room]');
      if (navRoomEl) {
        const next = navRoomEl.getAttribute('data-nav-room');
        if (next && next !== this._activeRoomId) {
          this._activeRoomId = next;
          this._sheet = null;
          this._renderAllRegions();
        }
        return;
      }

      const alertRoomEl = target.closest('[data-alert-room]');
      if (alertRoomEl) {
        const targetRoom = alertRoomEl.getAttribute('data-alert-room');
        if (targetRoom && targetRoom !== this._activeRoomId) {
          this._activeRoomId = targetRoom;
          this._sheet = null;
          this._renderAllRegions();
        }
        return;
      }

      // Switch-type light row click (non-slider lights)
      const switchRow = target.closest('[data-light-kind="switch"]');
      if (switchRow && !switchRow.classList.contains('is-unavail') && !target.closest('button')) {
        const entity = switchRow.getAttribute('data-light-entity');
        if (entity) this._call(entity.split('.')[0], 'toggle', {}, { entity_id: entity });
        return;
      }

      // Whole-card fan row click (toggles fan cleanly without intercepting right-hand timer buttons)
      const fanRow = target.closest('[data-fan-entity]');
      if (fanRow && !fanRow.classList.contains('is-unavail') && !target.closest('button')) {
        const entity = fanRow.getAttribute('data-fan-entity');
        const timerId = fanRow.getAttribute('data-fan-timer');
        if (entity) {
          const domain = entity.split('.')[0];
          const wasOn = this._state(entity)?.state === 'on';
          this._call(domain, 'toggle', {}, { entity_id: entity });
          if (wasOn && timerId && this._state(timerId)?.state === 'active') {
            this._call('timer', 'cancel', {}, { entity_id: timerId });
          }
        }
      }
    });

    // Keyboard activation for role="button" elements
    app.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const btnLike = e.target.closest('[role="button"]');
      if (btnLike && btnLike.tagName !== 'BUTTON') {
        e.preventDefault();
        btnLike.click();
      }
    });

    // Live fan duration range slider inside sheet
    app.addEventListener('input', (e) => {
      const range = e.target.closest('[data-fan-range]');
      if (!range) return;
      this._draggingSheet = true;
      const val = Number(range.value);
      const rangePct = Math.round(((Math.min(15, Math.max(1, val)) - 1) / 14) * 100);
      range.style.setProperty('--range-pct', `${rangePct}%`);
      const lbl = root.querySelector('[data-fan-range-label]');
      if (lbl) lbl.textContent = `${val} min`;
      const startBtn = root.querySelector('[data-fan-start-btn]');
      if (startBtn) startBtn.textContent = `Start ${val}-Minute Timer`;
    });

    app.addEventListener('change', (e) => {
      const range = e.target.closest('[data-fan-range]');
      if (!range) return;
      this._draggingSheet = false;
      const room = this._config.rooms.find((r) => r.id === this._activeRoomId);
      if (room?.fan?.durationInput) {
        this._call('input_number', 'set_value', { value: Number(range.value) }, { entity_id: room.fan.durationInput });
      }
    });

    // Delegated calibrated direct-scrub pointer capture for horizontal light dimmers
    let dragRow = null;
    let dragEntity = null;
    let startX = 0;
    let startY = 0;
    let moved = false;
    let activeId = null;

    const calcPct = (row, clientX) => {
      const rect = row.getBoundingClientRect();
      const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
      return Math.max(5, Math.min(100, Math.round((ratio * 100) / 5) * 5));
    };

    const updateVisual = (row, pct) => {
      const fill = row.querySelector('.dimmer-fill');
      const railFill = row.querySelector('.dimmer-rail-fill');
      const val = row.querySelector('.dimmer-val');
      if (fill) fill.style.width = `${pct}%`;
      if (railFill) railFill.style.width = `${pct}%`;
      if (val) {
        val.textContent = `${pct}%`;
        val.classList.remove('off');
      }
      row.classList.add('is-on', 'dragging');
    };

    app.addEventListener('pointerdown', (e) => {
      const row = e.target.closest('[data-light-kind="slider"]');
      if (!row || row.classList.contains('is-unavail') || e.target.closest('button')) return;
      dragRow = row;
      dragEntity = row.getAttribute('data-light-entity');
      activeId = e.pointerId;
      startX = e.clientX;
      startY = e.clientY;
      moved = false;
      try {
        row.setPointerCapture(e.pointerId);
      } catch {
        // ignore synthetic events without capture
      }
    });

    app.addEventListener('pointermove', (e) => {
      if (!dragRow || e.pointerId !== activeId) return;
      const dx = Math.abs(e.clientX - startX);
      const dy = Math.abs(e.clientY - startY);
      if (!moved && dx > 10 && dx > dy) moved = true;
      if (moved) {
        const pct = calcPct(dragRow, e.clientX);
        this._dragging = { entity: dragEntity, pct };
        updateVisual(dragRow, pct);
      }
    });

    const finishDrag = (e, cancelled) => {
      if (!dragRow || e.pointerId !== activeId) return;
      const row = dragRow;
      const entity = dragEntity;
      dragRow = null;
      dragEntity = null;
      activeId = null;
      try {
        row.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
      row.classList.remove('dragging');
      const drag = this._dragging;
      this._dragging = null;
      if (cancelled) {
        this._renderAllRegions();
        return;
      }
      if (moved && drag) {
        this._call('light', 'turn_on', { brightness_pct: drag.pct, transition: 0.4 }, { entity_id: entity });
      } else if (entity) {
        this._call('light', 'toggle', {}, { entity_id: entity });
      }
    };

    app.addEventListener('pointerup', (e) => finishDrag(e, false));
    app.addEventListener('pointercancel', (e) => finishDrag(e, true));
  }
}

if (typeof customElements !== 'undefined' && !customElements.get('tatami-home-dashboard')) {
  customElements.define('tatami-home-dashboard', TatamiHomeDashboard);
}

if (typeof window !== 'undefined') {
  window.customCards = window.customCards || [];
  if (!window.customCards.some((c) => c.type === 'tatami-home-dashboard')) {
    window.customCards.push({
      type: 'tatami-home-dashboard',
      name: 'Casa Modular Tatami Dashboard',
      description: 'Bespoke Japanese modular tatami whole-home command dashboard.',
    });
  }
}
