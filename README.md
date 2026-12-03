# Ada's Achievements

Video-game-style achievements for Claude Code. Fifty milestones across four tiers (Bronze, Silver, Gold, Legendary) unlock as you work: first edit, first sysadmin command, first subagent, first CLAUDE.md, passing tests, streaks and more. Each unlock raises a toast and a trophy band above the prompt with a badge starring Ada, a 1950s cartoon engineer. Type `/achievements` to see your trophy case. Progress is kept locally per account in the mod's store; nothing is sent anywhere.

## Install

```
/plugin install ada-achievements --marketplace fatgeek/ada-achievements
```

Needs Claude Code 2.1.275 or later.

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

*Unofficial community project. Not affiliated with, sponsored or endorsed by Anthropic. Claude and Claude Code are trademarks of Anthropic, PBC.*
