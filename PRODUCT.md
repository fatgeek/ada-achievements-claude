# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack
Static HTML/CSS site in `site/`, with motion pieces in the Remotion Player (pinned Remotion 4.0.548 from `promo/`), bundled with esbuild. Deploy target: GitHub Pages for fatgeek/ada-achievements-claude, enabled only at the joint public release with the Codex version (owner, 2026-12-03).

## Users
Claude Code users (developers, tinkerers, people who live in the terminal or the desktop app) who like a bit of play in their tools and want their work to feel like a game.

## Product Purpose
A Claude Code plugin that adds 50 video-game-style achievements in four tiers (Bronze, Silver, Gold, Legendary). Each unlock shows a toast and a trophy banner with a badge starring Ada, plus a soft coin chime where the host can play sound. `/achievements` shows the trophy case. Success: people install it and enjoy the unlocks.

## Positioning
Every badge is hand-directed art of one character, Ada, a 1950s-style cartoon engineer, in a pose made for that achievement. Users can swap in their own character with the included script.

## Capabilities and Constraints
- Install: `/plugin marketplace add fatgeek/ada-achievements-claude` then `/plugin install ada-achievements@ada-achievements`.
- Badge styles: aura (default) and ring. Optional unlock sound; Linux/Windows terminals stay silent.
- Progress is stored locally; nothing is sent anywhere.
- Built and tested on Claude Code 2.1.330 (2.1.275+ works without versioned saves).
- Requires only Claude Code; extras (custom badges, chime, demo) need Python/Node.

## Brand Commitments
- Name: "Ada's Achievements". Character: Ada (bob haircut, round glasses, freckles, orange-red jumpsuit, cream neckerchief, tool belt), 1950s cartoon style.
- Must carry: "Unofficial community project. Not affiliated with, sponsored or endorsed by Anthropic. Claude and Claude Code are trademarks of Anthropic, PBC."
- Rendered demos are labelled as rendered, not screen recordings.

## Evidence on Hand
50 badges in aura and ring styles (`assets/badges/`), 1024px poses (`art/poses/`, magenta key), the chime (`assets/sounds/unlock.wav`), the Remotion unlock demo (`promo/UnlockDemo.jsx`), README mockups (`docs/`). No testimonials, user counts or press: do not invent any.

## Product Principles
- Delight without nagging: unlocks are brief and quiet by default.
- Local and private: no telemetry.
- Honest presentation: mockups and renders are labelled.
