// Every colour on the site. build.mjs writes theme.css from this object, and the Remotion stage reads it as a prop,
// so a re-skin edits this file only. Tier metals follow the badge art (tools/make_badges.py AURA/RING).
export const THEME = {
  ground: '#16120E',      // page ground and stage
  surface: '#211B15',     // the second ground (badge case)
  ink: '#F2E6CC',         // text on the ground (Ada's cream)
  muted: '#B8AA92',       // secondary text
  accent: '#E07A4F',      // buttons and links (Ada's jumpsuit, lifted for contrast)
  accentInk: '#16120E',   // text on the accent
  line: '#3A3229',        // hairlines and borders
  panelInk: '#0B0907',    // comic panel borders, ink outlines and ink drop shadows
  card: '#25211C',        // in-app banner and toast
  cardLine: '#4A4238',
  cardMuted: '#9D917E',
  metals: { Bronze: '#E0904F', Silver: '#C9D0DC', Gold: '#F0BE3C', Legendary: '#E8D24A' },
  legendary: ['#E0483E', '#F0A23A', '#E8D24A', '#4FB36B', '#3D8FD6', '#8A5BD6'],  // rainbow stops for the Legendary ring
};

// CSS custom properties, including the taste kit's --p-* tokens, all derived from THEME.
export const themeCss = (t = THEME) => `:root {
  --c-ground: ${t.ground}; --c-surface: ${t.surface}; --c-ink: ${t.ink}; --c-muted: ${t.muted};
  --c-accent: ${t.accent}; --c-accent-ink: ${t.accentInk}; --c-line: ${t.line};
  --c-card: ${t.card}; --c-panel-ink: ${t.panelInk}; --c-card-line: ${t.cardLine}; --c-card-muted: ${t.cardMuted};
  --c-bronze: ${t.metals.Bronze}; --c-silver: ${t.metals.Silver}; --c-gold: ${t.metals.Gold}; --c-legendary: ${t.metals.Legendary};
  --c-legendary-ring: linear-gradient(90deg, ${t.legendary.join(', ')});
  --p-bg: ${t.ground}; --p-surface: ${t.surface}; --p-ink: ${t.ink}; --p-muted: ${t.muted};
  --p-accent: ${t.accent}; --p-accent-ink: ${t.accentInk}; --p-action: ${t.accent}; --p-action-ink: ${t.accentInk};
  --p-inv-bg: ${t.ink}; --p-inv-surface: ${t.ink}; --p-inv-ink: ${t.ground}; --p-inv-muted: ${t.surface};
  --p-inv-accent: ${t.ground}; --p-inv-accent-ink: ${t.ink}; --p-inv-action: ${t.ground}; --p-inv-action-ink: ${t.ink};
}
`;
