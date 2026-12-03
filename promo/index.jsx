import React from 'react';
import {registerRoot, Composition} from 'remotion';
import {UnlockDemo, DURATION, FPS, W, H} from './UnlockDemo';

// CLI renders: remotion render promo/index.jsx UnlockDemo out.mp4 --public-dir promo/public
registerRoot(() => <Composition id="UnlockDemo" component={UnlockDemo} durationInFrames={DURATION} fps={FPS} width={W} height={H}/>);
