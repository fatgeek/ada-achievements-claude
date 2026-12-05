// Site regression tests: `npm run test:site` from promo/ (builds the site first).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync, existsSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {copyCommand} from './copy.js';

const SITE = dirname(fileURLToPath(import.meta.url));
const OUT = join(SITE, '../out/site');
const button = () => ({textContent: 'Copy', dataset: {}});

test('#10 every shipped web font has its OFL notice, in the source and the build', () => {
  for (const dir of [join(SITE, 'fonts'), join(OUT, 'fonts')]) {
    const files = readdirSync(dir);
    for (const family of ['bowlbyone', 'worksans', 'jetbrainsmono', 'bangers']) {
      const notice = `${family}-OFL.txt`;
      assert.ok(files.includes(notice), `${dir} is missing ${notice}`);
      assert.match(readFileSync(join(dir, notice), 'utf8'), /SIL Open Font License, Version 1\.1/);
    }
    assert.equal(files.filter(f => f.endsWith('.woff2')).length, 4, 'a new font needs its notice added here');
  }
});

test('#11 every badge opens a readable detail popup (tap or keyboard), with its own 512px art in each style', () => {
  const jsx = readFileSync(join(SITE, 'site.jsx'), 'utf8');
  assert.match(jsx, /<button type="button" className="award" data-award-id=\{r\.id\} data-award-style=\{style\}/, 'each badge is a real button');
  assert.match(jsx, /initBadgeDetails\(/);
  assert.match(readFileSync(join(OUT, 'index.html'), 'utf8'), /href="badge-details\.css"/);
  assert.match(readFileSync(join(OUT, 'badge-details.css'), 'utf8'), /#badge-detail-description \{ font-size: 20px/);
  for (const style of ['aura', 'ring']) {
    const dir = join(OUT, 'img/badge-details', style);
    const ids = readdirSync(join(OUT, 'badges', style));
    assert.deepEqual(readdirSync(dir).sort(), ids.sort(), `${style}: a detail image for every badge`);
    const png = readFileSync(join(dir, ids[0]));
    assert.equal(png.readUInt32BE(16), 512, 'detail art is 512px wide');
  }
});

test('#12 the custom-badge steps start by cloning the source, before any tools/ command', () => {
  const html = readFileSync(join(OUT, 'index.html'), 'utf8');
  const section = html.slice(html.indexOf('id="character"'), html.indexOf('id="install"'));
  const clone = section.indexOf('git clone https://github.com/');
  assert.ok(clone > 0, 'no git clone step in the character section');
  assert.ok(clone < section.indexOf('tools/make_badges.py'), 'clone must come before the badge tools');
  assert.match(section, /cd ada-achievements-claude</);
});

test('#13 Copy says Copied when the clipboard write succeeds', async () => {
  const b = button(); let written;
  const r = await copyCommand('cmd', b, {clipboard: {writeText: async t => { written = t; }}, select: () => assert.fail('no select'), wait: 0});
  assert.equal(r, 'copied'); assert.equal(written, 'cmd'); assert.equal(b.textContent, 'Copied');
});

test('#13 Copy selects the command when the clipboard is unavailable (plain HTTP)', async () => {
  const b = button(); let selected = false;
  const r = await copyCommand('cmd', b, {clipboard: undefined, select: () => { selected = true; }, wait: 0});
  assert.equal(r, 'selected'); assert.ok(selected); assert.equal(b.textContent, 'Press Ctrl+C');
});

test('#13 Copy selects the command when the clipboard write is refused', async () => {
  const b = button(); let selected = false;
  const r = await copyCommand('cmd', b, {clipboard: {writeText: async () => { throw new Error('NotAllowedError'); }}, select: () => { selected = true; }, wait: 0});
  assert.equal(r, 'selected'); assert.ok(selected); assert.equal(b.textContent, 'Press Ctrl+C');
});

test('#13 the label returns to Copy afterwards', async () => {
  const b = button();
  await copyCommand('cmd', b, {clipboard: {writeText: async () => {}}, wait: 5});
  await new Promise(r => setTimeout(r, 20));
  assert.equal(b.textContent, 'Copy');
});

test('the build output exists (run npm run site first)', () => assert.ok(existsSync(join(OUT, 'index.html'))));
