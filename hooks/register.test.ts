import { expect, test } from 'claude-code/testing'

import { CATALOG, SYSADMIN, TESTRUN, apply, classify, earned, emptyProgress, emptySession, streak } from './catalog'
import type { Stats } from './catalog'

const fresh = (): Stats => ({ p: emptyProgress(), s: emptySession() })

test('there are 50 achievements with unique ids', async () => {
  expect(CATALOG.length).toBe(50)
  expect(new Set(CATALOG.map(r => r.id)).size).toBe(50)
})

test('sysadmin regex', async () => {
  expect(SYSADMIN.test('sudo systemctl restart x')).toBe(true)
  expect(SYSADMIN.test('cd /x && journalctl -u y')).toBe(true)
  expect(SYSADMIN.test('ls -la')).toBe(false)
  expect(SYSADMIN.test('echo pseudo')).toBe(false)
})

test('push and skill creation are counted', async () => {
  expect(classify('Bash', { command: 'git push -u origin main' }).keys.includes('push')).toBe(true)
  expect(classify('Write', { file_path: '/home/me/.claude/skills/x/SKILL.md' }).keys.includes('skillmade')).toBe(true)
  expect(classify('Write', { file_path: '/a/skills.md' }).keys.includes('skillmade')).toBe(false)
})

test('generic detections', async () => {
  expect(classify('mcp__kie__generate_image', {}).keys).toEqual(['mcp', 'image', 'media'])
  expect(classify('mcp__x__speech_to_text', {}).keys).toEqual(['mcp'])
  expect(classify('mcp__eleven__text_to_speech', {}).keys.includes('tts')).toBe(true)
  expect(classify('Write', { file_path: '/r/CLAUDE.md' }).keys.includes('claudemd')).toBe(true)
  expect(classify('Edit', { file_path: '/h/.claude/settings.json' }).keys.includes('settings')).toBe(true)
  expect(classify('Write', { file_path: '/r/.claude/commands/ship.md' }).keys.includes('slashcmd')).toBe(true)
  expect(classify('Bash', { command: 'git worktree add ../x' }).keys.includes('worktree')).toBe(true)
  expect(classify('Bash', { command: 'npm run dev', run_in_background: true }).keys.includes('background')).toBe(true)
})

test('test runner regex', async () => {
  expect(TESTRUN.test('npm test')).toBe(true)
  expect(TESTRUN.test('cd a && pytest -q')).toBe(true)
  expect(TESTRUN.test('cat latest.txt')).toBe(false)
})

test('ssh host is parsed', async () => {
  expect(classify('Bash', { command: 'ssh admin@buildbox uptime' }).host).toBe('buildbox')
  expect(classify('Bash', { command: 'ssh -o BatchMode=yes devbox ls' }).host).toBe('devbox')
  expect(classify('Bash', { command: 'ls' }).host).toBe(undefined)
})

test('an unlock happens once', async () => {
  let x = apply(fresh(), classify('Edit', { file_path: '/a/b.ts' }))
  expect(earned(x)).toEqual(['code'])
  x.p.unlocked.code = 'now'
  x = apply(x, classify('Edit', { file_path: '/a/c.ts' }))
  expect(earned(x)).toEqual([])
})

test('the 100th Bash call unlocks Shell Collector', async () => {
  let x = fresh()
  for (let i = 0; i < 99; i++) x = apply(x, classify('Bash', { command: 'ls' }))
  expect(earned(x).includes('bash100')).toBe(false)
  x = apply(x, classify('Bash', { command: 'ls' }))
  expect(earned(x).includes('bash100')).toBe(true)
})

test('streaks cross month boundaries and stop at gaps', async () => {
  expect(streak(['2026-11-29', '2026-11-30', '2026-12-01', '2026-12-02'])).toBe(4)
  expect(streak(['2026-11-01', '2026-11-03', '2026-11-04'])).toBe(2)
  expect(streak([])).toBe(0)
})

test('completionist comes with the 49th', async () => {
  const x = fresh()
  for (const r of CATALOG) if (r.id !== 'completionist' && r.id !== 'code') x.p.unlocked[r.id] = 'x'
  expect(earned(apply(x, classify('Write', { file_path: '/q.md' })))).toEqual(['code', 'completionist'])
})
