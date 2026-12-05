// The trophy case: one offline HTML page of a person's own achievements, shared by both Ada editions.
// renderTrophyCase(snapshot) -> string. No I/O and no dependencies; every asset arrives as a data: URI, so the
// page makes no network request. Locked badges carry no title, blurb or art: a drawn "?" medal stands in.
// The popup is badge-details.js itself (its source is inlined), so the case and the site open badges the same way.
import {initBadgeDetails} from './badge-details.js';

export const TIERS = ['Bronze', 'Silver', 'Gold', 'Legendary'];
const COLOR = /^(#[0-9a-f]{3,8}|(rgb|hsl)a?\([\d\s.,%/]+\))$/i;

const dataUri = (v, what) => {
  if (v == null || v === '') return '';
  if (typeof v !== 'string' || !/^data:(image\/(png|webp|jpeg|svg\+xml)|font\/woff2);base64,[A-Za-z0-9+/=]+$/.test(v))
    throw new Error(`trophy case: ${what} must be a base64 data: URI (the page makes no network requests)`);
  return v;
};
const color = (v, what) => {
  if (typeof v !== 'string' || !COLOR.test(v.trim())) throw new Error(`trophy case: theme.${what} must be a CSS colour`);
  return v.trim();
};

// The page's data, cleaned: only what the page shows, nothing from a locked badge but its tier and points.
function clean(s) {
  const t = s.theme ?? {};
  const theme = Object.fromEntries(['ground', 'surface', 'card', 'ink', 'muted', 'line', 'panelInk', 'accent'].map(k => [k, color(t[k], k)]));
  theme.metals = Object.fromEntries(TIERS.map(k => [k, color(t.metals?.[k], `metals.${k}`)]));
  const style = s.style === 'ring' ? 'ring' : 'aura';
  const badges = (s.badges ?? []).map((b, i) => {
    if (!TIERS.includes(b.tier)) throw new Error(`trophy case: badge ${b.id} has unknown tier ${b.tier}`);
    const earned = b.earned === true;
    return earned
      ? {id: String(b.id), tier: b.tier, points: +b.points || 0, earned, title: String(b.title), blurb: String(b.blurb),
          unlockedAt: b.unlockedAt ? String(b.unlockedAt) : '', image: dataUri(b.image, `badge ${b.id} image`)}
      : {id: `locked-${i}`, tier: b.tier, points: +b.points || 0, earned, title: `Locked ${b.tier} badge`, blurb: 'Not unlocked yet. Keep working with Ada to find out.', unlockedAt: '', image: ''};
  });
  return {
    edition: {name: String(s.edition?.name ?? ''), title: String(s.edition?.title ?? "Ada's Achievements")},
    theme, style, badges, generatedAt: String(s.generatedAt ?? ''),
    fonts: {comic: dataUri(s.fonts?.comic, 'fonts.comic'), text: dataUri(s.fonts?.text, 'fonts.text')},
  };
}

// JSON inside <script>: no "<" survives, so no "</script>" or "<!--" can end or bend the block.
const embed = v => JSON.stringify(v).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');

const CSS = `
:root { color-scheme: dark; --font-comic: "Ada Comic", "Bangers", "Arial Black", sans-serif; --font-text: "Ada Text", "Work Sans", system-ui, sans-serif;
  --comic-dot: color-mix(in srgb, var(--c-ink) 16%, transparent); }
* { box-sizing: border-box; }
html { scrollbar-gutter: stable; }
body { margin: 0; background: var(--c-ground); color: var(--c-ink); font: 400 16px/1.5 var(--font-text); }
.case { max-width: 1180px; margin: 0 auto; padding: 48px 24px 72px; }
.case__head { display: flex; flex-wrap: wrap; align-items: end; justify-content: space-between; gap: 16px 32px; margin-bottom: 40px; }
.case__kicker { margin: 12px 0 0; color: color-mix(in srgb, var(--c-accent) 85%, var(--c-ink)); font: 600 14px var(--font-text); letter-spacing: .08em; text-transform: uppercase; }
.comic-title { margin: 0; font: 400 clamp(44px, 7vw, 80px)/.95 var(--font-comic); letter-spacing: .035em; color: var(--c-ink);
  text-shadow: 3px 3px 0 var(--c-panel-ink), 6px 6px 0 var(--c-accent); font-synthesis: none; }
.case__score { display: flex; gap: 28px; margin: 0; }
.case__score div { display: grid; }
.case__score dt { color: var(--c-muted); font-size: 14px; order: 2; }
.case__score dd { margin: 0; font: 400 40px/1 var(--font-comic); letter-spacing: .04em; }
.case__meter { height: 12px; margin: 0 0 48px; border: 3px solid var(--c-panel-ink); border-radius: 99px; background: var(--c-surface); overflow: hidden; }
.case__meter span { display: block; height: 100%; background: var(--c-accent); }
.tier { position: relative; isolation: isolate; margin: 0 0 40px; padding: 28px 24px 20px; border: 4px solid var(--c-panel-ink); border-radius: 8px;
  background: var(--c-surface); box-shadow: 8px 8px 0 var(--c-panel-ink); }
.tier::after { content: ""; position: absolute; inset: 0; z-index: -1; pointer-events: none; border-radius: inherit;
  background-image: radial-gradient(var(--comic-dot) 1.4px, transparent 1.9px); background-size: 9px 9px;
  -webkit-mask-image: linear-gradient(135deg, #000, transparent 70%); mask-image: linear-gradient(135deg, #000, transparent 70%); }
.tier__head { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 4px 16px; margin-bottom: 16px; }
.tier__name { margin: 0; font: 400 30px/1 var(--font-comic); letter-spacing: .05em; color: var(--metal); }
.tier__note { margin: 0; color: var(--c-muted); font-size: 15px; }
.tier__list { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(104px, 1fr)); gap: 16px 12px; }
.tier__list > li { min-width: 0; }
button.award { display: grid; justify-items: center; gap: 6px; width: 100%; min-height: 44px; padding: 4px; border: 0; border-radius: 8px;
  background: none; color: inherit; font: inherit; text-align: center; cursor: pointer; }
.award img, .award svg { width: 100%; max-width: 104px; height: auto; aspect-ratio: 1; }
.award__title { font-size: 13px; line-height: 1.25; overflow-wrap: anywhere; }
.award__date { color: var(--c-muted); font-size: 12px; }
.award--locked img { opacity: .45; }
.award--locked .award__title { color: var(--c-muted); }
.award:focus-visible { outline: 3px solid var(--c-accent); outline-offset: 2px; }
@media (prefers-reduced-motion: no-preference) {
  .award img, .award svg { transition: transform .18s ease-out; }
  .award:hover img, .award:hover svg, .award:focus-visible img, .award:focus-visible svg { transform: translateY(-2px) scale(1.04); }
}
.case__foot, .case__hint { color: var(--c-muted); font-size: 14px; }
.case__hint { margin: -32px 0 40px; }
@media (max-width: 480px) {
  .case { padding: 32px 16px 56px; }
  .tier { padding: 22px 12px 14px; }
  .tier__list { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px 6px; }
  .case__score { gap: 20px; }
}
/* badge-details.css, kept in step with promo/site/badge-details.css (shared with the site) */
html:has(.badge-detail[open]) { overflow: hidden; }
.badge-detail { --badge-metal: var(--c-bronze); position: fixed; inset: 0; margin: auto; padding: 0;
  width: min(820px, calc(100% - 32px)); max-width: none; max-height: calc(100dvh - 32px); overflow: hidden; color: var(--c-ink);
  background: var(--c-surface); border: 4px solid var(--c-panel-ink); border-radius: 12px; box-shadow: 8px 8px 0 var(--c-panel-ink); font-family: var(--font-text); }
.badge-detail[data-tier='Silver'] { --badge-metal: var(--c-silver); }
.badge-detail[data-tier='Gold'] { --badge-metal: var(--c-gold); }
.badge-detail[data-tier='Legendary'] { --badge-metal: var(--c-legendary); }
.badge-detail::backdrop { background: color-mix(in srgb, var(--c-panel-ink) 84%, transparent); }
.badge-detail__body { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); align-items: center; gap: 32px;
  max-height: calc(100dvh - 40px); padding: 64px 32px 36px; overflow-y: auto; overscroll-behavior: contain; }
.badge-detail__image { display: block; width: 100%; max-width: 320px; height: auto; aspect-ratio: 1; margin: auto; object-fit: contain; }
.badge-detail__copy { min-width: 0; }
.badge-detail h2 { margin: 0 0 12px; font: 400 clamp(34px, 4.8vw, 56px)/1.05 var(--font-comic); letter-spacing: .035em; text-wrap: balance; }
.badge-detail__meta { color: var(--badge-metal); font-size: 17px; font-weight: 600; margin: 0 0 20px; }
#badge-detail-description { font-size: 20px; line-height: 1.6; max-width: 40ch; margin: 0; text-wrap: pretty; }
.badge-detail__close { position: absolute; z-index: 1; top: 12px; right: 12px; display: flex; align-items: center; gap: 8px; min-height: 44px;
  padding: 8px 12px; border: 1px solid var(--c-line); border-radius: 6px; background: var(--c-ground); color: var(--c-ink); font: 600 16px var(--font-text); cursor: pointer; }
.badge-detail__close:hover { border-color: var(--c-accent); }
.badge-detail__close:focus-visible { outline: 3px solid var(--c-accent); outline-offset: 3px; }
@media (max-width: 600px) {
  .badge-detail__body { grid-template-columns: minmax(0, 1fr); gap: 20px; padding: 60px 24px 28px; }
  .badge-detail__image { max-width: min(240px, 34dvh); }
  .badge-detail h2 { font-size: 36px; }
  #badge-detail-description { font-size: 18px; }
  .badge-detail__meta { margin-bottom: 12px; }
}
@media (prefers-reduced-motion: no-preference) {
  .badge-detail[open]::backdrop { animation: badge-backdrop-in 180ms ease-out both; }
  .badge-detail[data-closing]::backdrop { animation: badge-backdrop-out 180ms ease-in both; }
}
@keyframes badge-backdrop-in { from { opacity: 0; } to { opacity: 1; } }
@keyframes badge-backdrop-out { from { opacity: 1; } to { opacity: 0; } }
`;

// Runs in the page: builds the case from the embedded data with textContent only, then wires the shared popup.
function page(data) {
  const $ = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  // a locked badge: an ink medal with a "?" in the tier's metal, as an SVG data URI (also what the popup enlarges)
  const svg = body => 'data:image/svg+xml;base64,' + btoa(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256">${body}</svg>`);
  const medal = () => svg(`<circle cx="128" cy="128" r="100" fill="none" stroke="${data.theme.muted}" stroke-width="6" stroke-dasharray="14 10"/><text x="128" y="128" dy=".35em" text-anchor="middle" font-family="Bangers, Arial Black, sans-serif" font-size="110" fill="${data.theme.muted}">?</text>`);
  const star = metal => svg(`<circle cx="128" cy="128" r="100" fill="${data.theme.panelInk}" stroke="${metal}" stroke-width="8"/><path fill="${metal}" transform="translate(68 66) scale(5)" d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7.1L12 17.3 5.8 21l1.6-7.1L2 9.2l7.1-.6z"/>`);
  // dates in the reader's own calendar day (the export stores UTC timestamps)
  const day = iso => { const d = new Date(iso); return isNaN(d) ? '' : d.toLocaleDateString('en-CA'); };
  const got = data.badges.filter(b => b.earned), points = got.reduce((n, b) => n + b.points, 0);
  const root = document.querySelector('main');
  const head = $('header', 'case__head'), title = $('div');
  title.append($('h1', 'comic-title', data.edition.title), $('p', 'case__kicker', data.edition.name ? `${data.edition.name} · trophy case` : 'Trophy case'));
  const score = $('dl', 'case__score');
  for (const [k, v] of [['badges earned', `${got.length}/${data.badges.length}`], ['points', String(points)]]) { const d = $('div'); d.append($('dt', null, k), $('dd', null, v)); score.append(d); }
  head.append(title, score);
  const meter = $('div', 'case__meter'), bar = $('span');
  bar.style.width = `${data.badges.length ? (got.length / data.badges.length) * 100 : 0}%`;
  meter.setAttribute('role', 'img'); meter.setAttribute('aria-label', `${got.length} of ${data.badges.length} badges earned`);
  meter.append(bar);
  root.append(head, meter, $('p', 'case__hint', 'Click a badge to see it up close.'));
  const rows = [];
  for (const tier of ['Bronze', 'Silver', 'Gold', 'Legendary']) {
    const list = data.badges.filter(b => b.tier === tier);
    if (!list.length) continue;
    const panel = $('section', 'tier'), h = $('div', 'tier__head'), ul = $('ul', 'tier__list');
    panel.style.setProperty('--metal', data.theme.metals[tier]);
    const won = list.filter(b => b.earned), pts = won.reduce((n, b) => n + b.points, 0);
    h.append($('h2', 'tier__name', tier), $('p', 'tier__note', `${won.length} of ${list.length} earned · ${pts} of ${list.length * list[0].points} points`));
    for (const b of list) {
      const src = b.earned ? (b.image || star(data.theme.metals[tier])) : medal();   // earned but art missing: a tier star, not a lock
      rows.push({...b, src});
      const li = $('li'), btn = $('button', `award${b.earned ? '' : ' award--locked'}`), img = $('img');
      btn.type = 'button'; btn.dataset.awardId = b.id; btn.dataset.awardStyle = data.style;
      btn.setAttribute('aria-haspopup', 'dialog'); btn.setAttribute('aria-label', b.earned ? `View ${b.title}` : `Locked ${tier} badge`);
      img.alt = ''; img.width = 256; img.height = 256; img.src = src; img.decoding = 'async';
      btn.append(img, $('span', 'award__title', b.earned ? b.title : 'Locked'));
      if (b.earned && b.unlockedAt) btn.append($('span', 'award__date', day(b.unlockedAt)));
      li.append(btn); ul.append(li);
    }
    panel.append(h, ul); root.append(panel);
  }
  root.append($('p', 'case__foot', `A snapshot of your saved progress${day(data.generatedAt) ? ` on ${day(data.generatedAt)}` : ''}. Run the trophy case command again to refresh it.`));
  const byId = Object.fromEntries(rows.map(r => [r.id, r.src]));
  const points_ = Object.fromEntries(['Bronze', 'Silver', 'Gold', 'Legendary'].map(t => [t, (rows.find(r => r.tier === t) ?? {}).points ?? 0]));
  initBadgeDetails({catalog: rows, points: points_, imageSrc: id => byId[id]});
  const when = Object.fromEntries(rows.filter(r => r.earned && r.unlockedAt).map(r => [r.id, day(r.unlockedAt)]));
  const dlg = document.querySelector('.badge-detail'), pic = dlg.querySelector('img');
  pic.addEventListener('load', () => { pic.style.maxWidth = `${Math.min(320, pic.naturalWidth || 320)}px`; });
  document.addEventListener('click', e => {   // runs after the shared popup's own handler has filled it
    const id = e.target.closest('button[data-award-id]')?.dataset.awardId;
    if (id && when[id] && dlg.open) dlg.querySelector('.badge-detail__meta').textContent += ` · Earned ${when[id]}`;
  });
}

export function renderTrophyCase(snapshot) {
  const d = clean(snapshot ?? {}), t = d.theme;
  const font = (name, uri) => uri ? `@font-face { font-family: "${name}"; src: url("${uri}") format("woff2"); font-display: block; }\n` : '';
  const vars = `:root { --c-ground: ${t.ground}; --c-surface: ${t.surface}; --c-card: ${t.card}; --c-ink: ${t.ink}; --c-muted: ${t.muted}; --c-line: ${t.line};
  --c-panel-ink: ${t.panelInk}; --c-accent: ${t.accent}; --c-bronze: ${t.metals.Bronze}; --c-silver: ${t.metals.Silver}; --c-gold: ${t.metals.Gold}; --c-legendary: ${t.metals.Legendary}; }`;
  const label = d.edition.name ? `${d.edition.title} · ${d.edition.name} trophy case` : `${d.edition.title} · trophy case`;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; font-src data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'">
<meta name="referrer" content="no-referrer">
<title>${label.replace(/[<&"]/g, c => ({'<': '&lt;', '&': '&amp;', '"': '&quot;'})[c])}</title>
<style>${font('Ada Comic', d.fonts.comic)}${font('Ada Text', d.fonts.text)}${vars}${CSS}</style>
</head>
<body>
<main class="case"></main>
<noscript><p style="padding:24px">The trophy case needs JavaScript to draw your badges.</p></noscript>
<script type="application/json" id="trophy-data">${embed(d)}</script>
<script>
${initBadgeDetails.toString()}
(${page.toString()})(JSON.parse(document.getElementById('trophy-data').textContent));
</script>
</body>
</html>
`;
}
