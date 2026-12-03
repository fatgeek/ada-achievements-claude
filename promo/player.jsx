import React, {useEffect, useRef} from 'react';
import {createRoot} from 'react-dom/client';
import {Player} from '@remotion/player';
import {UnlockDemo, DURATION, FPS, W, H} from './UnlockDemo';

// Remotion Player review page for the unlock demo; volume starts at 15%.
const App = () => {
  const ref = useRef(null);
  useEffect(() => { ref.current?.setVolume(0.15); window.player = ref.current; }, []);
  return <Player ref={ref} component={UnlockDemo} durationInFrames={DURATION} fps={FPS}
    compositionWidth={W} compositionHeight={H} controls loop style={{width: '100%'}} acknowledgeRemotionLicense/>;
};
createRoot(document.getElementById('player')).render(<App/>);
