import React from 'react';
import {AbsoluteFill, Easing, Img, interpolate, random, Sequence, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {Audio} from '@remotion/media';

// The landing page's hero: a comic splash panel. Ada stands full figure in an ink-and-halftone splash; on the unlock
// the splash floods with the tier's metal, the drawn DING! pops by her raised hand, and the banner slides in.
// Driven only by the frame. Colours come in as `t` (site/theme.js THEME), art as asset URLs, so a re-skin edits no code.
export const HERO = {fps: 30, frames: 105, w: 1000, h: 820};
export const HERO_NARROW = {...HERO, w: 720, h: 1060};   // phones: the banner on top, Ada below
const FIG = 1227 / 2273;                                  // the hero figure's aspect (width / height)

// Every position derives from the composition size, so the page can size the stage to whatever box it gets.
const LAYOUT = {
  // Ada is sized so the splash (radius up to ~0.5 of the panel) contains her whole figure, head to boots.
  wide: (w, h) => { const ah = h * 0.7, aw = ah * FIG, cx = 330, cy = h * 0.5;
    return {ada: [cx - aw / 2, cy - ah / 2, aw, ah], ding: [cx + aw * 0.36, cy - ah * 0.62, 260], banner: [w - 470, h * 0.42 - 70, 450], toast: 'bottom'}; },
  narrow: (w, h) => { const ah = Math.min((h - 230) * 0.78, 640), aw = ah * FIG, cx = w * 0.42, cy = 200 + (h - 200) / 2;
    return {ada: [cx - aw / 2, cy - ah / 2, aw, ah], ding: [cx + aw * 0.36, cy - ah * 0.6, 220], banner: [24, 24, w - 48], toast: null}; },
};
const U = 18;          // unlock frame: the chime starts here

const DISPLAY = '"Bowlby One", "Arial Black", sans-serif';
const SANS = '"Work Sans", system-ui, sans-serif';
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'};
const ease = (f, a, b, from, to, e = Easing.out(Easing.exp)) => interpolate(f, [a, b], [from, to], {...clamp, easing: e});

// An irregular ink blob around a centre: seeded, so it is the same splash on every frame and every render.
const blob = (cx, cy, rx, ry, seed, n = 22) => {
  const pts = Array.from({length: n}, (_, i) => {
    const a = (i / n) * Math.PI * 2, k = 0.84 + random(`${seed}${i}`) * 0.3;
    return [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k];
  });
  const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  let d = `M${mid(pts[n - 1], pts[0]).join(',')}`;
  for (let i = 0; i < n; i++) d += ` Q${pts[i].join(',')} ${mid(pts[i], pts[(i + 1) % n]).join(',')}`;
  return d + 'Z';
};

// The splash behind Ada: cream halftone at rest; on the unlock the tier's metal floods in (rays for Gold and Legendary).
const Splash = ({tier, f, t, ada}) => {
  const {width: W, height: H} = useVideoConfig();
  const [x, y, w, h] = ada, cx = x + w * 0.5, cy = y + h * 0.5;
  // the blob's points reach 0.84-1.14 x its radii: big enough to hold the whole figure, small enough never to meet an edge
  const rx = Math.min(w * 1.15, (Math.min(cx, W - cx) - 14) / 1.14), ry = Math.min(h * 0.62, (Math.min(cy, H - cy) - 12) / 1.14);
  const path = blob(cx, cy, rx, ry, 'splash');
  // full size at every frame (a growing splash would let her boots poke past its edge); only the colour floods in
  const flood = ease(f, U - 1, U + 12, 0, 1);
  const metal = t.metals[tier], rays = tier === 'Gold' || tier === 'Legendary';
  return <svg style={{position: 'absolute', inset: 0, width: '100%', height: '100%', overflow: 'visible'}}>
    <defs>
      <pattern id="dots-rest" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><circle cx="7" cy="7" r="2.6" fill={t.ink} opacity=".28"/></pattern>
      <pattern id="dots-hot" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><circle cx="6" cy="6" r="3.1" fill={metal}/></pattern>
      <clipPath id="splash-clip"><path d={path}/></clipPath>
    </defs>
    <g>
      <path d={path} fill={t.surface}/>
      <path d={path} fill="url(#dots-rest)"/>
      <g clipPath="url(#splash-clip)" opacity={flood}>
        <path d={path} fill={metal} opacity=".22"/>
        <path d={path} fill="url(#dots-hot)" opacity=".75"/>
        {rays && Array.from({length: 18}, (_, i) => {
          const a = (i / 18) * Math.PI * 2, s = Math.PI / 18 * 0.45, R = Math.max(w, h);
          const p = q => `${cx + Math.cos(q) * R},${cy + Math.sin(q) * R}`;
          return <path key={i} d={`M${cx},${cy} L${p(a - s)} L${p(a + s)} Z`} fill={tier === 'Legendary' ? t.legendary[i % t.legendary.length] : metal} opacity=".3"/>;
        })}
      </g>
      <path d={path} fill="none" stroke={t.panelInk} strokeWidth="7" strokeLinejoin="round"/>
    </g>
  </svg>;
};

// Ada: still, then a short anticipation dip, a lift and a settle on the unlock. Feet stay planted (origin at her boots).
const Ada = ({f, src, at}) => {
  const lift = interpolate(f, [U - 5, U, U + 6, U + 18], [0, 6, -14, 0], {...clamp, easing: Easing.inOut(Easing.quad)});
  return <Img src={src} style={{position: 'absolute', left: at[0], top: at[1], width: at[2], height: at[3], translate: `0 ${lift}px`}}/>;
};

// The drawn DING! (Codex's art): one beat with the chime, then a still hold.
const Ding = ({f, src, at}) => {
  if (f < U) return null;
  const pop = interpolate(f, [U, U + 5, U + 12], [0.6, 1.06, 1], {...clamp, easing: Easing.out(Easing.quad)});
  return <Img src={src} style={{position: 'absolute', left: at[0], top: at[1], width: at[2], scale: String(pop), rotate: '-6deg', transformOrigin: '20% 80%',
    opacity: ease(f, U, U + 3, 0, 1)}}/>;
};

// The chime made visible: three rings leave the badge, staggered, and fade.
const Rings = ({f, color, cx, cy}) => f < U + 2 || f > U + 48 ? null : <svg style={{width: '100%', height: '100%', position: 'absolute', inset: 0, overflow: 'visible'}}>
  {[0, 5, 10].map(d => {
    const tt = f - U - 2 - d;
    if (tt < 0 || tt > 36) return null;
    return <circle key={d} cx={cx} cy={cy} r={ease(tt, 0, 36, 56, 210)} fill="none" stroke={color}
      strokeWidth={5 - d / 4} opacity={ease(tt, 0, 36, 0.85, 0, Easing.in(Easing.quad))}/>;
  })}
</svg>;

const PAD = 12, BADGE = 112;
// The in-app banner, drawn as a comic caption box: ink border and an ink drop shadow, in the tier's metal.
const Banner = ({f, a, badge, t, at}) => {
  const {fps} = useVideoConfig();
  const s = spring({frame: f - U, fps, config: {damping: 16, stiffness: 150}});
  const pop = spring({frame: f - U - 2, fps, config: {damping: 11, stiffness: 180}});
  if (f < U) return null;
  const color = t.metals[a.tier];
  return <div style={{position: 'absolute', left: at[0], top: at[1], width: at[2], display: 'flex', alignItems: 'center', gap: 16,
    background: t.card, border: `4px solid ${t.panelInk}`, outline: `3px solid ${color}`, outlineOffset: -9, borderRadius: 10,
    padding: `${PAD}px 20px ${PAD}px ${PAD}px`, fontFamily: SANS, color: t.ink, boxShadow: `7px 7px 0 ${t.panelInk}`,
    opacity: s, translate: `${(1 - s) * 60}px 0`}}>
    <Img src={badge} style={{width: BADGE, height: BADGE, flex: 'none', scale: String(0.4 + 0.6 * pop)}}/>
    <div style={{flex: 1, minWidth: 0}}>
      <div style={{fontSize: 12, letterSpacing: '.08em', fontWeight: 600, color, whiteSpace: 'nowrap'}}>{a.tier.toUpperCase()} · ACHIEVEMENT UNLOCKED</div>
      <div style={{fontFamily: DISPLAY, fontSize: 30, lineHeight: 1.1, margin: '4px 0'}}>{a.title}</div>
      <div style={{fontSize: 17, color: t.muted}}>{a.blurb}</div>
    </div>
    <div style={{fontFamily: DISPLAY, fontSize: 26, color}}>+{a.points}</div>
  </div>;
};

const Toast = ({f, a, t, at}) => {
  const {fps} = useVideoConfig();
  const inn = spring({frame: f - U - 5, fps, config: {damping: 18}});
  if (f < U) return null;
  return <div style={{position: 'absolute', ...(at === 'bottom' ? {bottom: 28} : {top: 24}), right: 28, width: 300, background: t.card, border: `3px solid ${t.panelInk}`,
    borderRadius: 10, padding: '10px 14px', fontFamily: SANS, fontSize: 15, whiteSpace: 'nowrap', color: t.ink, boxShadow: `5px 5px 0 ${t.panelInk}`,
    translate: `${(1 - inn) * 400}px 0`}}>
    <div style={{fontSize: 12, color: t.cardMuted, marginBottom: 3}}>ada-achievements</div>
    <svg width="13" height="13" viewBox="0 0 24 24" style={{display: 'inline-block', verticalAlign: -1, marginRight: 5}}><path fill={t.metals[a.tier]}
      d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7.1L12 17.3 5.8 21l1.6-7.1L2 9.2l7.1-.6z"/></svg><b style={{color: t.metals[a.tier]}}>{a.tier}</b> · {a.title} <span style={{color: t.cardMuted}}>(+{a.points})</span>
  </div>;
};

// props: a = {id, tier, title, blurb, points}; t = THEME; ada, sfx, badge, chime are asset URLs.
export const HeroUnlock = ({a, t, ada, sfx, badge, chime, layout = 'wide', reducedMotion = false}) => {
  const frame = useCurrentFrame();
  const f = reducedMotion ? HERO.frames - 1 : frame;   // reduced motion: always the settled final frame
  const {width, height} = useVideoConfig();
  const L = LAYOUT[layout](width, height), c = PAD + 4 + BADGE / 2;
  return <AbsoluteFill style={{background: t.ground, overflow: 'hidden'}}>
    <Splash tier={a.tier} f={f} t={t} ada={L.ada}/>
    <Ada f={f} src={ada} at={L.ada}/>
    <Ding f={f} src={sfx} at={L.ding}/>
    <Rings f={f} color={t.metals[a.tier]} cx={L.banner[0] + c} cy={L.banner[1] + c}/>
    <Banner f={f} a={a} badge={badge} t={t} at={L.banner}/>
    {L.toast && <Toast f={f} a={a} t={t} at={L.toast}/>}
    <Sequence from={U} durationInFrames={60}><Audio src={chime} volume={0.8}/></Sequence>
  </AbsoluteFill>;
};
