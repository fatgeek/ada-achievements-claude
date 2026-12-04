import React from 'react';
import {AbsoluteFill, Easing, Img, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {Audio} from '@remotion/media';

// A rendered (not recorded) unlock: a mock Claude Code desktop chat, the Green Light banner and toast
// with the coin chime, then /achievements, then an end card. 1280x720 at 30 fps.
export const FPS = 30;
export const DURATION = 16 * FPS;
export const W = 1280, H = 720;

// Review pages set window.ADA_ASSETS; a CLI render reads promo/public/ via staticFile.
const asset = (p) => (typeof window !== 'undefined' && window.ADA_ASSETS !== undefined ? window.ADA_ASSETS + p : staticFile(p));

const C = {bg: '#1f1e1c', side: '#191816', line: '#2e2c29', text: '#e8e4dc', dim: '#9b958b', faint: '#6f6a62',
  card: '#2a2825', bronze: '#D08A4A', ok: '#8fbf7a', legend: '#c9a0ff'};
const SANS = '-apple-system, "Segoe UI", system-ui, "Helvetica Neue", Arial, sans-serif';
const MONO = '"SF Mono", Menlo, Consolas, "Liberation Mono", monospace';

const T = {  // beats, in frames
  type1: 6, send1: 52, reply: 64, edit: 86, bash: 104, pass: 146, unlock: 152,
  toastOut: 290, type2: 300, send2: 330, list: 338, card: 400,
};
const ASK = 'The date tests keep failing on the 31st. Can you fix it?';
const CMD = '/achievements';

const fade = (f, at, len = 8) => interpolate(f, [at, at + len], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
const typed = (f, at, s, cps = 1.6) => s.slice(0, Math.max(0, Math.min(s.length, Math.floor((f - at) * cps))));

const Star = ({color, size = 13}) => <svg width={size} height={size} viewBox="0 0 24 24" style={{display: 'inline-block', verticalAlign: -1}}>
  <path fill={color} d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7.1L12 17.3 5.8 21l1.6-7.1L2 9.2l7.1-.6z"/></svg>;

const Rise = ({f, at, children, style}) => <div style={{opacity: fade(f, at), transform: `translateY(${(1 - fade(f, at)) * 8}px)`, ...style}}>{children}</div>;

const Tool = ({name, arg, result, f, at, doneAt}) => <Rise f={f} at={at} style={{font: `14px/1.5 ${MONO}`, color: '#a7a196',
  border: `1px solid #34312d`, borderRadius: 9, padding: '8px 12px', margin: '8px 0'}}>
  <b style={{color: C.text}}>{name}</b> {arg}{'  '}
  {doneAt === undefined || f >= doneAt
    ? <span style={{color: C.ok}}>{result}</span>
    : <span style={{color: C.faint}}>{'⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏'[Math.floor(f / 2) % 10]} running</span>}
</Rise>;

const Banner = ({f}) => {
  const {fps} = useVideoConfig();
  const s = spring({frame: f - T.unlock, fps, config: {damping: 14, stiffness: 140}});
  const out = interpolate(f, [T.type2 - 4, T.type2 + 6], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  if (f < T.unlock) return null;
  const glow = interpolate(f, [T.unlock, T.unlock + 20, T.unlock + 60], [0, 1, 0.35], {extrapolateRight: 'clamp'});
  return <div style={{display: 'flex', alignItems: 'center', gap: 16, border: `2px solid ${C.bronze}`, borderRadius: 14,
    padding: '8px 18px 8px 10px', margin: '14px 0 10px', background: '#24221f', opacity: s * out,
    transform: `translateY(${(1 - s) * 24}px) scale(${0.96 + 0.04 * s})`, boxShadow: `0 0 ${28 * glow}px ${C.bronze}66`}}>
    <Img src={asset('badges/test.png')} style={{width: 96, height: 96, transform: `scale(${0.6 + 0.4 * s})`}}/>
    <div style={{flex: 1}}>
      <div style={{fontSize: 11.5, letterSpacing: '.09em', fontWeight: 700, color: C.bronze}}>BRONZE · ACHIEVEMENT UNLOCKED</div>
      <div style={{fontSize: 22, fontWeight: 700, margin: '1px 0'}}>Green Light</div>
      <div style={{color: '#a39d93'}}>Ran a test suite that passed.</div>
    </div>
    <div style={{textAlign: 'right'}}>
      <b style={{color: C.bronze, fontSize: 19, display: 'block'}}>+10</b>
      <small style={{color: '#8a847a'}}>7/50</small>
    </div>
  </div>;
};

const Toast = ({f}) => {
  const {fps} = useVideoConfig();
  const inn = spring({frame: f - T.unlock - 4, fps, config: {damping: 16}});
  const out = interpolate(f, [T.toastOut, T.toastOut + 10], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  if (f < T.unlock) return null;
  return <div style={{position: 'absolute', top: 22, right: 26, width: 350, background: '#2c2a27', border: '1px solid #45413c',
    borderRadius: 11, padding: '11px 14px', boxShadow: '0 10px 30px rgba(0,0,0,.45)', fontSize: 14,
    transform: `translateX(${(1 - inn) * 400 + out * 400}px)`}}>
    <small style={{display: 'block', color: '#8a847a', fontSize: 12, marginBottom: 3}}>ada-achievements</small>
    <Star color={C.bronze}/> ACHIEVEMENT UNLOCKED · Bronze · Green Light — Ran a test suite that passed. (+10)
  </div>;
};

const LIST = [
  ['Bronze', [['Hello, World', 'Started your first session.'], ['Hands On', 'Edited your first file.'], ['Look It Up', 'Ran your first web search.'],
    ['Commitment', 'Made your first git commit.'], ['Plugged In', 'Used your first MCP tool.'], ['Delegator', 'Sent out your first subagent.'], ['Green Light', 'Ran a test suite that passed.'], null, null]],
  ['Silver', [null, null, null]],
  ['Gold', [null, null]],
];
const TIER = {Bronze: C.bronze, Silver: '#B9BBC0', Gold: '#E0B23A'};

const Trophies = ({f}) => <Rise f={f} at={T.list} style={{font: `14px/1.55 ${MONO}`, color: C.dim, border: '1px solid #34312d',
  borderRadius: 9, padding: '10px 14px', margin: '8px 0', height: 300, overflow: 'hidden',
  maskImage: 'linear-gradient(#000 70%, transparent)', WebkitMaskImage: 'linear-gradient(#000 70%, transparent)'}}>
  <div style={{color: C.text, fontWeight: 700}}>Achievements: 7/50 · 70 pts</div>
  {LIST.map(([tier, rows], ti) => <div key={tier} style={{marginTop: 8}}>
    <div style={{color: TIER[tier], fontWeight: 700}}>{tier}</div>
    {rows.map((r, i) => <div key={i} style={{opacity: fade(f, T.list + 4 + ti * 6 + i * 2, 6)}}>
      {r ? <>  <Star color={TIER[tier]} size={12}/> {r[0]} <span style={{color: C.faint}}>— {r[1]}</span></> : <span style={{color: C.faint}}>  · ???</span>}
    </div>)}
  </div>)}
</Rise>;

const Prompt = ({f}) => {
  const text = f < T.send1 ? typed(f, T.type1, ASK) : f >= T.type2 && f < T.send2 ? typed(f, T.type2, CMD, 0.6) : '';
  const caret = Math.floor(f / 15) % 2 === 0;
  return <div style={{border: '1px solid #3a3733', borderRadius: 14, padding: '16px 18px', background: '#262421', height: 64,
    color: text ? C.text : C.faint}}>
    {text || 'Reply…'}{text && caret ? <span style={{borderLeft: `2px solid ${C.text}`, marginLeft: 1}}/> : null}
  </div>;
};

const Chat = ({f}) => {
  const second = f >= T.send2;
  // The first exchange scrolls up and away when /achievements is sent.
  const lift = interpolate(f, [T.send2, T.send2 + 12], [0, -330], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
  return <AbsoluteFill style={{background: C.bg, color: C.text, fontFamily: SANS, fontSize: 16, lineHeight: 1.55}}>
    <div style={{position: 'absolute', left: 0, top: 0, bottom: 0, width: 250, background: C.side, borderRight: `1px solid ${C.line}`,
      padding: '20px 14px', color: C.dim, fontSize: 14}}>
      <div style={{margin: '4px 10px 12px', fontSize: 11.5, letterSpacing: '.08em', textTransform: 'uppercase', color: C.faint, fontWeight: 600}}>Sessions</div>
      {['Fix flaky date parser', 'Refactor billing module', 'Write release notes', 'Bump dependencies'].map((s, i) =>
        <div key={s} style={{padding: '7px 10px', borderRadius: 7, marginBottom: 2, background: i === 0 ? C.card : 'none', color: i === 0 ? C.text : C.dim}}>{s}</div>)}
    </div>
    <div style={{position: 'absolute', left: 300, top: 0, width: 680, bottom: 110, overflow: 'hidden', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', paddingBottom: 4}}>
      <div style={{transform: `translateY(${lift}px)`, opacity: second ? interpolate(f, [T.send2, T.send2 + 10], [1, 0], {extrapolateRight: 'clamp'}) : 1, position: second ? 'absolute' : 'relative', bottom: second ? 4 : undefined, width: '100%'}}>
        {f >= T.send1 && <Rise f={f} at={T.send1} style={{background: C.card, borderRadius: 12, padding: '10px 14px', margin: '0 0 14px auto', width: 'fit-content', maxWidth: 520}}>{ASK}</Rise>}
        {f >= T.reply && <Rise f={f} at={T.reply}><p style={{margin: '8px 0'}}>The parser rolled into the next month when the day didn't exist. I clamped it and added month-end cases.</p></Rise>}
        {f >= T.edit && <Tool f={f} at={T.edit} name="Edit" arg="src/dates.ts" result="+6 −2"/>}
        {f >= T.bash && <Tool f={f} at={T.bash} doneAt={T.pass} name="Bash" arg="npm test" result="48 passed"/>}
        <Banner f={f}/>
      </div>
      {second && <div>
        <Rise f={f} at={T.send2} style={{background: C.card, borderRadius: 12, padding: '10px 14px', margin: '0 0 6px auto', width: 'fit-content', fontFamily: MONO, fontSize: 15}}>{CMD}</Rise>
        {f >= T.list && <Trophies f={f}/>}
      </div>}
    </div>
    <div style={{position: 'absolute', left: 300, width: 680, bottom: 30}}><Prompt f={f}/></div>
    <Toast f={f}/>
  </AbsoluteFill>;
};

const EndCard = ({f}) => {
  const {fps} = useVideoConfig();
  const s = spring({frame: f - T.card - 6, fps, config: {damping: 13}});
  return <AbsoluteFill style={{background: `#141311`, alignItems: 'center', justifyContent: 'center',
    fontFamily: SANS, color: C.text, opacity: fade(f, T.card, 10)}}>
    <div style={{display: 'flex', alignItems: 'center', gap: 36}}>
      <Img src={asset('badges/completionist.png')} style={{width: 260, height: 260, transform: `scale(${0.5 + 0.5 * s})`}}/>
      <div style={{transform: `translateX(${(1 - s) * 30}px)`}}>
        <div style={{fontSize: 56, fontWeight: 800, letterSpacing: '-.01em'}}>Ada's Achievements</div>
        <div style={{fontSize: 23, color: C.dim, margin: '4px 0 26px'}}>50 achievements for your Claude Code work.</div>
        <div style={{font: `15px ${MONO}`, background: '#262421', border: '1px solid #3a3733', borderRadius: 10, padding: '12px 16px', width: 'fit-content'}}>
          /plugin marketplace add fatgeek/ada-achievements-claude<br/>/plugin install ada-achievements@ada-achievements
        </div>
        <div style={{fontSize: 13, color: C.faint, marginTop: 18}}>Unofficial community plugin. Not affiliated with Anthropic.</div>
      </div>
    </div>
  </AbsoluteFill>;
};

export const UnlockDemo = () => {
  const f = useCurrentFrame();
  return <AbsoluteFill>
    <Chat f={f}/>
    {f >= T.card && <EndCard f={f}/>}
    <Sequence from={T.unlock} durationInFrames={2 * FPS}><Audio src={asset('unlock.wav')} volume={0.8}/></Sequence>
  </AbsoluteFill>;
};
