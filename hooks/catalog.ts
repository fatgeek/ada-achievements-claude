// Pure data and logic: no `$`, so the tests can drive it directly.

export type Tier = 'Bronze' | 'Silver' | 'Gold' | 'Legendary'

export const POINTS: Record<Tier, number> = { Bronze: 10, Silver: 25, Gold: 50, Legendary: 100 }
export const TIER_COLOR: Record<Tier, string> = {
  Bronze: '#CD7F32',
  Silver: '#A8A9AD',
  Gold: '#D4A017',
  Legendary: '#D97757',
}

// Kept across sessions in $.store.
export type Progress = {
  counts: Record<string, number>
  hosts: string[]
  exts: string[]
  days: string[]
  unlocked: Record<string, string>
}

// This session only.
export type SessionStats = { tools: number; agents: number; kinds: string[]; failed: string[] }

export type Stats = { p: Progress; s: SessionStats }

export const emptyProgress = (): Progress => ({
  counts: {}, hosts: [], exts: [], days: [], unlocked: {},
})
export const emptySession = (): SessionStats => ({ tools: 0, agents: 0, kinds: [], failed: [] })

type Row = { id: string; tier: Tier; title: string; blurb: string; test: (x: Stats) => boolean }

const c = (x: Stats, k: string) => x.p.counts[k] ?? 0
const first = (id: string, title: string, blurb: string, key = id): Row =>
  ({ id, tier: 'Bronze', title, blurb, test: x => c(x, key) > 0 })
const many = (id: string, tier: Tier, title: string, blurb: string, key: string, n: number): Row =>
  ({ id, tier, title, blurb, test: x => c(x, key) >= n })

export const CATALOG: Row[] = [
  first('hello', 'Hello, World', 'Started your first session.', 'session'),
  first('code', 'Code Monkey', 'Edited your first file.', 'edit'),
  first('sysadmin', 'Root Access', 'Ran your first sysadmin command.'),
  first('fork', 'Déjà Vu', 'Picked up a forked or resumed chat.'),
  first('agent', 'Delegator', 'Sent out your first subagent.'),
  first('artifact', 'Gallery Opening', 'Published your first artifact.'),
  first('push', 'First Push', 'Pushed your first repo to GitHub.'),
  first('search', 'Look It Up', 'Ran your first web search.'),
  first('plan', 'Plan Ahead', 'Presented your first plan.'),
  first('ask', 'Twenty Questions', 'Asked you a question.'),
  first('ssh', 'Remote Hands', 'Reached another host over ssh.'),
  first('commit', 'Commitment', 'Made your first git commit.'),
  first('pr', 'Pull Request', 'Opened your first pull request.'),
  first('skill', 'Skillful', 'Used your first skill.'),
  first('skillmade', 'Skill Smith', 'Created your first skill.'),
  first('mod', 'Modder', 'Wrote your first mod file.'),
  first('memory', 'Memory Lane', 'Saved your first memory.'),
  first('tts', 'Voice Actor', 'Generated your first speech.'),
  first('image', 'Paint by Prompt', 'Generated your first image.'),
  first('video', 'Lights, Camera', 'Generated your first video.'),
  first('mcp', 'Plugged In', 'Used your first MCP tool.'),
  first('claudemd', 'Ground Rules', 'Wrote your first CLAUDE.md.'),
  first('settings', 'Tinkerer', 'Changed your Claude Code settings.'),
  first('slashcmd', 'Shortcut', 'Made your first custom slash command.'),
  first('worktree', 'Branching Out', 'Worked in your first git worktree.'),
  first('background', 'Multitasker', 'Ran your first background command.'),
  first('test', 'Green Light', 'Ran a test suite that passed.'),
  first('docker', 'Container Wrangler', 'Ran your first docker command.'),

  many('bash100', 'Silver', 'Shell Shocked', 'Ran 100 shell commands.', 'bash', 100),
  many('edit500', 'Silver', 'Prolific', 'Made 500 file edits.', 'edit', 500),
  many('session50', 'Silver', 'Regular', 'Started 50 sessions.', 'session', 50),
  { id: 'swarm', tier: 'Silver', title: 'Swarm', blurb: 'Ran 5 subagents in one session.', test: x => x.s.agents >= 5 },
  many('artifact25', 'Silver', 'Curator', 'Published 25 artifacts.', 'artifact', 25),
  { id: 'hosts5', tier: 'Silver', title: 'Globetrotter', blurb: 'Reached 5 different hosts.', test: x => x.p.hosts.length >= 5 },
  many('night', 'Silver', 'Night Owl', 'Started a session between midnight and 5am.', 'night', 1),
  many('early', 'Silver', 'Early Bird', 'Started a session between 5 and 7am.', 'early', 1),
  many('weekend', 'Silver', 'Weekend Warrior', 'Worked on a weekend.', 'weekend', 1),
  { id: 'polyglot', tier: 'Silver', title: 'Polyglot', blurb: 'Edited 5 kinds of file.', test: x => x.p.exts.length >= 5 },
  many('read500', 'Silver', 'Bookworm', 'Read 500 files.', 'read', 500),
  { id: 'marathon', tier: 'Silver', title: 'Marathon', blurb: 'Made 200 tool calls in one session.', test: x => x.s.tools >= 200 },
  many('comeback', 'Silver', 'Comeback Kid', 'Got a failed command working on retry.', 'comeback', 1),

  many('bash1000', 'Gold', 'Thousand Commands', 'Ran 1,000 shell commands.', 'bash', 1000),
  many('session100', 'Gold', 'Centurion', 'Started 100 sessions.', 'session', 100),
  { id: 'streak7', tier: 'Gold', title: 'Week Streak', blurb: 'Worked seven days in a row.', test: x => streak(x.p.days) >= 7 },
  { id: 'streak30', tier: 'Gold', title: 'Iron Streak', blurb: 'Worked 30 days in a row.', test: x => streak(x.p.days) >= 30 },
  many('media100', 'Gold', 'Studio Mogul', 'Generated 100 pieces of media.', 'media', 100),
  { id: 'fullstack', tier: 'Gold', title: 'Full Stack', blurb: 'Edit, shell, subagent, artifact and search in one session.',
    test: x => ['edit', 'bash', 'agent', 'artifact', 'search'].every(k => x.s.kinds.includes(k)) },
  many('pr50', 'Gold', 'Shipyard', 'Opened 50 pull requests.', 'pr', 50),

  { id: 'streak100', tier: 'Legendary', title: 'Centennial', blurb: 'Worked 100 days in a row.', test: x => streak(x.p.days) >= 100 },
  { id: 'completionist', tier: 'Legendary', title: 'Completionist', blurb: 'Unlocked every other achievement.',
    test: x => Object.keys(x.p.unlocked).filter(id => id !== 'completionist').length >= CATALOG.length - 1 },
]

