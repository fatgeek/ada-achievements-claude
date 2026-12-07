# Ada's Achievements

Ada's Achievements adds 50 video-game-style achievements to Claude Code. Unlock them as you work: your first edit, sysadmin command, subagent, CLAUDE.md, passing tests, streaks and more. They span four tiers: Bronze, Silver, Gold and Legendary.

Each unlock shows a toast and a trophy banner above the prompt, with a badge starring Ada, a cartoon engineer drawn in a 1950s style. Type `/achievements` to list your trophies, or `/achievements case` to open them as a page in your browser.

Ada is named for [Ada Lovelace](https://en.wikipedia.org/wiki/Ada_Lovelace), who in 1843 published what is often called the first computer program, written for Charles Babbage's Analytical Engine.

There's also a version for OpenAI's Codex: [Ada's Achievements for Codex](https://github.com/fatgeek/ada-achievements-codex).

Progress is kept locally per account in the mod's store; nothing is sent anywhere.

![An achievement unlocking in Claude Code: the trophy band and toast appear after a passing test run, then /achievements shows the trophy case](docs/unlock.gif)

<sub>Rendered demo, not a screen recording. The source is in `promo/`.</sub>

## Install

In Claude Code:

```
/plugin marketplace add fatgeek/ada-achievements-claude
/plugin install ada-achievements@ada-achievements
```

Or from a shell:

```bash
claude plugin marketplace add fatgeek/ada-achievements-claude
claude plugin install ada-achievements@ada-achievements
```

Built and tested on Claude Code 2.1.330. Older versions (2.1.275 and later) store progress without version checks, so two chats saving at the same instant can lose one update there.

![An unlock in the Claude Code desktop app: toast in the corner, trophy band above the prompt](docs/desktop.png)

![The same unlock in the terminal](docs/terminal.png)

<sub>Mockups. Claude Code controls the styling on each surface.</sub>

## Badge style

Both badge styles use the same drawings of Ada, with a pose for each achievement:

![Aura style (default) and ring style](docs/styles.png)

- aura (default): Ada with a glow in the tier's color: bronze, silver, gold with rays, and a rainbow for Legendary.
- ring: Ada inside a medal ring in the same tier colors.

Pick one in `/config` under *ada-achievements → Badge style*, or set it in `settings.json`:

```json
"pluginConfigs": { "ada-achievements": { "options": { "badgeStyle": "ring" } } }
```

## Sound

The desktop app and macOS terminal play a soft coin chime when you unlock an achievement. Linux and Windows terminals have no player, so they stay quiet. Turn it off with *Unlock sound* in `/config`, or `"sound": false` in the options above.

## Your own character

Make badges with your own character using any image generator. The included script prints one prompt per achievement and turns your pictures into both badge styles. You'll need Python 3 with Pillow and numpy.

1. Get the tools and print one prompt per achievement for your character:
   ```bash
   git clone https://github.com/fatgeek/ada-achievements-claude && cd ada-achievements-claude
   python3 tools/make_badges.py prompts "a small green dragon in a hoodie" > prompts.txt
   ```
2. Generate each image and save it as `poses/<id>.png`, where `<id>` is the first word on its line. Use a flat magenta (#FF00FF) background or a transparent PNG.
3. Build the badges:
   ```bash
   python3 tools/make_badges.py build poses ~/my-badges
   ```
4. Set *Custom badge folder* in `/config` (or `"badgeDir": "/home/you/my-badges"`) to that folder's absolute path.

Any achievement without a picture keeps Ada's badge, so you can do a few at a time. Your folder lives outside the plugin, so updates don't touch it.

## Requirements

The plugin needs only Claude Code. The extras need more:

| Extra | Requires |
|---|---|
| Custom badges (`tools/make_badges.py`) | Python 3, Pillow, NumPy, any image generator |
| Unlock chime (`tools/coin.py`) | Python 3, NumPy |
| Demo video (`promo/`) | Node.js, `npm install` in `promo/`, ffmpeg for the GIF |

If you enjoy Ada's Achievements, you can [sponsor me on GitHub](https://github.com/sponsors/fatgeek), or buy me a coffee on [Ko-fi](https://ko-fi.com/L4V82BSVYF) or [Buy Me a Coffee](https://buymeacoffee.com/fatgeek).

*Unofficial community project. Not affiliated with, sponsored or endorsed by Anthropic. Claude and Claude Code are trademarks of Anthropic, PBC.*
