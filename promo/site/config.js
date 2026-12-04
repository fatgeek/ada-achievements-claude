// Everything that names the host, the plugin or its art. A re-skin (e.g. the Codex version) edits this file,
// theme.js and the art; index.html's copy block holds the prose that still names the host.
export {CATALOG, POINTS} from '../../hooks/catalog.ts';

export const CONFIG = {
  name: "Ada's Achievements",
  host: 'Claude Code',
  plugin: 'ada-achievements',
  repo: 'https://github.com/fatgeek/ada-achievements-claude',
  kofi: 'https://ko-fi.com/L4V82BSVYF',     // support links in the footer
  bmc: 'https://buymeacoffee.com/fatgeek',
  install: ['/plugin marketplace add fatgeek/ada-achievements-claude', '/plugin install ada-achievements@ada-achievements'],
  tiers: ['Bronze', 'Silver', 'Gold', 'Legendary'],
  badgeGroups: [['Bronze'], ['Silver', 'Gold', 'Legendary']],   // the badge case's two screens
  badgeSrc: '../assets/badges',          // repo path the build copies from (relative to promo/)
  badgeStyles: ['aura', 'ring'],         // one sub-folder per style: <style>/<id>.png
  heroImage: 'img/ada-hello.webp',       // the character on the hero stage (its speech bubble at top right)
  chimeSrc: '../assets/sounds/unlock.wav',
  installShot: '../docs/terminal.png',  // picture beside the install commands
  heroIds: ['test', 'streak7', 'completionist', 'mcp', 'night', 'polyglot', 'push', 'marathon'],  // hero cycle, first is the autoplay
  disclaimer: 'Unofficial community project. Not affiliated with, sponsored or endorsed by Anthropic. Claude and Claude Code are trademarks of Anthropic, PBC.',
};
