/* Casa Modular Tatami — Entryway Wall Kiosk Dashboard (<tatami-kiosk-dashboard>) */

const FONTS_LINK_ID = 'tatami-kiosk-fonts-v1';
const FONTS_HREF =
  'https://fonts.googleapis.com/css2?family=Hanken+Grotesk:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap';

function ensureFontsLoaded() {
  if (typeof document === 'undefined') return;
  if (!document.getElementById(FONTS_LINK_ID)) {
    const link = document.createElement('link');
    link.id = FONTS_LINK_ID;
    link.rel = 'stylesheet';
    link.href = FONTS_HREF;
    document.head.appendChild(link);
  }
}

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function fmtNum(val, decimals = 1) {
  const n = Number(val);
  if (!Number.isFinite(n)) return '—';
  return n.toFixed(decimals);
}

function fmtRelativeTime(iso) {
  if (!iso) return '';
  const ts = new Date(iso).getTime();
  if (!Number.isFinite(ts)) return '';
  const diff = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

function fmtDurationSec(sec) {
  const s = Math.max(0, Math.ceil(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  const pad = (x) => String(x).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(r)}` : `${pad(m)}:${pad(r)}`;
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

function fmtCondition(state) {
  if (!state || state === 'unknown' || state === 'unavailable') return 'Offline';
  return String(state)
    .replace(/-/g, ' ')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function isUnavailable(st) {
  return !st || st.state === 'unavailable' || st.state === 'unknown';
}

const ICONS = {
  light:
    '<path d="M9 18h6"/><path d="M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7c.7.5 1 1.2 1 2v.3h6v-.3c0-.8.3-1.5 1-2A7 7 0 0 0 12 2Z"/>',
  power: '<path d="M12 3v9"/><path d="M18.4 6.6a9 9 0 1 1-12.8 0"/>',
  door: '<path d="M5 21h14"/><path d="M7 21V4a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1v17"/><circle cx="14" cy="12" r="0.8" fill="currentColor"/>',
  window: '<rect x="4" y="3" width="16" height="18" rx="1"/><path d="M4 12h16"/><path d="M12 3v18"/>',
  fan: '<circle cx="12" cy="12" r="2"/><path d="M12 10c0-3 2.2-5 4.2-4.2C18 6.5 16.5 9.8 14 11"/><path d="M14 12c3 0 5 2.2 4.2 4.2-.7 1.8-4 .3-5.2-2.2"/><path d="M12 14c0 3-2.2 5-4.2 4.2-1.8-.7-.3-4 2.2-5.2"/><path d="M10 12c-3 0-5-2.2-4.2-4.2.7-1.8 4-.3 5.2 2.2"/>',
  cam: '<path d="M15 10l5-3v10l-5-3"/><rect x="3" y="6" width="12" height="12" rx="2"/>',
  expand: '<path d="M15 3h6v6"/><path d="M9 21H3v-6"/><path d="M21 3l-7 7"/><path d="M3 21l7-7"/>',
  close: '<path d="M18 6L6 18"/><path d="M6 6l12 12"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="M4.9 4.9l1.4 1.4"/><path d="M17.7 17.7l1.4 1.4"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="M4.9 19.1l1.4-1.4"/><path d="M17.7 6.3l1.4-1.4"/>',
  moon: '<path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11Z"/>',
  cloud: '<path d="M17.5 19H7a4.5 4.5 0 0 1-.6-8.96A6 6 0 0 1 18 11a4 4 0 0 1-.5 8Z"/>',
  rain: '<path d="M16.5 15H7a4 4 0 0 1-.5-7.96A5.5 5.5 0 0 1 17 8.5a3.5 3.5 0 0 1-.5 6.5Z"/><path d="M8 18l-1 3"/><path d="M12 18l-1 3"/><path d="M16 18l-1 3"/>',
  snow: '<path d="M16.5 15H7a4 4 0 0 1-.5-7.96A5.5 5.5 0 0 1 17 8.5a3.5 3.5 0 0 1-.5 6.5Z"/><circle cx="8.5" cy="19" r="0.9" fill="currentColor"/><circle cx="12.5" cy="20" r="0.9" fill="currentColor"/><circle cx="16.5" cy="19" r="0.9" fill="currentColor"/>',
  alert: '<path d="M12 3L2.5 20h19L12 3Z"/><path d="M12 9v5"/><circle cx="12" cy="17" r="0.8" fill="currentColor"/>',
  shield: '<path d="M12 3l7 3v6c0 4.5-3 7.7-7 9-4-1.3-7-4.5-7-9V6l7-3Z"/><path d="M9 12l2 2 4-4"/>',
  minus: '<path d="M5 12h14"/>',
  plus: '<path d="M12 5v14"/><path d="M5 12h14"/>',
  sliders: '<path d="M4 7h16"/><path d="M4 17h16"/><circle cx="9" cy="7" r="2" fill="currentColor"/><circle cx="15" cy="17" r="2" fill="currentColor"/>',
  bell: '<path d="M6 15v-4a6 6 0 0 1 12 0v4l2 2H4l2-2Z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
  away: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5"/><path d="M21 12H9"/>',
  spark: '<path d="M12 3l2.2 6.2L20 12l-5.8 2.8L12 21l-2.2-6.2L4 12l5.8-2.8L12 3Z"/>',
  thermo: '<path d="M14 14.8V5a2 2 0 0 0-4 0v9.8a4 4 0 1 0 4 0Z"/>',
  menu: '<path d="M4 7h16"/><path d="M4 12h16"/><path d="M4 17h16"/>',
  eye: '<path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z"/><circle cx="12" cy="12" r="2.5"/>',
  refresh: '<path d="M21 12a9 9 0 1 1-2.6-6.4"/><path d="M21 3v6h-6"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  pkg: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3Z"/><path d="M12 12l8-4.5"/><path d="M12 12v9"/><path d="M12 12L4 7.5"/>',
};

function resolveKeyframeUrl(path) {
  if (!path) return '';
  const s = String(path).trim();
  if (s.startsWith('http://') || s.startsWith('https://') || s.startsWith('/local/') || s.startsWith('/api/')) {
    return s;
  }
  if (s.startsWith('/config/www/')) return '/local/' + s.slice('/config/www/'.length);
  if (s.startsWith('www/')) return '/local/' + s.slice('www/'.length);
  return s;
}

function visionCategoryIcon(cat, label) {
  const s = `${cat || ''} ${label || ''}`.toLowerCase();
  if (s.includes('person') || s.includes('people') || s.includes('human') || s.includes('visitor')) return 'user';
  if (s.includes('package') || s.includes('deliver') || s.includes('parcel') || s.includes('box')) return 'pkg';
  return 'eye';
}

function fmtEventClock(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (!Number.isFinite(d.getTime())) return '';
  return d.toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false });
}

function weatherIconName(state) {
  const s = String(state || '').toLowerCase();
  if (s.includes('snow') || s.includes('hail')) return 'snow';
  if (s.includes('rain') || s.includes('pour') || s.includes('lightning')) return 'rain';
  if (s.includes('sunny') || s.includes('clear')) return 'sun';
  return 'cloud';
}

const STYLES = `
  :host {
    display: block;
    width: 100%;
    height: 100dvh;
    overflow: hidden;
    --font-ui: 'Hanken Grotesk', system-ui, -apple-system, sans-serif;
    --font-mono: 'JetBrains Mono', ui-monospace, SFMono-Regular, monospace;

    /* Sumi Dark Palette (default for entryway ambient wall) */
    --bg: #151412;
    --surface: #201D19;
    --surface-2: #1B1916;
    --surface-hover: #27231E;
    --surface-lit: #28221A;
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
    --indigo-text: #CBE1F2;
    --btn-ink-cool: #0E1419;
    --moss: #6E9B7B;
    --moss-soft: rgba(110, 155, 123, 0.14);
    --amber: #DF9E46;
    --amber-bg: rgba(223, 158, 70, 0.12);
    --amber-border: rgba(223, 158, 70, 0.45);
    --amber-text: #F5D5A6;
    --vermilion: #D9534F;
    --vermilion-bg: rgba(217, 83, 79, 0.12);
    --vermilion-border: rgba(217, 83, 79, 0.52);
    --vermilion-text: #F6C6C4;
    --scrim: rgba(12, 11, 9, 0.72);
    --sheet-shadow: 0 -10px 36px rgba(0, 0, 0, 0.55);

    --radius: 4px;
    --radius-sm: 2px;
    --radius-sheet: 6px;
    --ease: cubic-bezier(0.22, 1, 0.36, 1);
  }

  :host([data-theme="light"]) {
    --bg: #F3EFE7;
    --surface: #FAF7F2;
    --surface-2: #ECE7DD;
    --surface-hover: #E6E0D4;
    --surface-lit: #FBF4E5;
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
    --gold-dim: rgba(184, 123, 29, 0.15);
    --gold-soft: rgba(184, 123, 29, 0.09);
    --btn-ink: #FAF7F2;
    --indigo: #2F6891;
    --indigo-text: #1E4968;
    --btn-ink-cool: #FAF7F2;
    --moss: #3B734E;
    --moss-soft: rgba(59, 115, 78, 0.12);
    --amber: #B26C17;
    --amber-bg: rgba(178, 108, 23, 0.10);
    --amber-border: rgba(178, 108, 23, 0.44);
    --amber-text: #7D4A0E;
    --vermilion: #C03935;
    --vermilion-bg: rgba(192, 57, 53, 0.10);
    --vermilion-border: rgba(192, 57, 53, 0.48);
    --vermilion-text: #8B221F;
    --scrim: rgba(28, 26, 23, 0.48);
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

  .svg-ico {
    display: inline-block;
    flex: 0 0 auto;
    stroke: currentColor;
    fill: none;
    stroke-width: 1.8;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  /* =========================================================
     3-COLUMN ZERO-SCROLL WALL KIOSK SHELL (1280x800 PRIMARY)
     ========================================================= */
  .kiosk {
    width: 100%;
    height: 100dvh;
    overflow: hidden;
    background: var(--bg);
    color: var(--ink);
    font-family: var(--font-ui);
    display: grid;
    grid-template-columns: 332px minmax(0, 1fr) 312px;
    gap: 12px;
    padding: 14px;
    position: relative;
  }

  .col {
    display: flex;
    flex-direction: column;
    gap: 12px;
    min-width: 0;
    min-height: 0;
  }

  /* Two-Surface Plane Rule: interactive = --surface, passive = --surface-2 */
  .mod {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: var(--radius);
    padding: 14px;
    display: flex;
    flex-direction: column;
    min-width: 0;
  }

  .mod.quiet {
    background: var(--surface-2);
  }

  .mod.lit {
    background: linear-gradient(180deg, var(--surface-lit) 0%, var(--surface) 100%);
    border-color: var(--border-lit);
  }

  .mod.cool {
    background: var(--surface-cool);
    border-color: var(--border-cool);
  }

  .mod.alert {
    background: var(--vermilion-bg);
    border-color: var(--vermilion-border);
  }

  /* Hairline Section Bar */
  .sec-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding-bottom: 8px;
    border-bottom: 1px solid var(--border-subtle);
    font-size: 12px;
    font-weight: 600;
    color: var(--ink-2);
    letter-spacing: 0.04em;
    flex: 0 0 auto;
  }

  .sec-bar-right {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    font-size: 11.5px;
    font-weight: 500;
  }

  /* =========================================================
     LEFT COLUMN: CLOCK + WEATHER, DOORBELL MONITOR, HALLWAY
     ========================================================= */
  .clock-mod {
    padding: 16px 16px 14px;
    flex: 0 0 auto;
  }

  .clock-top {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 8px;
  }

  .clock-time {
    font-size: 68px;
    line-height: 0.94;
    font-weight: 500;
    letter-spacing: -0.04em;
    color: var(--ink);
  }

  .clock-actions {
    display: flex;
    flex-direction: column;
    gap: 6px;
    align-items: flex-end;
  }

  .ico-btn {
    width: 36px;
    height: 36px;
    border-radius: var(--radius-sm);
    border: 1px solid var(--border);
    background: var(--surface);
    color: var(--ink-2);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    transition: border-color 160ms var(--ease), color 160ms var(--ease), background 160ms var(--ease), transform 90ms var(--ease);
  }

  .ico-btn:hover {
    border-color: var(--gold);
    color: var(--ink);
    background: var(--surface-hover);
  }

  .ico-btn:active {
    transform: scale(0.95);
  }

  .clock-date {
    margin-top: 10px;
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    font-size: 14px;
    color: var(--ink-2);
    font-weight: 500;
  }

  .clock-loc {
    font-size: 11px;
    color: var(--ink-3);
    letter-spacing: 0.06em;
    text-transform: uppercase;
  }

  .wx-band {
    margin-top: 12px;
    padding-top: 12px;
    border-top: 1px solid var(--border-subtle);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
  }

  .wx-left {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .wx-ico {
    color: var(--indigo);
  }

  .wx-temp {
    font-size: 32px;
    line-height: 1;
    font-weight: 500;
    letter-spacing: -0.03em;
    color: var(--ink);
  }

  .wx-right {
    text-align: right;
    font-size: 12.5px;
    line-height: 1.4;
    color: var(--ink-2);
  }

  .wx-sub {
    color: var(--ink-3);
    font-size: 11.5px;
  }

  /* Doorbell Monitor (Compact Battery-Standby 16:9 Module) */
  .cam-mod {
    flex: 0 0 192px;
    min-height: 0;
    padding: 0;
    overflow: hidden;
    background: #100F0D;
  }

  .cam-stage {
    position: relative;
    flex: 1 1 auto;
    min-height: 0;
    background: #100F0D;
    overflow: hidden;
    display: flex;
    flex-direction: column;
  }

  .cam-slot {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
  }

  .cam-mount {
    display: block;
    width: 100%;
    height: 100%;
  }

  .cam-poster-img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    opacity: 0.45;
  }

  .cam-standby {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: flex-end;
    gap: 6px;
    padding: 40px 14px 12px;
    text-align: center;
    cursor: pointer;
    background: linear-gradient(180deg, rgba(26, 24, 21, 0.65) 0%, rgba(16, 15, 13, 0.88) 100%);
    color: #ABA293;
  }

  .cam-live-btn {
    min-height: 36px;
    padding: 0 13px;
    border-radius: var(--radius-sm);
    border: 1px solid #4A4338;
    background: #1B1916;
    color: #EDE8DF;
    font-size: 12px;
    font-weight: 600;
    display: inline-flex;
    align-items: center;
    gap: 7px;
    transition: border-color 150ms var(--ease), color 150ms var(--ease), background 150ms var(--ease), transform 90ms var(--ease);
  }

  /* LLMVision Timeline Module (Left Column Bottom) */
  .vision-mod {
    flex: 1 1 auto;
    min-height: 0;
    overflow: hidden;
  }

  .vision-list {
    flex: 1 1 auto;
    min-height: 0;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    margin-top: 6px;
  }

  .vision-row {
    width: 100%;
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 9px 4px;
    border-bottom: 1px solid var(--border-subtle);
    text-align: left;
    border-radius: var(--radius-sm);
    transition: background 140ms var(--ease);
  }

  .vision-row:last-child {
    border-bottom: none;
  }

  .vision-row:hover {
    background: var(--surface-hover);
  }

  .vision-thumb {
    width: 44px;
    height: 32px;
    border-radius: var(--radius-sm);
    border: 1px solid var(--border);
    background: var(--surface);
    color: var(--ink-2);
    flex: 0 0 auto;
    overflow: hidden;
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }

  .vision-thumb img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }

  .vision-body {
    flex: 1 1 auto;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .vision-top {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 6px;
  }

  .vision-title {
    font-size: 13px;
    font-weight: 500;
    color: var(--ink);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .vision-age {
    font-size: 11px;
    color: var(--ink-3);
    white-space: nowrap;
    flex: 0 0 auto;
  }

  .vision-sub {
    font-size: 11.5px;
    color: var(--ink-3);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .vision-empty {
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 6px;
    text-align: center;
    padding: 16px 10px;
    color: var(--ink-3);
  }

  .vision-empty-title {
    font-size: 13px;
    font-weight: 500;
    color: var(--ink-2);
  }

  .vision-empty-sub {
    font-size: 11.5px;
    line-height: 1.4;
    color: var(--ink-3);
    max-width: 240px;
  }

  .vision-refresh-btn {
    width: 26px;
    height: 26px;
    border-radius: var(--radius-sm);
    border: 1px solid var(--border);
    background: var(--surface);
    color: var(--ink-2);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    transition: border-color 150ms var(--ease), color 150ms var(--ease), transform 90ms var(--ease);
  }

  .vision-refresh-btn:hover {
    border-color: var(--gold);
    color: var(--ink);
  }

  .vision-refresh-btn:active {
    transform: scale(0.94);
  }

  .event-detail-img {
    width: 100%;
    aspect-ratio: 16 / 9;
    object-fit: cover;
    border-radius: var(--radius);
    border: 1px solid var(--border);
    background: #100F0D;
    display: block;
  }

  .event-detail-desc {
    font-size: 14px;
    line-height: 1.5;
    color: var(--ink);
  }

  .cam-standby:hover .cam-live-btn,
  .cam-live-btn:hover {
    border-color: var(--gold);
    color: var(--gold);
    background: #24201A;
  }

  .cam-live-btn:active {
    transform: scale(0.97);
  }

  .cam-fallback {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 8px;
    color: #ABA293;
    background: linear-gradient(180deg, #1A1815 0%, #100F0D 100%);
    padding: 16px;
    text-align: center;
  }

  .cam-fallback-label {
    font-size: 12px;
    letter-spacing: 0.05em;
    color: #EDE8DF;
  }

  .cam-fallback-sub {
    font-size: 11px;
    color: #ABA293;
  }

  .cam-hud {
    position: absolute;
    top: 10px;
    left: 10px;
    right: 10px;
    z-index: 2;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    pointer-events: none;
  }

  .cam-tag {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 4px 8px;
    border-radius: var(--radius-sm);
    background: #151412;
    border: 1px solid #302B24;
    color: #EDE8DF;
    font-size: 11.5px;
    font-weight: 500;
    pointer-events: auto;
  }

  .cam-tag.btn-tag:hover {
    border-color: var(--gold);
    color: var(--gold);
  }

  .pip {
    width: 6px;
    height: 6px;
    border-radius: 1px;
    background: var(--moss);
    display: inline-block;
    flex: 0 0 auto;
  }

  .pip.lit { background: var(--gold); }
  .pip.cool { background: var(--indigo); }
  .pip.warn { background: var(--amber); }
  .pip.err { background: var(--vermilion); }

  .cam-foot {
    flex: 0 0 auto;
    padding: 10px 12px;
    background: var(--surface-2);
    border-top: 1px solid var(--border);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    font-size: 12.5px;
  }

  .cam-foot.open {
    background: var(--vermilion-bg);
    border-top-color: var(--vermilion-border);
  }

  .cam-foot-left {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    font-weight: 500;
    min-width: 0;
  }

  .cam-foot-since {
    color: var(--ink-3);
    font-size: 11.5px;
    white-space: nowrap;
  }

  .hallway-meta {
    font-size: 12.5px;
    color: var(--ink-2);
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: nowrap;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .hallway-strip {
    flex: 0 0 auto;
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 11px 14px;
  }

  .hallway-info {
    display: flex;
    flex-direction: column;
    gap: 3px;
    min-width: 0;
  }

  .hallway-name {
    font-size: 14.5px;
    font-weight: 600;
    color: var(--ink);
  }

  .hallway-sub {
    font-size: 12px;
    color: var(--ink-2);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .switch-btn {
    min-width: 72px;
    min-height: 44px;
    padding: 0 14px;
    border-radius: var(--radius-sm);
    border: 1px solid var(--border);
    background: var(--surface-2);
    color: var(--ink-2);
    font-size: 12.5px;
    font-weight: 600;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    flex: 0 0 auto;
    transition: background 160ms var(--ease), border-color 160ms var(--ease), color 160ms var(--ease);
  }

  .switch-btn:hover {
    background: var(--surface-hover);
    color: var(--ink);
  }

  .switch-btn.on {
    background: var(--gold);
    border-color: var(--gold);
    color: var(--btn-ink);
  }

  /* =========================================================
     CENTER COLUMN: DIRECT UNNESTED PROPORTIONAL SPATIAL PLAN
     ========================================================= */
  .plan-col {
    display: flex;
    flex-direction: column;
    gap: 10px;
    min-width: 0;
    min-height: 0;
  }

  .plan-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 2px 2px 9px;
    border-bottom: 1px solid var(--border);
    flex: 0 0 auto;
  }

  .plan-title {
    font-size: 14px;
    font-weight: 600;
    color: var(--ink);
    letter-spacing: -0.01em;
  }

  .plan-meta {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    font-size: 12px;
    font-weight: 500;
  }

  .plan-grid {
    flex: 1 1 auto;
    min-height: 0;
    display: grid;
    grid-template-columns: 1.08fr 1fr;
    grid-template-rows: 94px minmax(0, 1.18fr) minmax(0, 1.04fr) 88px;
    gap: 10px;
  }

  .mat {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: var(--radius);
    padding: 14px 16px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    min-width: 0;
    min-height: 0;
    cursor: pointer;
    text-align: left;
    transition: border-color 160ms var(--ease), background 160ms var(--ease);
  }

  .mat:hover {
    background: var(--surface-hover);
    border-color: var(--ink-3);
  }

  .mat.lit {
    background: linear-gradient(180deg, var(--surface-lit) 0%, var(--surface) 100%);
    border-color: var(--border-lit);
  }

  .mat.open {
    background: var(--vermilion-bg);
    border-color: var(--vermilion-border);
  }

  .mat.span2 {
    grid-column: 1 / -1;
    flex-direction: row;
    align-items: center;
    gap: 14px;
    padding: 12px 14px;
  }

  .mat-span-main {
    flex: 1 1 auto;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .mat-span-right {
    display: flex;
    align-items: center;
    gap: 12px;
    flex: 0 0 auto;
  }

  .mat-top {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 8px;
  }

  .mat-title-wrap {
    display: inline-flex;
    align-items: baseline;
    gap: 7px;
    min-width: 0;
  }

  .mat-name {
    font-size: 16px;
    font-weight: 600;
    color: var(--ink);
    letter-spacing: -0.015em;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .mat-code {
    font-size: 11px;
    color: var(--ink-3);
    letter-spacing: 0.05em;
  }

  .mat-temp {
    font-size: 40px;
    line-height: 1;
    font-weight: 500;
    letter-spacing: -0.035em;
    color: var(--ink);
    flex: 0 0 auto;
  }

  .mat.span2 .mat-temp {
    font-size: 28px;
  }

  .mat-focal {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 10px;
    margin-top: 10px;
  }

  .mat-hum {
    font-size: 12.5px;
    color: var(--ink-3);
  }

  .mat-sublist {
    display: flex;
    flex-direction: column;
    gap: 4px;
    margin-top: 14px;
  }

  .mat-subrow {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    font-size: 12.5px;
    color: var(--ink-2);
    padding: 6px 0;
    border-top: 1px solid var(--border-subtle);
  }

  .mat-subrow:first-child {
    border-top: none;
    padding-top: 0;
  }

  .mat-subrow-k {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .mat-subrow-v {
    font-size: 11.5px;
    color: var(--ink-3);
    flex: 0 0 auto;
  }

  .mat-subrow.lit .mat-subrow-k { color: var(--ink); font-weight: 500; }
  .mat-subrow.lit .mat-subrow-v { color: var(--gold); font-weight: 600; }
  .mat-subrow.cool .mat-subrow-v { color: var(--indigo-text); font-weight: 600; }
  .mat-subrow.err .mat-subrow-k,
  .mat-subrow.err .mat-subrow-v { color: var(--vermilion-text); font-weight: 600; }

  .mat-pills {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-top: 4px;
  }

  .mat.span2 .mat-pills {
    flex-wrap: nowrap;
    overflow: hidden;
    margin-top: 2px;
  }

  .pill {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 3px 7px;
    border-radius: var(--radius-sm);
    border: 1px solid var(--border);
    background: var(--surface-2);
    color: var(--ink-2);
    font-size: 11.5px;
    font-weight: 500;
    white-space: nowrap;
  }

  .pill.lit {
    border-color: var(--border-lit);
    background: var(--gold-soft);
    color: var(--gold);
  }

  .pill.cool {
    border-color: var(--border-cool);
    background: var(--surface-cool);
    color: var(--indigo-text);
  }

  .pill.ok {
    border-color: rgba(110, 155, 123, 0.38);
    background: var(--moss-soft);
    color: var(--moss);
  }

  .pill.err {
    border-color: var(--vermilion-border);
    background: var(--vermilion-bg);
    color: var(--vermilion-text);
  }

  .mat-foot {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding-top: 9px;
    border-top: 1px solid var(--border-subtle);
    font-size: 12px;
    color: var(--ink-2);
  }

  .mat-toggle {
    min-height: 36px;
    padding: 0 12px;
    border-radius: var(--radius-sm);
    border: 1px solid var(--border);
    background: var(--surface-2);
    color: var(--ink-2);
    font-size: 11.5px;
    font-weight: 600;
    display: inline-flex;
    align-items: center;
    gap: 5px;
    flex: 0 0 auto;
    transition: background 150ms var(--ease), border-color 150ms var(--ease), color 150ms var(--ease), transform 90ms var(--ease);
  }

  .mat-toggle:hover {
    border-color: var(--gold);
    color: var(--ink);
  }

  .mat-toggle:active {
    transform: scale(0.985);
  }

  .mat-toggle.lit {
    border-color: var(--border-lit);
    background: var(--gold-dim);
    color: var(--gold);
  }

  /* =========================================================
     RIGHT COLUMN: PERIMETER LEDGER, CLIMATE, DEPARTURE ACTIONS
     ========================================================= */
  .kv-list {
    display: flex;
    flex-direction: column;
    margin-top: 4px;
  }

  .kv-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 7px 0;
    border-bottom: 1px solid var(--border-subtle);
    font-size: 12.5px;
  }

  .kv-row:last-child {
    border-bottom: none;
    padding-bottom: 0;
  }

  .kv-k {
    display: inline-flex;
    align-items: baseline;
    gap: 6px;
    color: var(--ink-2);
    min-width: 0;
  }

  .kv-k.strong {
    color: var(--ink);
    font-weight: 500;
  }

  .kv-since {
    font-size: 11px;
    color: var(--ink-3);
    white-space: nowrap;
  }

  .kv-v {
    font-size: 11.5px;
    font-weight: 600;
    letter-spacing: 0.03em;
    flex: 0 0 auto;
  }

  .kv-v.ok { color: var(--moss); }
  .kv-v.err { color: var(--vermilion-text); }
  .kv-v.warn { color: var(--amber-text); }

  /* Climate Control */
  .ac-list {
    display: flex;
    flex-direction: column;
    margin-top: 4px;
  }

  .ac-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 9px 0;
    border-bottom: 1px solid var(--border-subtle);
  }

  .ac-row:last-child {
    border-bottom: none;
    padding-bottom: 0;
  }

  .ac-info {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
    text-align: left;
    flex: 1 1 auto;
  }

  .ac-info:hover .ac-name {
    color: var(--indigo-text);
  }

  .ac-name {
    font-size: 13.5px;
    font-weight: 600;
    color: var(--ink);
    transition: color 150ms var(--ease);
  }

  .ac-mode {
    font-size: 11.5px;
    color: var(--ink-3);
  }

  .ac-mode.active {
    color: var(--indigo);
  }

  .ac-val {
    font-size: 21px;
    font-weight: 500;
    letter-spacing: -0.02em;
    color: var(--indigo-text);
    min-width: 44px;
    text-align: right;
  }

  .ac-val.off {
    font-size: 14px;
    color: var(--ink-3);
  }

  .step-grp {
    display: inline-flex;
    gap: 5px;
    flex: 0 0 auto;
  }

  .step-btn {
    width: 40px;
    height: 40px;
    border-radius: var(--radius-sm);
    border: 1px solid var(--border);
    background: var(--surface-2);
    color: var(--ink);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    transition: background 150ms var(--ease), border-color 150ms var(--ease), transform 90ms var(--ease);
  }

  .step-btn:hover:not(:disabled) {
    background: var(--surface-cool-chip);
    border-color: var(--border-cool);
    color: var(--indigo-text);
  }

  .step-btn:active:not(:disabled) {
    transform: scale(0.95);
  }

  .step-btn:disabled {
    opacity: 0.35;
    cursor: default;
  }

  /* Departure & Scenes */
  .actions-mod {
    flex: 1 1 auto;
    min-height: 0;
    justify-content: space-between;
  }

  .actions-stack {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin-top: 10px;
    flex: 1 1 auto;
    justify-content: stretch;
  }

  .act-btn {
    width: 100%;
    flex: 1 1 0;
    min-height: 46px;
    padding: 0 14px;
    border-radius: var(--radius);
    border: 1px solid var(--border);
    background: var(--surface-2);
    color: var(--ink);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    font-size: 14px;
    font-weight: 500;
    transition: background 160ms var(--ease), border-color 160ms var(--ease), color 160ms var(--ease);
  }

  .act-btn:hover {
    background: var(--surface-hover);
    border-color: var(--ink-3);
  }

  .act-btn.gold {
    background: var(--gold);
    border-color: var(--gold);
    color: var(--btn-ink);
    font-weight: 600;
  }

  .act-btn.gold:hover {
    filter: brightness(1.06);
  }

  .act-btn.done {
    border-color: var(--moss);
    background: var(--moss-soft);
    color: var(--moss);
  }

  .act-btn.cool {
    border-color: var(--border-cool);
    background: var(--surface-cool);
    color: var(--indigo-text);
  }

  .act-btn:active:not(:disabled),
  .switch-btn:active,
  .pill-btn:active,
  .preset-btn:active {
    transform: scale(0.985);
  }

  .act-btn:disabled {
    opacity: 0.55;
    cursor: default;
  }

  .act-left {
    display: inline-flex;
    align-items: center;
    gap: 9px;
  }

  .act-badge {
    font-size: 11px;
    letter-spacing: 0.04em;
    opacity: 0.85;
  }

  /* =========================================================
     SLIDE-OVER ROOM / CLIMATE DRAWER (SINGLE ELEVATED SHEET)
     ========================================================= */
  .overlay-backdrop {
    position: fixed;
    inset: 0;
    z-index: 40;
    background: var(--scrim);
    display: flex;
    align-items: center;
    justify-content: flex-end;
    padding: 16px;
    opacity: 0;
    pointer-events: none;
    transition: opacity 200ms var(--ease);
  }

  .overlay-backdrop.open {
    opacity: 1;
    pointer-events: auto;
  }

  .drawer {
    width: 440px;
    max-width: calc(100vw - 32px);
    max-height: calc(100dvh - 32px);
    overflow-y: auto;
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: var(--radius);
    box-shadow: var(--sheet-shadow);
    padding: 18px;
    display: flex;
    flex-direction: column;
    gap: 14px;
    transform: translateX(18px);
    transition: transform 220ms var(--ease);
  }

  .overlay-backdrop.open .drawer {
    transform: translateX(0);
  }

  .drawer-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding-bottom: 12px;
    border-bottom: 1px solid var(--border);
  }

  .drawer-title {
    font-size: 20px;
    font-weight: 600;
    color: var(--ink);
  }

  /* Tactile Calibrated Dimmer Rows inside Drawer */
  .dimmer-list {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .dimmer-row {
    position: relative;
    height: 54px;
    border-radius: var(--radius);
    border: 1px solid var(--border);
    background: var(--surface-2);
    overflow: hidden;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 14px 0 8px;
    user-select: none;
    touch-action: pan-y;
    cursor: pointer;
  }

  .dimmer-row.on {
    border-color: var(--border-lit);
    background: var(--surface-lit);
  }

  .dimmer-fill {
    position: absolute;
    inset: 0 auto 0 0;
    background: var(--gold-dim);
    pointer-events: none;
    transition: width 120ms var(--ease);
  }

  .dimmer-ticks {
    position: absolute;
    inset: auto 0 0 0;
    height: 5px;
    pointer-events: none;
    z-index: 1;
  }

  .dimmer-tick {
    position: absolute;
    bottom: 0;
    width: 1px;
    height: 5px;
    background: var(--border);
  }

  .dimmer-rail {
    position: absolute;
    left: 0;
    bottom: 0;
    height: 3px;
    background: var(--gold-bar);
    pointer-events: none;
    z-index: 2;
    transition: width 120ms var(--ease);
  }

  .dimmer-term {
    position: absolute;
    right: 0;
    bottom: 0;
    width: 2px;
    height: 7px;
    background: var(--gold);
    display: none;
  }

  .dimmer-row.on .dimmer-term,
  .dimmer-row.dragging .dimmer-term {
    display: block;
  }

  .dimmer-row.dragging .dimmer-fill,
  .dimmer-row.dragging .dimmer-rail {
    transition: none;
  }

  .dimmer-left {
    position: relative;
    z-index: 1;
    display: inline-flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
  }

  .dimmer-ico-btn {
    width: 38px;
    height: 38px;
    border-radius: var(--radius-sm);
    border: 1px solid var(--border);
    background: var(--surface);
    color: var(--ink-2);
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }

  .dimmer-row.on .dimmer-ico-btn {
    border-color: var(--border-lit);
    color: var(--gold);
  }

  .dimmer-label {
    font-size: 14px;
    font-weight: 500;
    color: var(--ink);
  }

  .dimmer-val {
    position: relative;
    z-index: 1;
    font-size: 13px;
    font-weight: 600;
    color: var(--ink-2);
  }

  .dimmer-row.on .dimmer-val {
    color: var(--gold);
  }

  .preset-row {
    display: flex;
    gap: 8px;
  }

  .preset-btn {
    flex: 1;
    min-height: 44px;
    border-radius: var(--radius-sm);
    border: 1px solid var(--border);
    background: var(--surface-2);
    color: var(--ink);
    font-size: 13px;
    font-weight: 500;
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }

  .preset-btn.active {
    border-color: var(--border-cool);
    background: var(--surface-cool);
    color: var(--indigo-text);
  }

  .preset-btn.danger {
    border-color: var(--vermilion-border);
    background: var(--vermilion-bg);
    color: var(--vermilion-text);
  }

  .drawer-cam-box {
    position: relative;
    width: 100%;
    aspect-ratio: 16 / 9;
    background: #100F0D;
    border: 1px solid var(--border);
    border-radius: var(--radius);
    overflow: hidden;
  }

  /* =========================================================
     FULL-BLEED AUTO-POP DOORBELL OVERLAY
     ========================================================= */
  .doorbell-overlay {
    position: fixed;
    inset: 0;
    z-index: 60;
    background: var(--scrim);
    padding: 20px;
    display: flex;
    align-items: center;
    justify-content: center;
    opacity: 0;
    pointer-events: none;
    transition: opacity 200ms var(--ease);
  }

  .doorbell-overlay.open {
    opacity: 1;
    pointer-events: auto;
  }

  .doorbell-modal {
    width: 100%;
    max-width: 1120px;
    height: 100%;
    max-height: 740px;
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: var(--radius);
    box-shadow: var(--sheet-shadow);
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }

  .doorbell-modal.alert {
    border-color: var(--vermilion-border);
  }

  .doorbell-bar {
    padding: 14px 18px;
    background: var(--surface-2);
    border-bottom: 1px solid var(--border);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }

  .doorbell-bar-left {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .doorbell-bar-title {
    font-size: 17px;
    font-weight: 600;
    color: var(--ink);
  }

  .doorbell-bar-right {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .doorbell-stage {
    position: relative;
    flex: 1 1 auto;
    min-height: 0;
    background: #0D0C0B;
  }

  .doorbell-foot {
    padding: 12px 18px;
    background: var(--surface-2);
    border-top: 1px solid var(--border);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }

  .doorbell-foot-actions {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .pill-btn {
    min-height: 44px;
    padding: 0 16px;
    border-radius: var(--radius-sm);
    border: 1px solid var(--border);
    background: var(--surface);
    color: var(--ink);
    font-size: 13.5px;
    font-weight: 500;
    display: inline-flex;
    align-items: center;
    gap: 8px;
  }

  .pill-btn:hover {
    background: var(--surface-hover);
  }

  .pill-btn.gold {
    background: var(--gold);
    border-color: var(--gold);
    color: var(--btn-ink);
    font-weight: 600;
  }

  /* =========================================================
     COMPACT TABLET ADAPTATION (1024x600 / 1024x768)
     ========================================================= */
  @media (max-width: 1120px), (max-height: 680px) {
    .kiosk {
      grid-template-columns: 272px minmax(0, 1fr) 264px;
      gap: 9px;
      padding: 10px;
    }
    .col { gap: 9px; }
    .mod { padding: 10px 11px; }
    .clock-mod { padding: 11px 12px; }
    .clock-time { font-size: 52px; }
    .clock-date { margin-top: 6px; font-size: 12.5px; }
    .wx-band { margin-top: 8px; padding-top: 8px; }
    .wx-temp { font-size: 24px; }
    .plan-grid {
      grid-template-rows: 76px minmax(0, 1.15fr) minmax(0, 1fr) 70px;
      gap: 8px;
    }
    .ico-btn { width: 32px; height: 32px; }
    .mat { padding: 8px 10px; }
    .mat-name { font-size: 13.5px; }
    .mat-temp { font-size: 26px; }
    .mat.span2 .mat-temp { font-size: 22px; }
    .mat-focal { margin-top: 4px; }
    .mat-sublist { margin-top: 5px; gap: 2px; }
    .mat-subrow { font-size: 11px; padding: 2px 0; }
    .pill { font-size: 10.5px; padding: 2px 6px; }
    .mat-foot { padding-top: 5px; font-size: 11px; }
    .mat-toggle { min-height: 30px; padding: 0 9px; font-size: 10.5px; }
    .kv-row { padding: 4px 0; font-size: 11.5px; }
    .ac-row { padding: 6px 0; }
    .ac-val { font-size: 18px; }
    .step-btn { width: 34px; height: 34px; }
    .act-btn { min-height: 38px; padding: 0 11px; font-size: 12.5px; }
    .actions-stack { gap: 6px; margin-top: 6px; }
    .switch-btn { min-height: 36px; min-width: 60px; padding: 0 10px; font-size: 11.5px; }
    .cam-mod { flex: 0 0 146px; }
    .cam-standby { padding: 34px 10px 8px; gap: 4px; }
    .cam-live-btn { min-height: 30px; padding: 0 10px; font-size: 11px; }
    .vision-row { padding: 6px 2px; gap: 8px; }
    .vision-thumb { width: 36px; height: 26px; }
    .vision-title { font-size: 12px; }
    .vision-sub { font-size: 10.5px; }
    .hallway-meta { font-size: 11px; gap: 5px; }
    .cam-foot { padding: 7px 10px; font-size: 11.5px; }
  }

  /* =========================================================
     WIDE WALL DISPLAY (1600px+ / 1920x1080)
     ========================================================= */
  @media (min-width: 1560px) {
    .kiosk {
      grid-template-columns: 390px minmax(0, 1fr) 364px;
      gap: 16px;
      padding: 18px;
    }
    .cam-mod { flex: 0 0 228px; }
    .clock-time { font-size: 82px; }
    .mat-name { font-size: 18px; }
    .mat-temp { font-size: 44px; }
    .mat.span2 .mat-temp { font-size: 32px; }
    .act-btn { min-height: 56px; font-size: 15px; }
  }

  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after {
      transition-duration: 0.01ms !important;
      animation-duration: 0.01ms !important;
    }
  }
`;

class TatamiKioskDashboard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._config = null;
    this._hass = null;
    this._skeletonReady = false;
    this._rafPending = false;
    this._themeOverride = null;
    this._clockTick = null;
    this._doorbellTimer = null;
    this._doorbellCountdown = 0;
    this._doorbellOpen = false;
    this._doorbellReason = '';
    this._doorbellManual = false;
    this._prevTriggerStates = new Map();
    this._triggersSeeded = false;
    this._drawer = null; // { type: 'room', roomId } | { type: 'climate', climateIndex } | { type: 'vision', index }
    this._actionFeedback = new Map();
    this._dragging = false;
    this._doorbellNode = null;
    this._doorbellHostMode = null; // 'card' | 'overlay'
    this._drawerCamNode = null;
    this._drawerCamRoomId = null;
    this._visionEvents = [];
    this._visionLoading = false;
    this._visionLastFetch = 0;
    this._visionLastSignal = null;

    this._onKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (this._doorbellOpen) {
          this._closeDoorbellOverlay();
        } else if (this._drawer) {
          this._closeDrawer();
        }
      }
    };

    this._onVisibilityChange = () => {
      if (typeof document !== 'undefined' && document.hidden) {
        this._unmountAllCameras();
      } else if (this._config && this.isConnected) {
        this._syncDoorbellCamera();
        this._syncDrawerCamera();
      }
    };
  }

  static getStubConfig() {
    return { title: 'Entryway', rooms: [] };
  }

  getCardSize() {
    return 12;
  }

  setConfig(config) {
    if (!config || !Array.isArray(config.rooms) || config.rooms.length === 0) {
      throw new Error('tatami-kiosk-dashboard requires a non-empty `rooms` array');
    }
    this._config = config;
    ensureFontsLoaded();
    this._ensureSkeleton();
    this._renderAll();
  }

  set hass(hass) {
    const prevDark = this._hass?.themes?.darkMode;
    this._hass = hass;
    if (!this._config) return;
    if (prevDark !== hass?.themes?.darkMode) {
      this._syncThemeAttr();
    }
    this._checkDoorbellTriggers();
    this._maybeFetchVisionEvents();
    this._ensureSkeleton();
    this._schedulePatch();
  }

  connectedCallback() {
    ensureFontsLoaded();
    this._syncHostChrome();
    this._chromeTimer = setTimeout(() => this._syncHostChrome(), 350);
    if (!this._clockTick) {
      this._clockTick = setInterval(() => this._tickLiveClocks(), 1000);
    }
    if (typeof window !== 'undefined') {
      window.addEventListener('keydown', this._onKeyDown);
    }
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', this._onVisibilityChange);
    }
  }

  disconnectedCallback() {
    if (this._clockTick) {
      clearInterval(this._clockTick);
      this._clockTick = null;
    }
    if (this._doorbellTimer) {
      clearInterval(this._doorbellTimer);
      this._doorbellTimer = null;
    }
    if (this._drawerTimer) {
      clearTimeout(this._drawerTimer);
      this._drawerTimer = null;
    }
    if (this._chromeTimer) {
      clearTimeout(this._chromeTimer);
      this._chromeTimer = null;
    }
    this._unmountAllCameras();
    this._teardownHostChrome();
    if (typeof window !== 'undefined') {
      window.removeEventListener('keydown', this._onKeyDown);
    }
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this._onVisibilityChange);
    }
  }

  _svg(name, size = 16, extraClass = '') {
    const body = ICONS[name] || '';
    return `<svg class="svg-ico ${extraClass}" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true">${body}</svg>`;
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
    huiRoot.style.setProperty('--tatami-kiosk-bg', bg);
    const id = 'tatami-kiosk-chrome';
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
          height: 100dvh !important;
          min-height: 100dvh !important;
          overflow: hidden !important;
          background: var(--tatami-kiosk-bg, #151412) !important;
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
    const styleEl = huiRoot.shadowRoot.getElementById('tatami-kiosk-chrome');
    if (styleEl) styleEl.remove();
    huiRoot.style.removeProperty('--tatami-kiosk-bg');
  }

  _syncThemeAttr() {
    const dark =
      this._themeOverride != null
        ? this._themeOverride === 'dark'
        : this._hass?.themes?.darkMode !== false;
    this.setAttribute('data-theme', dark ? 'dark' : 'light');
    this._syncHostChrome();
  }

  _schedulePatch() {
    if (this._rafPending) return;
    this._rafPending = true;
    const raf = typeof requestAnimationFrame === 'function' ? requestAnimationFrame : (fn) => setTimeout(fn, 16);
    raf(() => {
      this._rafPending = false;
      if (!this._dragging) this._renderAll();
    });
  }

  _tickLiveClocks() {
    if (!this._skeletonReady) return;
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const clockEl = this.shadowRoot.querySelector('[data-live-clock]');
    if (clockEl) clockEl.textContent = `${hh}:${mm}`;

    const dateEl = this.shadowRoot.querySelector('[data-live-date]');
    if (dateEl) {
      dateEl.textContent = now.toLocaleDateString('en-GB', {
        weekday: 'long',
        day: 'numeric',
        month: 'short',
      });
    }

    this.shadowRoot.querySelectorAll('[data-timer-entity]').forEach((el) => {
      const eid = el.getAttribute('data-timer-entity');
      const st = this._state(eid);
      if (st?.state === 'active') {
        el.textContent = fmtDurationSec(parseTimerRemainingSec(st));
      }
    });
  }

  /* =========================================================
     DOORBELL AUTO-POP TRIGGER MONITOR
     ========================================================= */
  _checkDoorbellTriggers() {
    const autoCfg = this._config?.doorbellAutoPop;
    if (!autoCfg || autoCfg.enabled === false) return;
    const triggers = autoCfg.triggers || [];
    if (!triggers.length) return;

    if (!this._triggersSeeded) {
      for (const t of triggers) {
        this._prevTriggerStates.set(t.entity, this._state(t.entity)?.state || null);
      }
      this._triggersSeeded = true;
      return;
    }

    for (const t of triggers) {
      const prev = this._prevTriggerStates.get(t.entity);
      const curr = this._state(t.entity)?.state || null;
      this._prevTriggerStates.set(t.entity, curr);
      if (prev !== 'on' && curr === 'on') {
        const reason = t.label || 'Entryway Activity Detected';
        this._openDoorbellOverlay(reason, false);
        break;
      }
    }
  }

  _openDoorbellOverlay(reason = 'Entryway Doorbell', manual = false) {
    this._doorbellOpen = true;
    this._doorbellReason = reason;
    this._doorbellManual = manual;
    this._doorbellKeepOpen = false;
    const autoDur = Number(this._config?.doorbellAutoPop?.durationSec) || 15;
    const manualDur = Number(this._config?.doorbellAutoPop?.manualDurationSec) || 30;
    this._doorbellCountdown = manual ? manualDur : autoDur;

    if (this._doorbellTimer) {
      clearInterval(this._doorbellTimer);
      this._doorbellTimer = null;
    }

    this._doorbellTimer = setInterval(() => {
      if (this._doorbellCountdown <= 1) {
        this._closeDoorbellOverlay();
      } else {
        this._doorbellCountdown -= 1;
        const el = this.shadowRoot?.querySelector('[data-doorbell-countdown]');
        if (el) el.textContent = `Auto-close in ${this._doorbellCountdown}s`;
      }
    }, 1000);

    this._renderAll();
  }

  _closeDoorbellOverlay() {
    this._doorbellOpen = false;
    this._doorbellManual = false;
    this._doorbellKeepOpen = false;
    this._doorbellCountdown = 0;
    if (this._doorbellTimer) {
      clearInterval(this._doorbellTimer);
      this._doorbellTimer = null;
    }
    this._renderAll();
  }

  _keepDoorbellOpen() {
    this._doorbellKeepOpen = true;
    this._doorbellCountdown = 0;
    if (this._doorbellTimer) {
      clearInterval(this._doorbellTimer);
      this._doorbellTimer = null;
    }
    this._renderAll();
  }

  _resetDrawerTimer() {
    if (this._drawerTimer) {
      clearTimeout(this._drawerTimer);
      this._drawerTimer = null;
    }
    if (!this._drawer) return;
    const sec = Number(this._config?.drawerTimeoutSec) || 15;
    this._drawerTimer = setTimeout(() => {
      if (!this._dragging) this._closeDrawer();
    }, sec * 1000);
  }

  _openRoomDrawer(roomId) {
    this._drawer = { type: 'room', roomId };
    this._resetDrawerTimer();
    this._renderAll();
  }

  _openClimateDrawer(index) {
    this._drawer = { type: 'climate', climateIndex: index };
    this._resetDrawerTimer();
    this._renderAll();
  }

  _openVisionDrawer(index) {
    this._drawer = { type: 'vision', index };
    this._resetDrawerTimer();
    this._renderAll();
  }

  async _maybeFetchVisionEvents(force = false) {
    const cfg = this._config?.visionEvents;
    if (!cfg || cfg.enabled === false || !this._hass) return;

    const calSt = cfg.entity ? this._state(cfg.entity) : null;
    const signal = calSt
      ? `${calSt.last_updated || ''}|${calSt.attributes?.starts || ''}|${calSt.attributes?.title || ''}`
      : '';
    const now = Date.now();
    const stale = now - this._visionLastFetch > 60000;

    if (!force && this._visionLoading) return;
    if (!force && this._visionLastFetch > 0 && signal === this._visionLastSignal && !stale) return;

    this._visionLastSignal = signal;
    this._visionLastFetch = now;

    if (typeof this._hass.callWS === 'function') {
      this._visionLoading = true;
      try {
        const svcData = {
          limit: Number(cfg.limit) || 6,
          include_no_activity: Boolean(cfg.includeNoActivity),
        };
        if (Array.isArray(cfg.cameras) && cfg.cameras.length) svcData.cameras = cfg.cameras;
        const resp = await this._hass.callWS({
          type: 'call_service',
          domain: 'llmvision',
          service: 'get_events',
          service_data: svcData,
          return_response: true,
        });
        const list = resp?.response?.events || resp?.events;
        if (Array.isArray(list)) {
          this._visionEvents = list;
          this._visionLoading = false;
          this._schedulePatch();
          return;
        }
      } catch (_err) {
        // Fall through to calendar state attribute fallback
      }
      this._visionLoading = false;
    }

    // Fallback: single most-recent event from calendar.llm_vision_timeline attributes
    if (calSt?.attributes?.title) {
      this._visionEvents = [
        {
          uid: 'latest',
          title: calSt.attributes.title,
          description: calSt.attributes.description || '',
          start: calSt.attributes.starts || calSt.last_updated,
          end: calSt.attributes.ends || '',
          key_frame: calSt.attributes.key_frame || '',
          camera_name: calSt.attributes.camera_name || '',
          category: '',
          label: '',
        },
      ];
      this._schedulePatch();
    }
  }

  _closeDrawer() {
    if (this._drawerTimer) {
      clearTimeout(this._drawerTimer);
      this._drawerTimer = null;
    }
    this._unmountDrawerCamera();
    this._drawer = null;
    this._renderAll();
  }

  /* =========================================================
     PERSISTENT WEBRTC CAMERA LIFECYCLE
     ========================================================= */
  _unmountAllCameras() {
    this._unmountDoorbellCamera();
    this._unmountDrawerCamera();
  }

  _unmountDoorbellCamera() {
    if (this._doorbellNode?.parentNode) {
      this._doorbellNode.parentNode.removeChild(this._doorbellNode);
    }
    this._doorbellNode = null;
    this._doorbellHostMode = null;
  }

  _unmountDrawerCamera() {
    if (this._drawerCamNode?.parentNode) {
      this._drawerCamNode.parentNode.removeChild(this._drawerCamNode);
    }
    this._drawerCamNode = null;
    this._drawerCamRoomId = null;
  }

  _syncDoorbellCamera() {
    const cam = this._config?.doorbell;
    if (!cam) return;
    const pageHidden = typeof document !== 'undefined' && document.hidden;

    // Resting card NEVER runs a continuous WebRTC stream (preserves doorbell battery).
    const cardSlot = this.shadowRoot?.querySelector('[data-doorbell-card-slot]');
    if (cardSlot) {
      const posterSt = this._state(cam.poster);
      const pic = posterSt?.attributes?.entity_picture || '';
      const motionSt = this._state(cam.motion);
      const motionAgo = !isUnavailable(motionSt) ? fmtRelativeTime(motionSt.last_changed) : '';
      const statusSub = motionAgo ? `Last motion ${motionAgo} · Battery standby` : 'Battery standby · Auto-pops on activity';
      cardSlot.innerHTML = `
        ${pic ? `<img class="cam-poster-img" src="${esc(pic)}" alt="${esc(cam.title || 'Entryway Doorbell')}" />` : ''}
        <div class="cam-standby" data-expand-doorbell role="button" tabindex="0" aria-label="Open live doorbell stream">
          <span class="cam-live-btn">${this._svg('cam', 14)}<span>Open Live Feed</span></span>
          <div class="cam-fallback-sub">${esc(statusSub)}</div>
        </div>`;
    }

    // Only mount live WebRTC inside the full-bleed overlay when explicitly opened or auto-popped.
    if (!this._doorbellOpen || pageHidden || !this.isConnected) {
      this._unmountDoorbellCamera();
      return;
    }

    const overlaySlot = this.shadowRoot?.querySelector('[data-doorbell-overlay-slot]');
    if (!overlaySlot) return;

    const hasWebrtc =
      typeof customElements !== 'undefined' &&
      Boolean(customElements.get('webrtc-camera')) &&
      Boolean(this._hass);

    if (!hasWebrtc) {
      const posterSt = this._state(cam.poster);
      const stateText = posterSt?.state ? fmtCondition(posterSt.state) : 'Stream Ready';
      overlaySlot.innerHTML = `
        <div class="cam-fallback">
          ${this._svg('cam', 28)}
          <div class="cam-fallback-label mono">${esc(cam.title || 'Entryway Doorbell')} · ${esc(stateText)}</div>
          <div class="cam-fallback-sub">Live WebRTC stream connects on demand and disconnects on close</div>
        </div>`;
      return;
    }

    if (!this._doorbellNode) {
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
      this._doorbellNode = node;
    }

    this._doorbellNode.hass = this._hass;

    if (this._doorbellHostMode !== 'overlay' || this._doorbellNode.parentNode !== overlaySlot) {
      overlaySlot.innerHTML = '';
      overlaySlot.appendChild(this._doorbellNode);
      this._doorbellHostMode = 'overlay';
    }
  }

  _syncDrawerCamera() {
    if (this._drawer?.type !== 'room') {
      this._unmountDrawerCamera();
      return;
    }
    const room = (this._config?.rooms || []).find((r) => r.id === this._drawer.roomId);
    if (!room?.camera) {
      this._unmountDrawerCamera();
      return;
    }
    const slot = this.shadowRoot?.querySelector('[data-drawer-cam-slot]');
    if (!slot) return;

    const hasWebrtc =
      typeof customElements !== 'undefined' &&
      Boolean(customElements.get('webrtc-camera')) &&
      Boolean(this._hass);

    if (!hasWebrtc) {
      slot.innerHTML = `
        <div class="cam-fallback">
          ${this._svg('cam', 24)}
          <div class="cam-fallback-label mono">${esc(room.camera.title || 'Room Camera')}</div>
          <div class="cam-fallback-sub">WebRTC stream available in Home Assistant</div>
        </div>`;
      return;
    }

    if (this._drawerCamRoomId === room.id && this._drawerCamNode) {
      this._drawerCamNode.hass = this._hass;
      if (this._drawerCamNode.parentNode !== slot) {
        slot.innerHTML = '';
        slot.appendChild(this._drawerCamNode);
      }
      return;
    }

    this._unmountDrawerCamera();
    const node = document.createElement('webrtc-camera');
    node.className = 'cam-mount';
    node.setConfig({
      poster: room.camera.poster,
      background: false,
      streams: [
        { url: room.camera.stream, name: 'WebRTC', mode: 'webrtc', media: 'video,audio' },
        { url: room.camera.stream, name: 'MSE', mode: 'mse' },
      ],
      digital_zoom: true,
      ui: true,
    });
    node.hass = this._hass;
    this._drawerCamNode = node;
    this._drawerCamRoomId = room.id;
    slot.innerHTML = '';
    slot.appendChild(node);
  }

  /* =========================================================
     AGGREGATIONS & HELPERS
     ========================================================= */
  _allLights() {
    if (Array.isArray(this._config?.allLights) && this._config.allLights.length) {
      return this._config.allLights;
    }
    const out = [];
    for (const r of this._config?.rooms || []) {
      for (const l of r.lights || []) out.push(l.entity);
    }
    return out;
  }

  _visibleLights(room) {
    return (room?.lights || []).filter((l) => !l.hideWhenUnavailable || !isUnavailable(this._state(l.entity)));
  }

  _callByDomain(service, entities) {
    const byDomain = new Map();
    for (const eid of entities || []) {
      if (!eid) continue;
      const dom = eid.split('.')[0];
      if (!byDomain.has(dom)) byDomain.set(dom, []);
      byDomain.get(dom).push(eid);
    }
    for (const [dom, ids] of byDomain.entries()) {
      this._call(dom, service, { entity_id: ids });
    }
  }

  _litLights(entities) {
    return (entities || []).filter((eid) => this._state(eid)?.state === 'on');
  }

  _lightPct(st) {
    if (!st || st.state !== 'on') return 0;
    const br = st.attributes?.brightness;
    if (typeof br === 'number') return Math.max(1, Math.round((br / 255) * 100));
    return 100;
  }

  _computeSafetyStatus() {
    const s = this._config?.safety || {};
    const leakHit = (s.leaks || []).find((eid) => this._state(eid)?.state === 'on');
    const upsOutage =
      (s.upsOutage && this._state(s.upsOutage)?.state === 'on') ||
      (s.upsMains && this._state(s.upsMains)?.state === 'off');
    const upsBatt = s.upsBattery ? this._state(s.upsBattery) : null;
    const nasAlert = s.nasSecurity && this._state(s.nasSecurity)?.state === 'on';

    if (leakHit) return { severity: 'err', text: 'WATER LEAK' };
    if (upsOutage) return { severity: 'err', text: `UPS ${upsBatt ? fmtNum(upsBatt.state, 0) + '%' : 'BAT'}` };
    if (nasAlert) return { severity: 'err', text: 'NAS ALERT' };
    const battStr = upsBatt && !isUnavailable(upsBatt) ? `${fmtNum(upsBatt.state, 0)}%` : 'OK';
    return { severity: 'ok', text: `DRY · ${battStr}` };
  }

  /* =========================================================
     RENDERING
     ========================================================= */
  _ensureSkeleton() {
    if (this._skeletonReady) return;
    this.shadowRoot.innerHTML = `
      <style>${STYLES}</style>
      <div class="kiosk">
        <aside class="col" aria-label="Time, Weather, Doorbell, and Vision Events">
          <section class="mod quiet clock-mod" data-region="clock"></section>
          <section class="mod cam-mod" aria-label="Entryway Doorbell">
            <div class="cam-stage">
              <div class="cam-hud" data-region="cam-hud"></div>
              <div class="cam-slot" data-doorbell-card-slot></div>
            </div>
            <div class="cam-foot" data-region="cam-foot"></div>
          </section>
          <section class="mod quiet vision-mod" aria-label="LLMVision Events" data-region="vision"></section>
        </aside>

        <main class="plan-col" aria-label="Apartment Spatial Plan">
          <header class="plan-header" data-region="plan-header"></header>
          <div class="plan-grid" data-region="plan-grid"></div>
        </main>

        <aside class="col" aria-label="Perimeter, Climate, and Departure">
          <section class="mod quiet" data-region="perimeter"></section>
          <section class="mod" data-region="climate"></section>
          <section class="mod actions-mod" data-region="actions"></section>
        </aside>

        <div class="overlay-backdrop" data-drawer-backdrop aria-hidden="true">
          <div class="drawer" role="dialog" aria-modal="true" data-region="drawer"></div>
        </div>

        <div class="doorbell-overlay" data-doorbell-overlay aria-hidden="true">
          <div class="doorbell-modal" role="dialog" aria-modal="true" data-doorbell-modal>
            <div class="doorbell-bar" data-region="doorbell-bar"></div>
            <div class="doorbell-stage">
              <div class="cam-slot" data-doorbell-overlay-slot></div>
            </div>
            <div class="doorbell-foot" data-region="doorbell-foot"></div>
          </div>
        </div>
      </div>`;
    this._skeletonReady = true;
    this._bindEvents();
  }

  _renderClockRegion() {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const dateStr = now.toLocaleDateString('en-GB', {
      weekday: 'long',
      day: 'numeric',
      month: 'short',
    });

    const out = this._config.outdoor || {};
    const tempSt = this._state(out.temp);
    const humSt = this._state(out.humidity);
    const wxSt = this._state(out.weather);
    const cond = fmtCondition(wxSt?.state);
    const wxIcon = weatherIconName(wxSt?.state);
    const tempNum = !isUnavailable(tempSt)
      ? `${fmtNum(tempSt.state, 1)}°`
      : wxSt?.attributes?.temperature != null
      ? `${fmtNum(wxSt.attributes.temperature, 1)}°`
      : '—';
    const humNum = !isUnavailable(humSt)
      ? `${fmtNum(humSt.state, 0)}% RH`
      : wxSt?.attributes?.humidity != null
      ? `${fmtNum(wxSt.attributes.humidity, 0)}% RH`
      : '';
    const fc = Array.isArray(wxSt?.attributes?.forecast) ? wxSt.attributes.forecast[0] : null;
    const hiLo =
      fc && fc.temperature != null
        ? `H ${fmtNum(fc.temperature, 0)}°${fc.templow != null ? ` · L ${fmtNum(fc.templow, 0)}°` : ''}`
        : wxSt?.attributes?.wind_speed != null
        ? `Wind ${fmtNum(wxSt.attributes.wind_speed, 0)} km/h`
        : '';

    const isDark = this.getAttribute('data-theme') !== 'light';

    return `
      <div class="clock-top">
        <div class="clock-time mono" data-live-clock>${hh}:${mm}</div>
        <div class="clock-actions">
          <button class="ico-btn" data-toggle-theme aria-label="Switch color theme" title="Toggle theme">
            ${this._svg(isDark ? 'sun' : 'moon', 15)}
          </button>
          <button class="ico-btn" data-toggle-sidebar aria-label="Toggle Home Assistant sidebar" title="Home Assistant sidebar">
            ${this._svg('menu', 15)}
          </button>
        </div>
      </div>
      <div class="clock-date">
        <span data-live-date>${esc(dateStr)}</span>
        <span class="clock-loc mono">${esc(this._config.location || 'Entryway')}</span>
      </div>
      <div class="wx-band">
        <div class="wx-left">
          ${this._svg(wxIcon, 24, 'wx-ico')}
          <div class="wx-temp mono">${esc(tempNum)}</div>
        </div>
        <div class="wx-right">
          <div>${esc(cond)}</div>
          <div class="wx-sub mono">${esc([humNum, hiLo].filter(Boolean).join(' · ') || 'Outdoor')}</div>
        </div>
      </div>`;
  }

  _renderDoorbellChrome() {
    const cam = this._config.doorbell || {};
    const battSt = this._state(cam.battery);
    const motionSt = this._state(cam.motion);
    const motionOn = motionSt?.state === 'on';
    const battText = !isUnavailable(battSt) ? `${fmtNum(battSt.state, 0)}%` : '';

    const hudHtml = `
      <span class="cam-tag">
        <span class="pip ${motionOn ? 'err' : ''}"></span>
        <span>${esc(cam.title || 'Entryway Doorbell')}</span>
        ${motionOn ? '<span class="mono" style="color:var(--vermilion-text)">MOTION</span>' : ''}
      </span>
      <span style="display:inline-flex;gap:6px;align-items:center">
        ${battText ? `<span class="cam-tag mono">${esc(battText)}</span>` : ''}
        <button class="cam-tag btn-tag" data-expand-doorbell aria-label="Expand doorbell camera">
          ${this._svg('expand', 13)}
        </button>
      </span>`;

    const mainDoor = this._config.mainDoor || {};
    const doorSt = this._state(mainDoor.entity);
    const doorOpen = doorSt?.state === 'on';
    const doorSince = !isUnavailable(doorSt) ? fmtRelativeTime(doorSt.last_changed) : '';

    const footHtml = `
      <span class="cam-foot-left">
        <span class="pip ${doorOpen ? 'err' : ''}"></span>
        <span>${esc(mainDoor.label || 'Main Door')}</span>
        <span class="mono" style="color:${doorOpen ? 'var(--vermilion-text)' : 'var(--moss)'}">${
          doorOpen ? 'OPEN' : isUnavailable(doorSt) ? 'OFFLINE' : 'SHUT'
        }</span>
      </span>
      <span class="cam-foot-since mono">${esc(doorSince || '—')}</span>`;

    return { hudHtml, footHtml, doorOpen };
  }

  _renderVisionRegion() {
    const cfg = this._config.visionEvents || {};
    const title = cfg.title || 'Vision Events';
    const events = this._visionEvents || [];
    const countLabel = events.length ? `${events.length} RECENT` : 'IDLE';

    const listHtml = events.length
      ? `<div class="vision-list">${events
          .slice(0, Number(cfg.limit) || 6)
          .map((ev, idx) => {
            const thumb = resolveKeyframeUrl(ev.key_frame);
            const ico = visionCategoryIcon(ev.category, ev.label || ev.title);
            const ago = fmtRelativeTime(ev.start);
            const subParts = [ev.camera_name, ev.description].filter(Boolean);
            return `
              <button class="vision-row" data-open-vision="${idx}" aria-label="Inspect event: ${esc(ev.title || 'Camera event')}">
                <span class="vision-thumb">
                  ${thumb ? `<img src="${esc(thumb)}" alt="" loading="lazy" />` : this._svg(ico, 15)}
                </span>
                <span class="vision-body">
                  <span class="vision-top">
                    <span class="vision-title">${esc(ev.title || 'Camera Event')}</span>
                    <span class="vision-age mono">${esc(ago || '—')}</span>
                  </span>
                  <span class="vision-sub">${esc(subParts.join(' · ') || 'No summary')}</span>
                </span>
              </button>`;
          })
          .join('')}</div>`
      : `<div class="vision-empty">
           ${this._svg('eye', 22)}
           <div class="vision-empty-title">No Vision Events Yet</div>
           <div class="vision-empty-sub">AI camera summaries from LLMVision appear here as activity is recorded.</div>
         </div>`;

    return `
      <div class="sec-bar">
        <span>${esc(title)}</span>
        <span class="sec-bar-right mono">
          <span>${esc(countLabel)}</span>
          <button class="vision-refresh-btn" data-refresh-vision aria-label="Refresh LLMVision events" title="Refresh events">
            ${this._svg('refresh', 12)}
          </button>
        </span>
      </div>
      ${listHtml}`;
  }

  _renderHallwayQuick() {
    const q = this._config.hallwayQuick || {};
    const lightSt = this._state(q.light);
    const lightOn = lightSt?.state === 'on';
    const motionSt = this._state(q.motion);
    const motionOn = motionSt?.state === 'on';
    const timerSt = this._state(q.timer);
    const timerActive = timerSt?.state === 'active';

    let sub = 'Motion clear';
    if (timerActive) {
      sub = `Auto-off in <span class="mono" data-timer-entity="${esc(q.timer)}">${fmtDurationSec(
        parseTimerRemainingSec(timerSt)
      )}</span>`;
    } else if (motionOn) {
      sub = 'Motion active now';
    } else if (!isUnavailable(motionSt)) {
      const ago = fmtRelativeTime(motionSt.last_changed);
      sub = ago ? `Motion clear · ${esc(ago)}` : 'Motion clear';
    }

    return {
      isLit: lightOn,
      html: `
        <div class="hallway-info">
          <div class="hallway-name">${esc(q.label || 'Hallway Light')}</div>
          <div class="hallway-sub">${sub}</div>
        </div>
        <button class="switch-btn ${lightOn ? 'on' : ''}" data-toggle-entity="${esc(q.light)}" aria-pressed="${lightOn}">
          ${this._svg('light', 14)}
          <span class="mono">${lightOn ? 'ON' : 'OFF'}</span>
        </button>`,
    };
  }

  _renderRoomMat(room) {
    const tempSt = this._state(room.temp);
    const tempText = !isUnavailable(tempSt) ? `${fmtNum(tempSt.state, 1)}°` : '';
    const lights = this._visibleLights(room);
    const litLights = lights.filter((l) => this._state(l.entity)?.state === 'on');
    const isLit = litLights.length > 0;
    const contacts = room.contacts || [];
    const openContacts = contacts.filter((c) => this._state(c.entity)?.state === 'on');
    const hasOpen = openContacts.length > 0;
    const climateSt = room.climate ? this._state(room.climate.entity) : null;
    const climateOn = climateSt && !['off', 'unavailable', 'unknown'].includes(climateSt.state);
    const fanSt = room.fan ? this._state(room.fan.entity) : null;
    const fanOn = fanSt?.state === 'on';
    const fanTimerSt = room.fan?.timer ? this._state(room.fan.timer) : null;
    const fanTimerActive = fanTimerSt?.state === 'active';

    const pills = [];
    for (const c of openContacts) {
      const since = fmtRelativeTime(this._state(c.entity)?.last_changed);
      pills.push(
        `<span class="pill err">${this._svg('window', 12)}<span>${esc(c.label)} OPEN${since ? ` · ${esc(since)}` : ''}</span></span>`
      );
    }
    for (const l of litLights.slice(0, 2)) {
      const st = this._state(l.entity);
      const pct = l.kind === 'slider' ? ` ${this._lightPct(st)}%` : ' ON';
      pills.push(`<span class="pill lit">${this._svg('light', 12)}<span>${esc(l.label)}${pct}</span></span>`);
    }
    if (litLights.length > 2) {
      pills.push(`<span class="pill lit mono">+${litLights.length - 2} more</span>`);
    }
    if (climateOn) {
      const tgt = climateSt.attributes?.temperature;
      pills.push(
        `<span class="pill cool">${this._svg('thermo', 12)}<span class="mono">AC ${
          tgt != null ? `${fmtNum(tgt, 0)}°` : fmtCondition(climateSt.state)
        }</span></span>`
      );
    }
    if (fanOn || fanTimerActive) {
      const label = fanTimerActive
        ? `<span data-timer-entity="${esc(room.fan.timer)}">${fmtDurationSec(parseTimerRemainingSec(fanTimerSt))}</span>`
        : `${esc(room.fan.label || 'Fan')} ON`;
      pills.push(`<span class="pill cool">${this._svg('fan', 12)}<span class="mono">${label}</span></span>`);
    }
    if (room.airQuality && !pills.length) {
      const aq = this._state(room.airQuality);
      if (!isUnavailable(aq)) {
        pills.push(`<span class="pill ok">Air ${esc(fmtCondition(aq.state))}</span>`);
      }
    }
    if (room.camera && !pills.length) {
      pills.push(`<span class="pill">${this._svg('cam', 12)}<span>${esc(room.camera.title || 'Camera')}</span></span>`);
    }
    if (!pills.length && !room.span) {
      pills.push(`<span class="pill">${lights.length ? 'Lights Off' : 'Nominal'}</span>`);
    }

    const classes = ['mat', room.span ? 'span2' : '', isLit ? 'lit' : '', hasOpen ? 'open' : '']
      .filter(Boolean)
      .join(' ');

    if (room.span) {
      // Compact edge mat: Balcony (top) or Hallway Entry (bottom)
      const primaryContact = contacts[0];
      const pcSt = primaryContact ? this._state(primaryContact.entity) : null;
      const pcOpen = pcSt?.state === 'on';
      const pcSince = primaryContact && !isUnavailable(pcSt) ? fmtRelativeTime(pcSt.last_changed) : '';

      let hallwayMotionHtml = '';
      if (room.id === 'hallway') {
        const q = this._config.hallwayQuick || {};
        const motionEntity = room.presence?.entity || q.motion;
        const timerEntity = room.timer || q.timer;
        const motionSt = this._state(motionEntity);
        const timerSt = this._state(timerEntity);
        if (timerSt?.state === 'active') {
          hallwayMotionHtml = `<span class="mono" style="color:var(--gold)">· Auto-off <span data-timer-entity="${esc(timerEntity)}">${fmtDurationSec(
            parseTimerRemainingSec(timerSt)
          )}</span></span>`;
        } else if (motionSt?.state === 'on') {
          hallwayMotionHtml = `<span class="mono" style="color:var(--indigo-text)">· Motion active</span>`;
        } else if (!isUnavailable(motionSt)) {
          const ago = fmtRelativeTime(motionSt.last_changed);
          hallwayMotionHtml = `<span class="mono" style="color:var(--ink-3)">· ${ago ? `Motion ${esc(ago)}` : 'Motion clear'}</span>`;
        }
      }

      const subtitle =
        room.id === 'hallway' && primaryContact
          ? `<div class="hallway-meta">
               <span class="pip ${pcOpen ? 'err' : ''}"></span>
               <span>${esc(primaryContact.label)} ${pcOpen ? 'Open' : 'Shut'}</span>
               ${pcSince ? `<span class="mono" style="color:var(--ink-3)">· ${esc(pcSince)}</span>` : ''}
               ${hallwayMotionHtml}
             </div>`
          : `<div class="mat-pills">${pills.join('')}</div>`;

      const rightAction =
        lights.length > 0
          ? `<button class="mat-toggle ${isLit ? 'lit' : ''}" data-room-toggle="${esc(room.id)}" aria-label="Toggle ${esc(room.name)} lights">
               ${this._svg(room.id === 'hallway' ? 'light' : 'power', 13)}
               <span class="mono">${
                 room.id === 'hallway' && lights.length <= 1
                   ? isLit
                     ? 'LIGHT ON'
                     : 'LIGHT OFF'
                   : isLit
                   ? `${litLights.length}/${lights.length} ON`
                   : 'OFF'
               }</span>
             </button>`
          : `<span class="pill ${hasOpen ? 'err' : 'ok'} mono">${hasOpen ? 'OPEN' : 'SECURED'}</span>`;

      return `
        <div class="${classes}" data-open-room="${esc(room.id)}" role="button" tabindex="0" aria-label="Open ${esc(room.name)} controls">
          <div class="mat-span-main">
            <div class="mat-title-wrap">
              <span class="mat-name">${esc(room.name)}</span>
              <span class="mat-code mono">${esc(room.code || '')}</span>
            </div>
            ${subtitle}
          </div>
          <div class="mat-span-right">
            ${tempText ? `<span class="mat-temp mono">${esc(tempText)}</span>` : ''}
            ${rightAction}
          </div>
        </div>`;
    }

    // Standard proportional room mat (Living Room, Bedroom, Kitchen, Bathroom)
    const humSt = this._state(room.humidity);
    const humText = !isUnavailable(humSt) ? `${fmtNum(humSt.state, 0)}% RH` : '';

    // Build compact, high-signal room telemetry rows (up to 3 rows)
    const subRows = [];
    for (const c of openContacts.slice(0, 1)) {
      const since = fmtRelativeTime(this._state(c.entity)?.last_changed);
      subRows.push(
        `<div class="mat-subrow err"><span class="mat-subrow-k"><span class="pip err"></span>${esc(c.label)}</span><span class="mat-subrow-v mono">OPEN${since ? ` · ${esc(since)}` : ''}</span></div>`
      );
    }
    for (const l of litLights.slice(0, 2)) {
      const st = this._state(l.entity);
      const val = l.kind === 'slider' ? `${this._lightPct(st)}%` : 'ON';
      subRows.push(
        `<div class="mat-subrow lit"><span class="mat-subrow-k"><span class="pip lit"></span>${esc(l.label)}</span><span class="mat-subrow-v mono">${val}</span></div>`
      );
    }
    if (litLights.length === 0 && lights.length > 0 && subRows.length < 2) {
      subRows.push(
        `<div class="mat-subrow"><span class="mat-subrow-k">${this._svg('light', 12)}<span>${esc(
          lights.length === 1 ? lights[0].label : `${lights.length} Lights`
        )}</span></span><span class="mat-subrow-v mono">OFF</span></div>`
      );
    }
    if (climateOn && subRows.length < 3) {
      const tgt = climateSt.attributes?.temperature;
      subRows.push(
        `<div class="mat-subrow cool"><span class="mat-subrow-k"><span class="pip cool"></span>Climate · ${esc(
          fmtCondition(climateSt.state)
        )}</span><span class="mat-subrow-v mono">${tgt != null ? `${fmtNum(tgt, 0)}°C` : 'ON'}</span></div>`
      );
    } else if (room.climate && !climateOn && subRows.length < 3) {
      subRows.push(
        `<div class="mat-subrow"><span class="mat-subrow-k">${this._svg('thermo', 12)}<span>Climate</span></span><span class="mat-subrow-v mono">STANDBY</span></div>`
      );
    }
    if (room.fan && subRows.length < 3) {
      const label = fanTimerActive
        ? `<span data-timer-entity="${esc(room.fan.timer)}">${fmtDurationSec(parseTimerRemainingSec(fanTimerSt))}</span>`
        : fanOn
        ? 'RUNNING'
        : 'IDLE';
      subRows.push(
        `<div class="mat-subrow ${fanOn || fanTimerActive ? 'cool' : ''}"><span class="mat-subrow-k">${this._svg(
          'fan',
          12
        )}<span>${esc(room.fan.label || 'Fan')}</span></span><span class="mat-subrow-v mono">${label}</span></div>`
      );
    }
    if (room.airQuality && subRows.length < 3) {
      const aq = this._state(room.airQuality);
      if (!isUnavailable(aq)) {
        subRows.push(
          `<div class="mat-subrow"><span class="mat-subrow-k"><span class="pip"></span>Air Quality</span><span class="mat-subrow-v mono" style="color:var(--moss)">${esc(
            fmtCondition(aq.state).toUpperCase()
          )}</span></div>`
        );
      }
    }
    if (room.camera && subRows.length < 3) {
      subRows.push(
        `<div class="mat-subrow"><span class="mat-subrow-k">${this._svg('cam', 12)}<span>${esc(
          room.camera.title || 'Camera'
        )}</span></span><span class="mat-subrow-v mono">LIVE</span></div>`
      );
    }
    if (contacts.length && !hasOpen && subRows.length < 3) {
      const c0 = contacts[0];
      subRows.push(
        `<div class="mat-subrow"><span class="mat-subrow-k"><span class="pip"></span>${esc(
          c0.label
        )}</span><span class="mat-subrow-v mono" style="color:var(--moss)">SHUT</span></div>`
      );
    }
    if (room.presence && subRows.length < 3) {
      const ps = this._state(room.presence.entity);
      const pOn = ps?.state === 'on';
      const pAgo = !isUnavailable(ps) ? fmtRelativeTime(ps.last_changed) : '';
      subRows.push(
        `<div class="mat-subrow"><span class="mat-subrow-k"><span class="pip ${pOn ? 'cool' : ''}"></span>${esc(
          room.presence.label
        )}</span><span class="mat-subrow-v mono">${pOn ? 'ACTIVE' : esc(pAgo || 'CLEAR')}</span></div>`
      );
    }

    let footLeft = 'Perimeter shut';
    if (hasOpen) {
      footLeft = `${openContacts.length} open`;
    } else if (room.presence) {
      const ps = this._state(room.presence.entity);
      footLeft = ps?.state === 'on' ? `${room.presence.label} active` : `${room.presence.label} clear`;
    } else if (room.subtitle) {
      footLeft = room.subtitle;
    }

    const footRight =
      lights.length > 0
        ? `<button class="mat-toggle ${isLit ? 'lit' : ''}" data-room-toggle="${esc(room.id)}" aria-label="Toggle ${esc(room.name)} lights">
             ${this._svg('power', 12)}
             <span class="mono">${isLit ? `${litLights.length}/${lights.length} ON` : 'OFF'}</span>
           </button>`
        : `<button class="mat-toggle" data-open-room="${esc(room.id)}" aria-label="Open ${esc(room.name)} details">
             ${this._svg(room.camera ? 'cam' : 'sliders', 12)}
             <span class="mono">${room.camera ? 'OPEN CAM' : 'DETAILS'}</span>
           </button>`;

    return `
      <div class="${classes}" data-open-room="${esc(room.id)}" role="button" tabindex="0" aria-label="Open ${esc(room.name)} controls">
        <div>
          <div class="mat-top">
            <div class="mat-title-wrap">
              <span class="mat-name">${esc(room.name)}</span>
              <span class="mat-code mono">${esc(room.code || '')}</span>
            </div>
            ${humText ? `<span class="mat-hum mono">${esc(humText)}</span>` : ''}
          </div>
          ${tempText ? `<div class="mat-focal"><span class="mat-temp mono">${esc(tempText)}</span></div>` : ''}
          ${subRows.length ? `<div class="mat-sublist">${subRows.join('')}</div>` : ''}
        </div>
        <div class="mat-foot">
          <span>${esc(footLeft)}</span>
          ${footRight}
        </div>
      </div>`;
  }

  _renderPerimeterRegion() {
    const items = this._config.perimeter || [];
    const openCount = items.filter((c) => this._state(c.entity)?.state === 'on').length;
    const safety = this._computeSafetyStatus();
    const isAlert = openCount > 0 || safety.severity === 'err';

    const rows = items
      .map((c) => {
        const st = this._state(c.entity);
        const open = st?.state === 'on';
        const unavail = isUnavailable(st);
        const showSince = c.showLastChanged || open;
        const since = showSince && !unavail ? fmtRelativeTime(st.last_changed) : '';
        const statusText = unavail ? 'OFFLINE' : open ? 'OPEN' : 'SHUT';
        const cls = unavail ? 'warn' : open ? 'err' : 'ok';
        return `
          <div class="kv-row">
            <span class="kv-k ${c.primary ? 'strong' : ''}">
              <span>${esc(c.label)}</span>
              ${since ? `<span class="kv-since mono">${esc(since)}</span>` : ''}
            </span>
            <span class="kv-v mono ${cls}">${statusText}</span>
          </div>`;
      })
      .join('');

    const safetyRow = `
      <div class="kv-row">
        <span class="kv-k"><span>Leaks &amp; UPS</span></span>
        <span class="kv-v mono ${safety.severity}">${esc(safety.text)}</span>
      </div>`;

    const badgeText =
      safety.severity === 'err'
        ? safety.text
        : openCount > 0
        ? `${openCount} OPEN`
        : 'ALL SECURED';

    return {
      isAlert,
      html: `
        <div class="sec-bar">
          <span>Perimeter &amp; Safety</span>
          <span class="sec-bar-right mono" style="color:${isAlert ? 'var(--vermilion-text)' : 'var(--moss)'}">
            ${this._svg(isAlert ? 'alert' : 'shield', 13)}
            <span>${esc(badgeText)}</span>
          </span>
        </div>
        <div class="kv-list">${rows}${safetyRow}</div>`,
    };
  }

  _renderClimateRegion() {
    const units = this._config.climate || [];
    const activeCount = units.filter((u) => {
      const st = this._state(u.entity);
      return st && !['off', 'unavailable', 'unknown'].includes(st.state);
    }).length;

    const rows = units
      .map((u, idx) => {
        const st = this._state(u.entity);
        const hvac = st?.state || 'off';
        const isOff = ['off', 'unavailable', 'unknown'].includes(hvac);
        const tgt = st?.attributes?.temperature;
        const wfOn = u.windfree && this._state(u.windfree)?.state === 'on';
        const sub = isOff ? 'Standby' : `${fmtCondition(hvac)}${wfOn ? ' · Quiet' : ''}`;
        return `
          <div class="ac-row">
            <button class="ac-info" data-open-climate="${idx}" aria-label="Configure ${esc(u.label)} climate">
              <span class="ac-name">${esc(u.label)}</span>
              <span class="ac-mode ${isOff ? '' : 'active'}">${esc(sub)}</span>
            </button>
            <div class="ac-val mono ${isOff ? 'off' : ''}">${
              isOff ? 'OFF' : tgt != null ? `${fmtNum(tgt, 0)}°` : 'ON'
            }</div>
            <div class="step-grp">
              <button class="step-btn" data-ac-idx="${idx}" data-ac-step="-1" ${
                isOff ? 'disabled' : ''
              } aria-label="Decrease ${esc(u.label)} temperature">
                ${this._svg('minus', 14)}
              </button>
              <button class="step-btn" data-ac-idx="${idx}" data-ac-step="1" ${
                isOff ? 'disabled' : ''
              } aria-label="Increase ${esc(u.label)} temperature">
                ${this._svg('plus', 14)}
              </button>
            </div>
          </div>`;
      })
      .join('');

    return {
      isActive: activeCount > 0,
      html: `
        <div class="sec-bar">
          <span>Climate Control</span>
          <span class="sec-bar-right mono" style="color:${activeCount ? 'var(--indigo)' : 'var(--ink-3)'}">
            ${activeCount ? `${activeCount} ACTIVE` : 'STANDBY'}
          </span>
        </div>
        <div class="ac-list">${rows}</div>`,
    };
  }

  _renderActionsRegion() {
    const allLights = this._allLights();
    const litCount = this._litLights(allLights).length;
    const actions = this._config.departureActions || [];

    const allOffDone = this._actionFeedback.get('all-off');
    const allOffBtn = `
      <button class="act-btn ${allOffDone ? 'done' : litCount > 0 ? 'gold' : ''}" data-action-all-off ${
        litCount === 0 && !allOffDone ? 'disabled' : ''
      }>
        <span class="act-left">${this._svg('power', 16)}<span>${allOffDone ? 'All Lights Turned Off' : 'All Lights Off'}</span></span>
        <span class="act-badge mono">${litCount > 0 ? `${litCount} ON` : 'ALL OFF'}</span>
      </button>`;

    const extraBtns = actions
      .map((a, idx) => {
        const key = `act-${idx}`;
        const done = this._actionFeedback.get(key);
        const ico = a.icon && ICONS[a.icon] ? a.icon : idx === 0 ? 'away' : 'spark';
        return `
          <button class="act-btn ${done ? 'done' : ''}" data-departure-idx="${idx}">
            <span class="act-left">${this._svg(ico, 16)}<span>${esc(done ? `${a.label} · Done` : a.label)}</span></span>
            <span class="act-badge mono">${esc(a.badge || 'RUN')}</span>
          </button>`;
      })
      .join('');

    return `
      <div class="sec-bar">
        <span>Departure &amp; Scenes</span>
        <span class="sec-bar-right mono">QUICK</span>
      </div>
      <div class="actions-stack">${allOffBtn}${extraBtns}</div>`;
  }

  _renderDrawerHtml() {
    if (!this._drawer) return '';

    if (this._drawer.type === 'room') {
      const room = (this._config.rooms || []).find((r) => r.id === this._drawer.roomId);
      if (!room) return '';
      const tempSt = this._state(room.temp);
      const humSt = this._state(room.humidity);
      const lights = this._visibleLights(room);
      const litCount = lights.filter((l) => this._state(l.entity)?.state === 'on').length;

      const lightRows = lights
        .map((l) => {
          const st = this._state(l.entity);
          const on = st?.state === 'on';
          const unavail = isUnavailable(st);
          const isSlider = l.kind !== 'switch';
          const pct = on ? this._lightPct(st) : 0;
          return `
            <div class="dimmer-row ${on ? 'on' : ''}" data-dimmer-entity="${esc(l.entity)}" data-dimmer-kind="${
              isSlider ? 'slider' : 'switch'
            }">
              ${
                isSlider
                  ? `<div class="dimmer-fill" style="width:${pct}%"></div>
                     <div class="dimmer-ticks" aria-hidden="true">
                       <span class="dimmer-tick" style="left:25%"></span>
                       <span class="dimmer-tick" style="left:50%"></span>
                       <span class="dimmer-tick" style="left:75%"></span>
                     </div>
                     <div class="dimmer-rail" style="width:${pct}%"><span class="dimmer-term"></span></div>`
                  : ''
              }
              <div class="dimmer-left">
                <button class="dimmer-ico-btn" data-toggle-entity="${esc(l.entity)}" aria-label="Toggle ${esc(l.label)}">
                  ${this._svg('light', 16)}
                </button>
                <span class="dimmer-label">${esc(l.label)}</span>
              </div>
              <span class="dimmer-val mono">${unavail ? 'OFFLINE' : on ? (isSlider ? `${pct}%` : 'ON') : 'OFF'}</span>
            </div>`;
        })
        .join('');

      let fanSection = '';
      if (room.fan) {
        const f = room.fan;
        const fSt = this._state(f.entity);
        const fOn = fSt?.state === 'on';
        const fUnavail = isUnavailable(fSt);
        const hasTimer = Boolean(f.timer || f.startAutomation);
        const tSt = f.timer ? this._state(f.timer) : null;
        const tActive = tSt?.state === 'active';
        if (hasTimer) {
          const presets = (f.presets || [5, 10, 15])
            .map(
              (min) =>
                `<button class="preset-btn" data-fan-preset="${min}" data-fan-room="${esc(room.id)}">${min} min</button>`
            )
            .join('');
          fanSection = `
            <div>
              <div class="sec-bar" style="margin-bottom:8px">
                <span>${esc(f.label || 'Ventilation Fan')}</span>
                <span class="mono" style="color:${fOn || tActive ? 'var(--indigo)' : 'var(--ink-3)'}">
                  ${
                    tActive
                      ? `<span data-timer-entity="${esc(f.timer)}">${fmtDurationSec(parseTimerRemainingSec(tSt))}</span>`
                      : fOn
                      ? 'RUNNING'
                      : 'IDLE'
                  }
                </span>
              </div>
              <div class="preset-row">
                <button class="preset-btn ${fOn ? 'active' : ''}" data-toggle-entity="${esc(f.entity)}">${
                  fOn ? 'Turn Off' : 'Turn On'
                }</button>
                ${presets}
              </div>
              ${
                tActive
                  ? `<button class="preset-btn danger" style="width:100%;margin-top:8px" data-cancel-timer="${esc(
                      f.timer
                    )}">Cancel Fan Timer</button>`
                  : ''
              }
            </div>`;
        } else {
          fanSection = `
            <div>
              <div class="sec-bar" style="margin-bottom:8px">
                <span>${esc(f.label || 'Ventilation Fan')}</span>
                <span class="mono" style="color:${fOn ? 'var(--indigo)' : 'var(--ink-3)'}">${
                  fUnavail ? 'OFFLINE' : fOn ? 'RUNNING' : 'IDLE'
                }</span>
              </div>
              <div class="dimmer-row ${fOn ? 'on' : ''}" data-dimmer-entity="${esc(f.entity)}" data-dimmer-kind="switch">
                <div class="dimmer-left">
                  <button class="dimmer-ico-btn" data-toggle-entity="${esc(f.entity)}" aria-label="Toggle ${esc(
                    f.label || 'Fan'
                  )}">
                    ${this._svg('fan', 16)}
                  </button>
                  <span class="dimmer-label">${esc(f.label || 'Fan')}</span>
                </div>
                <span class="dimmer-val mono">${fUnavail ? 'OFFLINE' : fOn ? 'ON' : 'OFF'}</span>
              </div>
            </div>`;
        }
      }

      const camSection = room.camera
        ? `<div>
             <div class="sec-bar" style="margin-bottom:8px"><span>${esc(room.camera.title || 'Live Camera')}</span><span class="mono">WEBRTC</span></div>
             <div class="drawer-cam-box" data-drawer-cam-slot></div>
           </div>`
        : '';

      const metaStr = [
        !isUnavailable(tempSt) ? `${fmtNum(tempSt.state, 1)}°C` : '',
        !isUnavailable(humSt) ? `${fmtNum(humSt.state, 0)}% RH` : '',
      ]
        .filter(Boolean)
        .join(' · ');

      return `
        <div class="drawer-head">
          <div>
            <div class="drawer-title">${esc(room.name)}</div>
            ${metaStr ? `<div class="mono" style="font-size:12px;color:var(--ink-2);margin-top:3px">${esc(metaStr)}</div>` : ''}
          </div>
          <button class="ico-btn" data-close-drawer aria-label="Close room drawer">${this._svg('close', 16)}</button>
        </div>
        ${
          lights.length
            ? `<div>
                 <div class="sec-bar" style="margin-bottom:8px">
                   <span>${lights.some((l) => l.kind !== 'switch') ? 'Lighting · Slide to dim' : 'Lighting'}</span>
                   <button class="mat-toggle ${litCount ? 'lit' : ''}" data-room-toggle="${esc(room.id)}">
                     <span class="mono">${litCount ? 'ALL OFF' : 'TURN ON'}</span>
                   </button>
                 </div>
                 <div class="dimmer-list">${lightRows}</div>
               </div>`
            : ''
        }
        ${fanSection}
        ${camSection}`;
    }

    if (this._drawer.type === 'climate') {
      const idx = this._drawer.climateIndex;
      const u = (this._config.climate || [])[idx];
      if (!u) return '';
      const st = this._state(u.entity);
      const hvac = st?.state || 'off';
      const isOff = ['off', 'unavailable', 'unknown'].includes(hvac);
      const tgt = st?.attributes?.temperature;
      const modes = st?.attributes?.hvac_modes || ['off', 'cool', 'heat', 'dry', 'fan_only'];
      const wfOn = u.windfree && this._state(u.windfree)?.state === 'on';

      return `
        <div class="drawer-head">
          <div>
            <div class="drawer-title">${esc(u.label)} Climate</div>
            <div class="mono" style="font-size:12px;color:var(--indigo);margin-top:3px">${esc(fmtCondition(hvac))}${
              tgt != null && !isOff ? ` · ${fmtNum(tgt, 0)}°C` : ''
            }</div>
          </div>
          <button class="ico-btn" data-close-drawer aria-label="Close climate drawer">${this._svg('close', 16)}</button>
        </div>
        <div style="display:flex;align-items:center;justify-content:space-between;padding:12px;background:var(--surface-2);border:1px solid var(--border);border-radius:var(--radius)">
          <button class="step-btn" style="width:48px;height:48px" data-ac-idx="${idx}" data-ac-step="-1" ${
            isOff ? 'disabled' : ''
          } aria-label="Decrease temperature">${this._svg('minus', 18)}</button>
          <span class="mono" style="font-size:36px;color:${isOff ? 'var(--ink-3)' : 'var(--indigo-text)'}">${
            isOff ? 'OFF' : tgt != null ? `${fmtNum(tgt, 0)}°C` : 'ON'
          }</span>
          <button class="step-btn" style="width:48px;height:48px" data-ac-idx="${idx}" data-ac-step="1" ${
            isOff ? 'disabled' : ''
          } aria-label="Increase temperature">${this._svg('plus', 18)}</button>
        </div>
        <div>
          <div class="sec-bar" style="margin-bottom:8px"><span>Operating Mode</span></div>
          <div class="preset-row" style="flex-wrap:wrap">
            ${modes
              .map(
                (m) =>
                  `<button class="preset-btn ${hvac === m ? 'active' : ''}" data-ac-mode-idx="${idx}" data-ac-mode="${esc(
                    m
                  )}">${esc(fmtCondition(m))}</button>`
              )
              .join('')}
          </div>
        </div>
        ${
          u.windfree
            ? `<button class="act-btn ${wfOn ? 'cool' : ''}" data-toggle-entity="${esc(u.windfree)}">
                 <span class="act-left">${this._svg('fan', 16)}<span>Wind-Free Quiet Mode</span></span>
                 <span class="act-badge mono">${wfOn ? 'ON' : 'OFF'}</span>
               </button>`
            : ''
        }`;
    }

    if (this._drawer.type === 'vision') {
      const ev = (this._visionEvents || [])[this._drawer.index];
      if (!ev) return '';
      const imgUrl = resolveKeyframeUrl(ev.key_frame);
      const when = fmtEventClock(ev.start);
      const ago = fmtRelativeTime(ev.start);
      const meta = [ev.camera_name, when, ago].filter(Boolean).join(' · ');

      return `
        <div class="drawer-head">
          <div>
            <div class="drawer-title">${esc(ev.title || 'Vision Event')}</div>
            ${meta ? `<div class="mono" style="font-size:12px;color:var(--ink-2);margin-top:3px">${esc(meta)}</div>` : ''}
          </div>
          <button class="ico-btn" data-close-drawer aria-label="Close event details">${this._svg('close', 16)}</button>
        </div>
        ${imgUrl ? `<img class="event-detail-img" src="${esc(imgUrl)}" alt="${esc(ev.title || 'Event keyframe')}" />` : ''}
        <div class="event-detail-desc">${esc(ev.description || 'No description recorded for this event.')}</div>
        ${
          ev.category || ev.label
            ? `<div style="display:flex;gap:8px;flex-wrap:wrap">
                 ${ev.category ? `<span class="pill mono">${esc(String(ev.category).toUpperCase())}</span>` : ''}
                 ${ev.label ? `<span class="pill mono">${esc(String(ev.label).toUpperCase())}</span>` : ''}
               </div>`
            : ''
        }`;
    }

    return '';
  }

  _renderDoorbellOverlayChrome() {
    const mainDoor = this._config.mainDoor || {};
    const doorSt = this._state(mainDoor.entity);
    const doorOpen = doorSt?.state === 'on';
    const doorSince = !isUnavailable(doorSt) ? fmtRelativeTime(doorSt.last_changed) : '';
    const q = this._config.hallwayQuick || {};
    const hallOn = this._state(q.light)?.state === 'on';

    const pipCls = doorOpen ? 'err' : !this._doorbellManual ? 'warn' : '';
    const barHtml = `
      <div class="doorbell-bar-left">
        <span class="pip ${pipCls}"></span>
        <span class="doorbell-bar-title">${esc(this._doorbellReason || 'Entryway Doorbell')}</span>
        ${
          !this._doorbellKeepOpen && this._doorbellCountdown > 0
            ? `<span class="pill mono" data-doorbell-countdown>Auto-close in ${this._doorbellCountdown}s</span>`
            : '<span class="pill mono">LIVE MONITOR</span>'
        }
      </div>
      <div class="doorbell-bar-right">
        ${
          !this._doorbellKeepOpen && this._doorbellCountdown > 0
            ? `<button class="pill-btn" data-keep-doorbell>Keep Open</button>`
            : ''
        }
        <button class="pill-btn" data-close-doorbell aria-label="Close doorbell monitor">
          ${this._svg('close', 16)}<span>Dismiss</span>
        </button>
      </div>`;

    const footHtml = `
      <div class="cam-foot-left" style="font-size:14px">
        <span class="pip ${doorOpen ? 'err' : ''}"></span>
        <span>${esc(mainDoor.label || 'Main Door')}:</span>
        <strong class="mono" style="color:${doorOpen ? 'var(--vermilion-text)' : 'var(--moss)'}">${
          doorOpen ? 'OPEN' : 'SHUT'
        }</strong>
        ${doorSince ? `<span class="mono" style="color:var(--ink-3);font-size:12.5px">· last changed ${esc(doorSince)}</span>` : ''}
      </div>
      <div class="doorbell-foot-actions">
        ${
          q.light
            ? `<button class="pill-btn ${hallOn ? 'gold' : ''}" data-toggle-entity="${esc(q.light)}">
                 ${this._svg('light', 16)}
                 <span>${hallOn ? 'Turn Off Hallway Light' : 'Turn On Hallway Light'}</span>
               </button>`
            : ''
        }
      </div>`;

    return { barHtml, footHtml, doorOpen };
  }

  _renderAll() {
    if (!this._config || !this._skeletonReady) return;
    this._syncThemeAttr();
    const root = this.shadowRoot;

    // 1. Left column
    root.querySelector('[data-region="clock"]').innerHTML = this._renderClockRegion();

    const dbChrome = this._renderDoorbellChrome();
    root.querySelector('[data-region="cam-hud"]').innerHTML = dbChrome.hudHtml;
    const camFootEl = root.querySelector('[data-region="cam-foot"]');
    camFootEl.innerHTML = dbChrome.footHtml;
    camFootEl.classList.toggle('open', dbChrome.doorOpen);

    root.querySelector('[data-region="vision"]').innerHTML = this._renderVisionRegion();

    // 2. Center column — direct unnested 6-room spatial plan
    const allLights = this._allLights();
    const litCount = this._litLights(allLights).length;
    const perimOpen = (this._config.perimeter || []).filter((c) => this._state(c.entity)?.state === 'on').length;
    const safety = this._computeSafetyStatus();

    root.querySelector('[data-region="plan-header"]').innerHTML = `
      <span class="plan-title">${esc(this._config.planTitle || 'Apartment Plan')}</span>
      <span class="plan-meta mono">
        ${
          safety.severity === 'err'
            ? `<span style="color:var(--vermilion-text)">${esc(safety.text)}</span>`
            : perimOpen > 0
            ? `<span style="color:var(--vermilion-text)">${perimOpen} OPEN</span>`
            : `<span style="color:var(--moss)">PERIMETER OK</span>`
        }
        <span style="color:${litCount > 0 ? 'var(--gold)' : 'var(--ink-3)'}">
          ${litCount > 0 ? `${litCount} LIGHT${litCount === 1 ? '' : 'S'} ON` : 'ALL LIGHTS OFF'}
        </span>
      </span>`;

    root.querySelector('[data-region="plan-grid"]').innerHTML = (this._config.rooms || [])
      .map((r) => this._renderRoomMat(r))
      .join('');

    // 3. Right column
    const perim = this._renderPerimeterRegion();
    const perimEl = root.querySelector('[data-region="perimeter"]');
    perimEl.innerHTML = perim.html;
    perimEl.classList.toggle('alert', perim.isAlert);

    const clim = this._renderClimateRegion();
    const climEl = root.querySelector('[data-region="climate"]');
    climEl.innerHTML = clim.html;
    climEl.classList.toggle('cool', clim.isActive);
    root.querySelector('[data-region="actions"]').innerHTML = this._renderActionsRegion();

    // 4. Room / Climate Drawer
    const backdrop = root.querySelector('[data-drawer-backdrop]');
    const drawerEl = root.querySelector('[data-region="drawer"]');
    if (this._drawer) {
      drawerEl.innerHTML = this._renderDrawerHtml();
      backdrop.classList.add('open');
      backdrop.setAttribute('aria-hidden', 'false');
    } else {
      backdrop.classList.remove('open');
      backdrop.setAttribute('aria-hidden', 'true');
    }

    // 5. Full-Bleed Doorbell Overlay
    const dbOverlay = root.querySelector('[data-doorbell-overlay]');
    const dbModal = root.querySelector('[data-doorbell-modal]');
    if (this._doorbellOpen) {
      const ov = this._renderDoorbellOverlayChrome();
      root.querySelector('[data-region="doorbell-bar"]').innerHTML = ov.barHtml;
      root.querySelector('[data-region="doorbell-foot"]').innerHTML = ov.footHtml;
      dbModal.classList.toggle('alert', ov.doorOpen);
      dbOverlay.classList.add('open');
      dbOverlay.setAttribute('aria-hidden', 'false');
    } else {
      dbOverlay.classList.remove('open');
      dbOverlay.setAttribute('aria-hidden', 'true');
    }

    // 6. Sync persistent camera nodes without tearing them down
    this._syncDoorbellCamera();
    this._syncDrawerCamera();
  }

  /* =========================================================
     INTERACTION & DELEGATED EVENTS
     ========================================================= */
  _flashFeedback(key) {
    this._actionFeedback.set(key, true);
    this._renderAll();
    setTimeout(() => {
      this._actionFeedback.delete(key);
      this._renderAll();
    }, 1800);
  }

  _toggleRoomLights(roomId) {
    const room = (this._config.rooms || []).find((r) => r.id === roomId);
    const visible = this._visibleLights(room);
    if (!visible.length) return;
    const entities = visible.map((l) => l.entity);
    const lit = this._litLights(entities);
    if (lit.length > 0) {
      this._callByDomain('turn_off', lit);
    } else {
      const first = entities[0];
      this._call(first.split('.')[0], 'turn_on', { entity_id: [first] });
    }
  }

  _stepClimate(idx, delta) {
    const u = (this._config.climate || [])[idx];
    if (!u) return;
    const st = this._state(u.entity);
    if (!st || ['off', 'unavailable', 'unknown'].includes(st.state)) return;
    const min = st?.attributes?.min_temp ?? 16;
    const max = st?.attributes?.max_temp ?? 30;
    const cur = Number(st?.attributes?.temperature ?? 22);
    const next = Math.min(max, Math.max(min, Math.round(cur + delta)));
    this._call('climate', 'set_temperature', { entity_id: u.entity, temperature: next });
  }

  _runDepartureAction(idx) {
    const a = (this._config.departureActions || [])[idx];
    if (!a) return;
    if (Array.isArray(a.calls)) {
      for (const c of a.calls) {
        if (c.service === 'turn_off' && Array.isArray(c.data?.entity_id)) {
          const avail = c.data.entity_id.filter((eid) => !isUnavailable(this._state(eid)));
          if (!avail.length) continue;
          this._call(c.domain, c.service, { ...c.data, entity_id: avail }, c.target || null);
          continue;
        }
        this._call(c.domain, c.service, c.data || {}, c.target || null);
      }
    } else if (a.domain && a.service) {
      this._call(a.domain, a.service, a.data || {}, a.target || null);
    }
    this._flashFeedback(`act-${idx}`);
  }

  _bindEvents() {
    const root = this.shadowRoot;

    root.addEventListener('click', (e) => {
      const target = e.target;
      if (this._drawer && target.closest?.('[data-region="drawer"]')) {
        this._resetDrawerTimer();
      }

      // Theme toggle
      if (target.closest('[data-toggle-theme]')) {
        const isDark = this.getAttribute('data-theme') !== 'light';
        this._themeOverride = isDark ? 'light' : 'dark';
        this._renderAll();
        return;
      }

      // Sidebar toggle
      if (target.closest('[data-toggle-sidebar]')) {
        this.dispatchEvent(new CustomEvent('hass-toggle-menu', { bubbles: true, composed: true }));
        return;
      }

      // Doorbell expand / keep / close
      if (target.closest('[data-expand-doorbell]')) {
        this._openDoorbellOverlay(this._config?.doorbell?.title || 'Entryway Doorbell', true);
        return;
      }
      if (target.closest('[data-keep-doorbell]')) {
        this._keepDoorbellOpen();
        return;
      }
      if (target.closest('[data-close-doorbell]') || target === root.querySelector('[data-doorbell-overlay]')) {
        this._closeDoorbellOverlay();
        return;
      }

      // Drawer close
      if (target.closest('[data-close-drawer]') || target === root.querySelector('[data-drawer-backdrop]')) {
        this._closeDrawer();
        return;
      }

      // Direct entity toggle (light / switch / fan)
      const toggleBtn = target.closest('[data-toggle-entity]');
      if (toggleBtn) {
        e.stopPropagation();
        const eid = toggleBtn.getAttribute('data-toggle-entity');
        const domain = eid.split('.')[0];
        this._call(domain, 'toggle', { entity_id: eid });
        return;
      }

      // Room one-tap toggle button
      const roomToggle = target.closest('[data-room-toggle]');
      if (roomToggle) {
        e.stopPropagation();
        this._toggleRoomLights(roomToggle.getAttribute('data-room-toggle'));
        return;
      }

      // LLMVision event detail & refresh
      if (target.closest('[data-refresh-vision]')) {
        this._maybeFetchVisionEvents(true);
        return;
      }
      const visionBtn = target.closest('[data-open-vision]');
      if (visionBtn) {
        this._openVisionDrawer(Number(visionBtn.getAttribute('data-open-vision')));
        return;
      }

      // Open room drawer
      const roomMat = target.closest('[data-open-room]');
      if (roomMat) {
        this._openRoomDrawer(roomMat.getAttribute('data-open-room'));
        return;
      }

      // Climate step buttons
      const stepBtn = target.closest('[data-ac-step]');
      if (stepBtn) {
        e.stopPropagation();
        const idx = Number(stepBtn.getAttribute('data-ac-idx'));
        const delta = Number(stepBtn.getAttribute('data-ac-step'));
        this._stepClimate(idx, delta);
        return;
      }

      // Climate mode button inside drawer
      const modeBtn = target.closest('[data-ac-mode]');
      if (modeBtn) {
        const idx = Number(modeBtn.getAttribute('data-ac-mode-idx'));
        const mode = modeBtn.getAttribute('data-ac-mode');
        const u = (this._config.climate || [])[idx];
        if (u) this._call('climate', 'set_hvac_mode', { entity_id: u.entity, hvac_mode: mode });
        return;
      }

      // Open climate drawer
      const openClim = target.closest('[data-open-climate]');
      if (openClim) {
        this._openClimateDrawer(Number(openClim.getAttribute('data-open-climate')));
        return;
      }

      // All Lights Off
      if (target.closest('[data-action-all-off]')) {
        const lit = this._litLights(this._allLights());
        if (lit.length) {
          this._callByDomain('turn_off', lit);
          this._flashFeedback('all-off');
        }
        return;
      }

      // Departure / scene action
      const depBtn = target.closest('[data-departure-idx]');
      if (depBtn) {
        this._runDepartureAction(Number(depBtn.getAttribute('data-departure-idx')));
        return;
      }

      // Fan timer preset
      const fanPreset = target.closest('[data-fan-preset]');
      if (fanPreset) {
        const min = Number(fanPreset.getAttribute('data-fan-preset'));
        const roomId = fanPreset.getAttribute('data-fan-room');
        const room = (this._config.rooms || []).find((r) => r.id === roomId);
        if (room?.fan) {
          if (room.fan.durationInput) {
            this._call('input_number', 'set_value', { entity_id: room.fan.durationInput, value: min });
          }
          if (room.fan.startAutomation) {
            this._call('automation', 'trigger', { entity_id: room.fan.startAutomation });
          } else {
            this._call('light', 'turn_on', { entity_id: room.fan.entity });
          }
        }
        return;
      }

      // Cancel fan timer
      const cancelTimer = target.closest('[data-cancel-timer]');
      if (cancelTimer) {
        this._call('timer', 'cancel', { entity_id: cancelTimer.getAttribute('data-cancel-timer') });
        return;
      }

      // Switch-kind dimmer row tap
      const switchRow = target.closest('[data-dimmer-kind="switch"]');
      if (switchRow) {
        const eid = switchRow.getAttribute('data-dimmer-entity');
        if (eid) this._call(eid.split('.')[0], 'toggle', { entity_id: eid });
      }
    });

    // Keyboard activation for role="button" mats and doorbell standby card
    root.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const roomMat = e.target.closest?.('[data-open-room]');
      if (roomMat && e.target === roomMat) {
        e.preventDefault();
        this._openRoomDrawer(roomMat.getAttribute('data-open-room'));
        return;
      }
      const expandDb = e.target.closest?.('[data-expand-doorbell]');
      if (expandDb && e.target === expandDb) {
        e.preventDefault();
        this._openDoorbellOverlay(this._config?.doorbell?.title || 'Entryway Doorbell', true);
      }
    });

    // Horizontal calibrated thumb-scrub dimmers inside room drawer
    root.addEventListener('pointerdown', (e) => {
      const row = e.target.closest?.('[data-dimmer-kind="slider"]');
      if (!row || e.target.closest('[data-toggle-entity]')) return;
      const eid = row.getAttribute('data-dimmer-entity');
      const rect = row.getBoundingClientRect();
      this._dragging = true;
      row.classList.add('dragging');
      row.setPointerCapture?.(e.pointerId);

      const calcPct = (clientX) => {
        const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
        return Math.max(5, Math.min(100, Math.round((ratio * 100) / 5) * 5));
      };

      const paint = (pct) => {
        const fill = row.querySelector('.dimmer-fill');
        const rail = row.querySelector('.dimmer-rail');
        const val = row.querySelector('.dimmer-val');
        if (fill) fill.style.width = `${pct}%`;
        if (rail) rail.style.width = `${pct}%`;
        if (val) val.textContent = `${pct}%`;
        row.classList.add('on');
      };

      let latestPct = calcPct(e.clientX);
      paint(latestPct);

      const onMove = (ev) => {
        latestPct = calcPct(ev.clientX);
        paint(latestPct);
      };

      const onUp = () => {
        row.removeEventListener('pointermove', onMove);
        row.removeEventListener('pointerup', onUp);
        row.removeEventListener('pointercancel', onUp);
        row.classList.remove('dragging');
        this._dragging = false;
        this._resetDrawerTimer();
        this._call('light', 'turn_on', { entity_id: eid, brightness_pct: latestPct });
      };

      row.addEventListener('pointermove', onMove);
      row.addEventListener('pointerup', onUp);
      row.addEventListener('pointercancel', onUp);
    });
  }
}

if (!customElements.get('tatami-kiosk-dashboard')) {
  customElements.define('tatami-kiosk-dashboard', TatamiKioskDashboard);
}

window.customCards = window.customCards || [];
if (!window.customCards.some((c) => c.type === 'tatami-kiosk-dashboard')) {
  window.customCards.push({
    type: 'tatami-kiosk-dashboard',
    name: 'Tatami Entryway Wall Kiosk',
    description: 'Zero-scroll architectural wall-tablet dashboard inside Casa Modular Tatami.',
  });
}
