import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Banner } from '../types'
import {
  CATALOG, POINTS, TESTRUN, TIER_COLOR, apply, classify, earned, emptyProgress, emptySession, localDay,
} from './catalog'
import type { Hit, Stats, Tier } from './catalog'

const banner = atom({ plugin: 'ada-achievements', key: 'banner' } as const, null)
const SHOW_MS = 8000

// Module state: a reload resets it, and session.start (rerun on reload) refills it from $.store.
let x: Stats = { p: emptyProgress(), s: emptySession() }
const queue: Banner[] = []
let isShowing = false
let style = 'aura'   // badgeStyle option: 'aura' or 'ring'

async function showNext($: EngineInterface) {
  const next = queue.shift()
  isShowing = next !== undefined
  await update($, banner, () => next ?? null)
  if (next) $.clock.after(SHOW_MS, () => void showNext($))
}

async function badge($: EngineInterface, id: string) {
  const path = `${$.plugin.root}/assets/badges/${style}/${id}.png`
  if (!(await $.fs.exists(path))) return null
  const { base64 } = await $.fs.read(path, { as: 'bytes' })
  return base64
}

async function settle($: EngineInterface, hit?: Hit) {
  if (hit) x = apply(x, hit)
  const ids = earned(x)
  const now = new Date(await $.clock.now()).toISOString()
  for (const id of ids) {
    x.p.unlocked[id] = now
    const row = CATALOG.find(r => r.id === id)
    if (!row) continue
    const points = POINTS[row.tier]
    $.ui.toast(`★ ACHIEVEMENT UNLOCKED · ${row.tier} · ${row.title} — ${row.blurb} (+${points})`, { timeoutMs: 6000 })
    queue.push({
      id, tier: row.tier, title: row.title, blurb: row.blurb, points,
      unlocked: Object.keys(x.p.unlocked).length, total: CATALOG.length, png: await badge($, id),
    })
  }
  await $.store.set('progress', x.p)
  if (ids.length > 0 && !isShowing) await showNext($)
}

async function startSession($: EngineInterface) {
  await $.command.register({ name: 'achievements', description: 'Show your achievements' })
  const saved = (await $.store.get('progress')) as Stats['p'] | undefined
  x = { p: { ...emptyProgress(), ...saved }, s: emptySession() }
  const d = new Date(await $.clock.now())
  const h = d.getHours()
  const keys = ['session']
  if (h < 5) keys.push('night')
  else if (h < 7) keys.push('early')
  if (d.getDay() === 0 || d.getDay() === 6) keys.push('weekend')
  if ((await $.session.messages()).length > 0) keys.push('fork')
  x.p.days = [...new Set([...x.p.days, localDay(d)])].slice(-400)
  for (const k of keys) x.p.counts[k] = (x.p.counts[k] ?? 0) + 1
  await settle($)
}

// Remote surfaces draw no raster Image, but do draw an Svg: wrap the PNG in one.
const badgeSvg = (png: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="256" height="256">` +
  `<image href="data:image/png;base64,${png}" width="256" height="256"/></svg>`

function trophyList() {
  const got = CATALOG.filter(r => x.p.unlocked[r.id])
  const points = got.reduce((sum, r) => sum + POINTS[r.tier], 0)
  const line = (r: (typeof CATALOG)[number]) =>
    x.p.unlocked[r.id]
      ? `  ★ ${r.title} — ${r.blurb} (${(x.p.unlocked[r.id] ?? "").slice(0, 10)})`
      : `  · ???`
  const tiers: Tier[] = ['Bronze', 'Silver', 'Gold', 'Legendary']
  return [
    `Achievements: ${got.length}/${CATALOG.length} · ${points} pts`,
    ...tiers.flatMap(t => ['', t, ...CATALOG.filter(r => r.tier === t).map(line)]),
  ].join('\n')
}

export const register: Register = (on, options) => {
  style = options.badgeStyle === 'ring' ? 'ring' : 'aura'

  on('session.start', async ($, e, next) => {
    const ran = await next(e)
    try {
      await startSession($)
    } catch (err) {
      $.ui.log(`achievements: session.start failed: ${String(err)}`)
    }
    return ran
  })

  on('tool.call', async ($, e, next) => {
    const ran = await next(e)
    try {
      const input = e as unknown as Record<string, unknown>
      const hit = classify(e.tool, input)
      if (e.tool === 'Bash' && typeof input.command === 'string') {
        const cmd = input.command
        const hasFailed = ran.deny === undefined && ran.isError === true
        if (hasFailed) x.s.failed = [...x.s.failed, cmd].slice(-50)
        else if (x.s.failed.includes(cmd)) hit.keys.push('comeback')
        if (!hasFailed && ran.deny === undefined && TESTRUN.test(cmd)) hit.keys.push('test')
      }
      await settle($, hit)
    } catch (err) {
      $.ui.log(`achievements: tool.call failed: ${String(err)}`)
    }
    return ran
  })

  on('command.run', { command: 'achievements' }, async () => ({ text: trophyList() }))

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const b = await read($, banner)
    if (!b || e.props.hasSurvey) return next(e)

    const els = $.ui.resolve(e)
    const { Box, Text } = els
    const tier = b.tier as Tier
    const color = TIER_COLOR[tier]
    const isLegend = tier === 'Legendary'

    return (
      <Box
        flexDirection="row"
        alignItems="center"
        gap={2}
        paddingX={1}
        borderStyle={isLegend ? 'double' : 'round'}
        borderColor={color}
      >
        {b.png && 'Image' in els
          ? <els.Image source={{ png: b.png }} columns={12} rows={6} alt="★" />
          : b.png && 'Svg' in els
            ? <els.Svg source={badgeSvg(b.png)} alt={b.title} width={88} height={88} />
            : <Text color="#D97757" size="title" bold>★</Text>}
        <Box flexDirection="column" flexGrow={1}>
          <Text color={color} size="caption" bold>
            {tier.toUpperCase()} · ACHIEVEMENT UNLOCKED
          </Text>
          <Text size="heading" bold>{b.title}</Text>
          <Text dimColor>{b.blurb}</Text>
        </Box>
        <Box flexDirection="column" alignItems="flex-end">
          <Text color={color} bold>+{b.points}</Text>
          <Text dimColor size="caption">{b.unlocked}/{b.total}</Text>
        </Box>
      </Box>
    )
  })
}
