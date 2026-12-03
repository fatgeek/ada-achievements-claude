# Ada's Achievements

Video-game-style achievements for Claude Code. Fifty milestones across four tiers (Bronze, Silver, Gold, Legendary) unlock as you work: first edit, first sysadmin command, first subagent, first CLAUDE.md, passing tests, streaks and more. Each unlock raises a toast and a trophy band above the prompt with a badge starring Ada, a 1950s cartoon engineer. Type `/achievements` to see your trophy case. Progress is kept locally per account in the mod's store; nothing is sent anywhere.

![An achievement unlocking in Claude Code: the trophy band and toast appear after a passing test run, then /achievements shows the trophy case](docs/unlock.gif)

<sub>Rendered demo, not a screen recording. The source is in `promo/`.</sub>

## Install

```
/plugin install ada-achievements --marketplace fatgeek/ada-achievements
```

Built and tested on Claude Code 2.1.330. Older versions (2.1.275 and later) store progress without version checks, so two chats saving at the same instant can lose one update there.

![An unlock in the Claude Code desktop app: toast in the corner, trophy band above the prompt](docs/desktop.png)

![The same unlock in the terminal](docs/terminal.png)

<sub>Mockups; the exact look follows each Claude Code surface's own styling.</sub>

## Badge style

Every badge stars Ada doing something that fits the achievement. Two looks ship with the mod, drawn from the same art:

![Aura style (default) and ring style](docs/styles.png)

- **aura** (default): Ada on a glow in the tier's color: bronze, silver, gold with rays, and a rainbow for Legendary.
- **ring**: Ada inside a medal ring of the same metals.

Pick one in `/config` under *ada-achievements → Badge style*, or set it in `settings.json`:

```json
"pluginConfigs": { "ada-achievements": { "options": { "badgeStyle": "ring" } } }
```

## Sound

A soft coin chime plays when something unlocks. It plays in the desktop app and in a macOS terminal; Linux and Windows terminals have no player, so they stay quiet. Turn it off with *Unlock sound* in `/config`, or `"sound": false` in the options above.

## Your own character

Badges can star any character you like. Each achievement gets an image prompt, you make the pictures with whatever image generator you use, and a script turns them into badges in both styles. Needs Python 3 with Pillow and numpy.

1. Get the tools and print one prompt per achievement for your character:
   ```bash
   git clone https://github.com/fatgeek/ada-achievements && cd ada-achievements
   python3 tools/make_badges.py prompts "a small green dragon in a hoodie" > prompts.txt
   ```
2. Generate each image and save it as `poses/<id>.png`, where `<id>` is the first word on its line. Keep a flat magenta (#FF00FF) background, or use a transparent PNG.
3. Build the badges:
   ```bash
   python3 tools/make_badges.py build poses ~/my-badges
   ```
4. Set *Custom badge folder* in `/config` (or `"badgeDir": "/home/you/my-badges"`) to that folder's absolute path.

Any achievement without a picture keeps Ada's badge, so you can do a few at a time. Your folder lives outside the plugin, so updates don't touch it.

*Unofficial community project. Not affiliated with, sponsored or endorsed by Anthropic. Claude and Claude Code are trademarks of Anthropic, PBC.*
