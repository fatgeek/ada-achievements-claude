import React from 'react';
import {registerRoot, Composition} from 'remotion';
import {UnlockDemo, DURATION, FPS, W, H} from './UnlockDemo';

// Renders: npm run still | render | gif | player (see package.json)
registerRoot(() => <Composition id="UnlockDemo" component={UnlockDemo} durationInFrames={DURATION} fps={FPS} width={W} height={H}/>);