// Days run in a row, ending on the latest recorded day.
export function streak(days: string[]): number {
  const sorted = [...new Set(days)].sort()
  if (sorted.length === 0) return 0
  let n = 1
  for (let i = sorted.length - 1; i > 0; i--) {
    const gap = (Date.parse(sorted[i] ?? '') - Date.parse(sorted[i - 1] ?? '')) / 86_400_000
    if (gap !== 1) break
    n++
  }
  return n
}

export const localDay = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

// A test runner's command; Green Light counts it only when it exits cleanly.
export const TESTRUN = /(^|[\s;&|(])(npm|pnpm|yarn|bun)\s+(run\s+)?test\b|\b(pytest|jest|vitest|cargo\s+test|go\s+test|rspec|phpunit|mix\s+test|dotnet\s+test)\b/

export const SYSADMIN = /(^|[\s;&|(])(sudo|systemctl|journalctl|apt(-get)?|useradd|usermod|chown|ufw|iptables|nft|mount|crontab)\b/

// What one tool call counts towards: counter keys plus hosts and file types.
export type Hit = { keys: string[]; host?: string; ext?: string }

export function classify(tool: string, input: Record<string, unknown>): Hit {
  const keys: string[] = []
  const str = (k: string) => (typeof input[k] === 'string' ? (input[k] as string) : '')
  const cmd = str('command')
  const path = str('file_path') || str('notebook_path')
  let host: string | undefined
  let ext: string | undefined

  if (/^(Edit|Write|NotebookEdit|MultiEdit)$/.test(tool)) {
    keys.push('edit')
    const m = /\.([A-Za-z0-9]+)$/.exec(path)
    if (m?.[1]) ext = m[1].toLowerCase()
    if (path.includes('/.claude/dev-mods/') || path.includes('/.claude/plugins/')) keys.push('mod')
    if (/\/\.claude\/projects\/[^/]+\/memory\//.test(path)) keys.push('memory')
    if (/(^|\/)SKILL\.md$/.test(path)) keys.push('skillmade')
    if (/(^|\/)CLAUDE\.md$/.test(path)) keys.push('claudemd')
    if (/(^|\/)\.claude\/settings(\.local)?\.json$/.test(path)) keys.push('settings')
    if (/(^|\/)\.claude\/commands\/.+\.md$/.test(path)) keys.push('slashcmd')
    if (/\/\.claude\/worktrees\//.test(path)) keys.push('worktree')
  }
  if (tool === 'Bash') {
    keys.push('bash')
    if (SYSADMIN.test(cmd)) keys.push('sysadmin')
    const ssh = /(?:^|[\s;&|(])ssh\s+(?:-\S+\s+(?:\S+\s+)?)*?([A-Za-z0-9_.@][A-Za-z0-9_.@-]*)(?:\s|$)/.exec(cmd)
    if (ssh?.[1]) {
      host = ssh[1].replace(/^.*@/, '')
      keys.push('ssh')
    }
    if (/\bgit\s+commit\b/.test(cmd)) keys.push('commit')
    if (/\bgh\s+pr\s+create\b/.test(cmd)) keys.push('pr')
    if (/\bgit\s+push\b|\bgh\s+repo\s+create\b.*--push/.test(cmd)) keys.push('push')
    if (/\bdocker\b/.test(cmd)) keys.push('docker')
    if (/\bgit\s+worktree\s+add\b/.test(cmd)) keys.push('worktree')
    if (input.run_in_background === true) keys.push('background')
  }
  if (tool === 'Agent' || tool === 'Task') keys.push('agent')
  if (tool === 'Artifact' && (input.action === undefined || input.action === 'publish')) keys.push('artifact')
  if (tool === 'WebSearch') keys.push('search')
  if (tool === 'ExitPlanMode') keys.push('plan')
  if (tool === 'AskUserQuestion') keys.push('ask')
  if (tool === 'Skill') keys.push('skill')
  if (tool === 'Read') keys.push('read')
  if (tool === 'EnterWorktree') keys.push('worktree')

  // Any vendor's media tools, guessed from the tool's name.
  const name = tool.toLowerCase()
  const make = /(generat|creat|compos|edit|text_to|speech_to_speech)/.test(name)
  const tts = make && /(tts|text_to_speech|speech_to_speech|generate_speech|voiceover|dialogue)/.test(name)
  const image = make && /(image|thumbnail|picture|illustrat)/.test(name)
  const video = make && /video/.test(name)
  const music = make && /(music|song|sfx|sound_effect)/.test(name)
  if (/^mcp__/.test(tool)) {
    keys.push('mcp')
    if (tts) keys.push('tts')
    if (image) keys.push('image')
    if (video) keys.push('video')
    if (tts || image || video || music) keys.push('media')
  }

  return { keys, host, ext }
}

const add = (list: string[], v?: string) => (v && !list.includes(v) ? [...list, v] : list)

export function apply(x: Stats, hit: Hit): Stats {
  const counts = { ...x.p.counts }
  for (const k of hit.keys) counts[k] = (counts[k] ?? 0) + 1
  return {
    p: {
      ...x.p,
      counts,
      hosts: add(x.p.hosts, hit.host),
      exts: add(x.p.exts, hit.ext),
    },
    s: {
      ...x.s,
      tools: x.s.tools + 1,
      agents: x.s.agents + (hit.keys.includes('agent') ? 1 : 0),
      kinds: hit.keys.reduce(add, x.s.kinds),
    },
  }
}

// Ids newly earned, in catalog order; Completionist is judged after the rest land.
export function earned(x: Stats): string[] {
  const got = CATALOG.filter(r => r.id !== 'completionist' && !x.p.unlocked[r.id] && r.test(x)).map(r => r.id)
  const after = { ...x, p: { ...x.p, unlocked: { ...x.p.unlocked, ...Object.fromEntries(got.map(id => [id, 'x'])) } } }
  const last = CATALOG.find(r => r.id === 'completionist')
  if (last && !x.p.unlocked.completionist && last.test(after)) got.push('completionist')
  return got
}

// What a finished tool call counts for. Denied: nothing. Failed: nothing, but a failed
// Bash command is remembered so its later success earns Comeback Kid.
export function judge(
  tool: string, input: Record<string, unknown>, ran: { deny?: unknown; isError?: boolean }, failed: string[],
): { hit: Hit | null; failed: string[] } {
  if (ran.deny !== undefined) return { hit: null, failed }
  const cmd = tool === 'Bash' && typeof input.command === 'string' ? input.command : null
  if (ran.isError === true) return { hit: null, failed: cmd === null ? failed : [...failed, cmd].slice(-50) }
  const hit = classify(tool, input)
  if (cmd !== null) {
    if (failed.includes(cmd)) hit.keys.push('comeback')
    if (TESTRUN.test(cmd)) hit.keys.push('test')
  }
  return { hit, failed }
}
