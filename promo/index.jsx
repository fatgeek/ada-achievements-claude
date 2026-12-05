import React from 'react';
import {registerRoot, Composition, staticFile} from 'remotion';
import {UnlockDemo, DURATION, FPS, W, H} from './UnlockDemo';
import {HERO, HERO_NARROW, HeroUnlock} from './site/HeroUnlock';
import {THEME} from './site/theme';

// Renders: npm run still | render | gif | player (see package.json). HeroUnlock is the site's stage, for frame QA:
// build the site first, then render with --public-dir out/site.
const hero = {a: {id: 'test', tier: 'Bronze', title: 'Green Light', blurb: 'Ran a test suite that passed.', points: 10},
  t: THEME, ada: staticFile('img/ada-hero.webp'), sfx: staticFile('img/sfx-ding.webp'), badge: staticFile('badges/aura/test.png'), chime: staticFile('chime.wav')};
registerRoot(() => <>
  <Composition id="UnlockDemo" component={UnlockDemo} durationInFrames={DURATION} fps={FPS} width={W} height={H}/>
  <Composition id="HeroUnlock" component={HeroUnlock} durationInFrames={HERO.frames} fps={HERO.fps} width={HERO.w} height={HERO.h} defaultProps={hero}/>
  <Composition id="HeroNarrow" component={HeroUnlock} durationInFrames={HERO.frames} fps={HERO.fps} width={HERO_NARROW.w} height={HERO_NARROW.h}
    defaultProps={{...hero, layout: 'narrow', a: {id: 'completionist', tier: 'Legendary', title: 'Completionist', blurb: 'Unlocked every other achievement.', points: 100}, badge: staticFile('badges/aura/completionist.png')}}/>
</>);
