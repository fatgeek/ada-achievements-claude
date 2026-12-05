# Adapting the site

The page reads its colours, names and art from a few files, so a version for another host (the Codex plugin, for example) changes those and leaves the page code alone.

| Change | File |
|---|---|
| Colours: ground, text, accent, card, the four tier metals and the Legendary rainbow | `theme.js` (the build writes `theme.css` from it, and the hero animation reads it too) |
| Host and plugin names, repo link, install commands, disclaimer, which badges the hero plays | `config.js` |
| Badge art | `badgeSrc` in `config.js`: one folder per style (`aura/<id>.png`, `ring/<id>.png`) for every id in the catalog |
| Achievement names, tiers and points | the catalog that `config.js` imports (`hooks/catalog.ts` here) |
| Hero character | `heroImage` in `config.js`. A waving figure with no speech bubble, like `img/ada-wave.webp`; the stage draws the DING beside her head |
| Chime | `chimeSrc` in `config.js` |
| Prose that names the host | the copy block marked at the top of `index.html` |

The build stops with a list of missing files when a badge is missing for any catalog id in any style.

Build and look at it:

```sh
cd promo && npm run site          # writes promo/out/site/
npx serve out/site               # or any static file server
```

Fonts live in `fonts/` and are set at the top of `site.css`. `kit/` holds the taste-skill files the page's markup uses (MIT, `kit/LICENSE`); leave them as they are.
