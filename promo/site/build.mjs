// Builds the landing page into promo/out/site/: `npm run site` from promo/.
// Reads config.js and theme.js, so a re-skin needs no edit here.
import {build} from 'esbuild';
import {cpSync, mkdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const SITE = dirname(fileURLToPath(import.meta.url));
const PROMO = resolve(SITE, '..');
const OUT = join(PROMO, 'out/site');

// config.js imports the catalog's TypeScript, so bundle it for node before reading it.
const mod = async f => {
  const r = await build({entryPoints: [join(SITE, f)], bundle: true, format: 'esm', platform: 'node', write: false});
  return import('data:text/javascript;base64,' + Buffer.from(r.outputFiles[0].text).toString('base64'));
};
const {CONFIG, CATALOG} = await mod('config.js');
const {themeCss, THEME} = await mod('theme.js');

mkdirSync(OUT, {recursive: true});
await build({entryPoints: [join(SITE, 'site.jsx')], bundle: true, minify: true, format: 'iife', jsx: 'automatic',
  define: {'process.env.NODE_ENV': '"production"'}, outfile: join(OUT, 'app.js'), logLevel: 'warning'});
writeFileSync(join(OUT, 'theme.css'), themeCss());

// The taste kit files the page links (MIT, see kit/LICENSE), vendored so any account can build.
rmSync(join(OUT, 'assets'), {recursive: true, force: true});
cpSync(join(SITE, 'kit'), join(OUT, 'assets'), {recursive: true});

for (const d of ['fonts', 'img']) cpSync(join(SITE, d), join(OUT, d), {recursive: true});
cpSync(join(SITE, 'site.css'), join(OUT, 'site.css'));
cpSync(join(SITE, 'comic.css'), join(OUT, 'comic.css'));   // the shared comic panel kit
cpSync(join(SITE, 'badge-details.css'), join(OUT, 'badge-details.css'));   // the shared badge popup
for (const s of CONFIG.badgeStyles) cpSync(resolve(PROMO, CONFIG.badgeSrc, s), join(OUT, 'badges', s), {recursive: true});
cpSync(resolve(PROMO, CONFIG.chimeSrc), join(OUT, 'chime.wav'));
cpSync(resolve(PROMO, CONFIG.installShot), join(OUT, 'img/shot.png'));
cpSync(join(PROMO, 'public'), join(OUT, 'demo'), {recursive: true});   // the UnlockDemo composition's own assets

// Every badge the catalog names must exist in every style, so a new badge set fails here, not on the page.
const missing = CATALOG.flatMap(r => CONFIG.badgeStyles.flatMap(s => [`badges/${s}/${r.id}.png`, `img/badge-details/${s}/${r.id}.png`]))
  .filter(p => { try { readFileSync(join(OUT, p)); return false; } catch { return true; } });
if (missing.length) throw new Error(`missing badges: ${missing.join(', ')}`);

// {{key}} in index.html comes from CONFIG; install commands are {{install0}}, {{install1}}.
const vars = {...CONFIG, ...Object.fromEntries(CONFIG.install.map((c, i) => [`install${i}`, c])), count: CATALOG.length, themeGround: THEME.ground,
  repoDir: CONFIG.repo.replace(/\/+$/, '').split('/').pop()};   // the folder `git clone` makes
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const html = readFileSync(join(SITE, 'index.html'), 'utf8').replace(/\{\{(\w+)\}\}/g, (m, k) => {
  if (!(k in vars)) throw new Error(`index.html: no config value for ${m}`);
  return esc(vars[k]);
});
writeFileSync(join(OUT, 'index.html'), html);
console.log(`site: ${OUT} (${CATALOG.length} badges, ${CONFIG.badgeStyles.join('/')})`);
