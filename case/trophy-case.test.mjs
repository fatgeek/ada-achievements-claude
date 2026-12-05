// node --test case/ : the shared trophy-case renderer.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderTrophyCase} from './trophy-case.mjs';

const PNG = 'data:image/png;base64,iVBORw0KGgo=';
const theme = {ground: '#16120E', surface: '#211B15', card: '#25211C', ink: '#F2E6CC', muted: '#B8AA92', line: '#3A3229', panelInk: '#0B0907',
  accent: '#E07A4F', metals: {Bronze: '#E0904F', Silver: '#C9D0DC', Gold: '#F0BE3C', Legendary: '#E8D24A'}};
const snap = badges => ({edition: {name: 'Claude', title: "Ada's Achievements"}, theme, style: 'aura', generatedAt: '2026-12-05T05:00:00Z', badges});
const earned = {id: 'agent', title: 'Delegator', blurb: 'Sent out your first subagent.', tier: 'Bronze', points: 10, earned: true, unlockedAt: '2026-12-01T10:00:00Z', image: PNG};
const locked = {id: 'secret-id', title: 'Secret Title', blurb: 'Secret blurb', tier: 'Gold', points: 50, earned: false, image: 'data:image/png;base64,U0VDUkVU'};

test('a locked badge leaks no id, title, blurb or art into the page', () => {
  const html = renderTrophyCase(snap([earned, locked]));
  for (const s of ['secret-id', 'Secret Title', 'Secret blurb', 'U0VDUkVU']) assert.ok(!html.includes(s), `found ${s}`);
  assert.ok(html.includes('Delegator') && html.includes('2026-12-01T10:00:00Z'));
  assert.ok(html.includes('"title":"Locked Gold badge"'), 'the popup names a locked badge in words, not "???"');
});

test('only data: URIs are accepted for art and fonts, so the page never touches the network', () => {
  assert.throws(() => renderTrophyCase(snap([{...earned, image: 'https://example.com/a.png'}])), /data: URI/);
  assert.throws(() => renderTrophyCase({...snap([earned]), fonts: {comic: 'file:///x.woff2'}}), /data: URI/);
  assert.match(renderTrophyCase(snap([earned])), /default-src 'none'; img-src data:; font-src data:/);
});

test('catalog text cannot close the data block or inject markup', () => {
  const html = renderTrophyCase(snap([{...earned, title: '</script><img src=x onerror=alert(1)>', blurb: '<!-- x'}]));
  assert.equal(html.match(/<\/script>/g).length, 2, 'only the page\'s own two script blocks close');
  assert.ok(!html.includes('<img src=x') && !html.includes('<!-- x'));
});

test('theme values must be colours, not CSS that could break out', () => {
  assert.throws(() => renderTrophyCase({...snap([earned]), theme: {...theme, accent: 'red;}</style><script>'}}), /CSS colour/);
});

test('the popup is the shared badge-details script, inlined', () => {
  assert.match(renderTrophyCase(snap([earned])), /function initBadgeDetails\(\{catalog, points, imageSrc\}\)/);
});
