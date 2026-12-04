// QA: npm run qa -- <review page URL>. Plays the Player across the unlock and the loop; prints console errors.
// Drive the preview's Player: play through the end and loop, then report errors and state.
const [,, url] = process.argv;
const {spawn} = await import('node:child_process');
const port = 9333;
const ch = spawn('chromium', ['--headless', '--no-sandbox', `--remote-debugging-port=${port}`, '--autoplay-policy=no-user-gesture-required', 'about:blank'], {stdio: 'ignore', detached: true});
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
let targets;
for (let i = 0; i < 40; i++) { try { targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); break; } catch { await sleep(250); } }
const page = targets.find(t => t.type === 'page');
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise(r => ws.onopen = r);
let id = 0; const pending = {};
const send = (method, params = {}) => new Promise(r => { const i = ++id; pending[i] = r; ws.send(JSON.stringify({id: i, method, params})); });
ws.onmessage = (m) => { const d = JSON.parse(m.data);
  if (d.id && pending[d.id]) pending[d.id](d.result);
  if (d.method === 'Runtime.consoleAPICalled') console.log('console', d.params.type, d.params.args.map(a => a.value ?? a.description).join(' '));
  if (d.method === 'Runtime.exceptionThrown') console.log('EXC', d.params.exceptionDetails.exception?.description ?? d.params.exceptionDetails.text);
};
await send('Runtime.enable'); await send('Page.enable');
await send('Page.navigate', {url}); await sleep(3000);
const ev = async (e) => (await send('Runtime.evaluate', {expression: e, awaitPromise: true, returnByValue: true}))?.result?.value;
console.log('start', await ev('window.player.getCurrentFrame()'));
await ev('window.player.seekTo(140); window.player.play(); 1'); await sleep(3000);
console.log('after unlock', await ev('window.player.getCurrentFrame()'), await ev('document.body.innerText.slice(0,0)+document.querySelector("#player").innerText.slice(0,120)'));
await ev('window.player.seekTo(470); 1'); await sleep(2500);   // runs past the end and loops
console.log('after loop', await ev('window.player.getCurrentFrame()'), await ev('window.player.isPlaying()'));
await ev('window.player.seekTo(145); 1'); await sleep(2500);
console.log('second unlock', await ev('window.player.getCurrentFrame()'), await ev('window.player.isPlaying()'));
console.log('svg/error?', await ev('document.querySelector("#player").innerHTML.match(/error|Error|warning/g)?.slice(0,5)'));
process.kill(-ch.pid); process.exit(0);
