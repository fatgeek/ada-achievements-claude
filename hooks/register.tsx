import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Banner } from '../types'
import {
  CATALOG, POINTS, TIER_COLOR, apply, emptyProgress, emptySession, judge,
} from './catalog'
import type { Hit, Progress, SessionStats, Tier } from './catalog'
import { persist, readHeld, serial } from './progress'
import type { Held, Io } from './progress'

const banner = atom({ plugin: 'ada-achievements', key: 'banner' } as const, null)
const sessionRef = { plugin: 'ada-achievements', key: 'session' } as const
const SHOW_MS = 8000

// This chat's session stats; mirrored to $.state so a hot reload keeps them.
let s: SessionStats = emptySession()
const inOrder = serial()
const queue: Banner[] = []
let isShowing = false
let style = 'aura'   // badgeStyle option: 'aura' or 'ring'
let hasSound = true  // sound option
let badgeDir = ''    // badgeDir option: a folder of custom badges, read before the built-in ones

async function showNext($: EngineInterface) {
  const next = queue.shift()
  isShowing = next !== undefined
  await update($, banner, () => next ?? null)
  if (next) $.clock.after(SHOW_MS, () => void showNext($))
}

// Custom art first, then Ada. Missing or unreadable art never blocks an unlock.
async function badge($: EngineInterface, id: string) {
  const dirs = [badgeDir, `${$.plugin.root}/assets/badges`].filter(Boolean)
  for (const dir of dirs) {
    try {
      const path = `${dir}/${style}/${id}.png`
      if (!(await $.fs.exists(path))) continue
      const { base64 } = await $.fs.read(path, { as: 'bytes' })
      return base64
    } catch {
      // try the next folder
    }
  }
  return null
}

// Hosts before 2.1.330 type the store without options; the ts-ignore lines keep the module
// type-checking there. At run time such hosts ignore the options (see readHeld).
async function loadProgress($: EngineInterface): Promise<Held> {
  // @ts-ignore: options unknown to older hosts
  return readHeld(await $.store.get('progress', { isVersioned: true }))
}

const io = ($: EngineInterface): Io => ({
  get: () => loadProgress($),
  set: async (p, held) => {
    if (!held.isVersioned) {
      // shortcut: without versions two chats saving at the same instant can still drop one update; full protection needs Claude Code 2.1.330+
      await $.store.set('progress', p)
      return true
    }
    // @ts-ignore: options unknown to older hosts
    const r = (await $.store.set('progress', p, { ifVersion: held.version })) as { isSet?: boolean } | undefined
    return r?.isSet === true
  },
})

async function save($: EngineInterface, hit: Hit, isTool: boolean) {
  if (isTool) {
    s = apply({ p: emptyProgress(), s }, hit).s
    await $.state.set(sessionRef, s)
  }
  const saved = await persist(io($), hit, s, await $.clock.now())
  if (!saved) return $.ui.log('achievements: progress not saved: other chats kept writing')
  for (const id of saved.ids) {
    const row = CATALOG.find(r => r.id === id)
    if (!row) continue
    const points = POINTS[row.tier]
    $.ui.toast(`★ ACHIEVEMENT UNLOCKED · ${row.tier} · ${row.title} — ${row.blurb} (+${points})`, { timeoutMs: 6000 })
    queue.push({
      id, tier: row.tier, title: row.title, blurb: row.blurb, points,
      unlocked: Object.keys(saved.p.unlocked).length, total: CATALOG.length, png: await badge($, id),
    })
  }
  if (saved.ids.length > 0 && hasSound) {
    void $.audio.play({ asset: 'assets/sounds/unlock.wav' }, { gain: 0.6 }).catch(() => undefined)
  }
  if (saved.ids.length > 0 && !isShowing) await showNext($)
}

// Saves from this chat run one at a time; other chats are caught by the store's version check.
const commit = ($: EngineInterface, hit: Hit, isTool: boolean) => inOrder(() => save($, hit, isTool))

async function startSession($: EngineInterface) {
  await $.command.register({ name: 'achievements', description: 'Show your achievements' })
  const kept = await $.state.get(sessionRef)
  if (kept.value) {   // a hot reload of this same chat: keep its stats, count nothing
    s = kept.value
    return
  }
  s = emptySession()
  await $.state.set(sessionRef, s)
  const d = new Date(await $.clock.now())
  const h = d.getHours()
  const keys = ['session']
  if (h < 5) keys.push('night')
  else if (h < 7) keys.push('early')
  if (d.getDay() === 0 || d.getDay() === 6) keys.push('weekend')
  if ((await $.session.messages()).length > 0) keys.push('fork')
  await commit($, { keys }, false)
}

// Remote surfaces draw no raster Image, but do draw an Svg: wrap the PNG in one.
const badgeSvg = (png: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="256" height="256">` +
  `<image href="data:image/png;base64,${png}" width="256" height="256"/></svg>`

function trophyList(p: Progress) {
  const got = CATALOG.filter(r => p.unlocked[r.id])
  const points = got.reduce((sum, r) => sum + POINTS[r.tier], 0)
  const line = (r: (typeof CATALOG)[number]) =>
    p.unlocked[r.id]
      ? `  ★ ${r.title} — ${r.blurb} (${(p.unlocked[r.id] ?? '').slice(0, 10)})`
      : `  · ???`
  const tiers: Tier[] = ['Bronze', 'Silver', 'Gold', 'Legendary']
  return [
    `Achievements: ${got.length}/${CATALOG.length} · ${points} pts`,
    ...tiers.flatMap(t => ['', t, ...CATALOG.filter(r => r.tier === t).map(line)]),
  ].join('\n')
}

export const register: Register = (on, options) => {
  style = options.badgeStyle === 'ring' ? 'ring' : 'aura'
  hasSound = options.sound !== false
  badgeDir = typeof options.badgeDir === 'string' ? options.badgeDir.trim().replace(/\/+$/, '') : ''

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
      const { hit, failed } = judge(e.tool, e as unknown as Record<string, unknown>, ran, s.failed)
      if (failed !== s.failed) {
        s = { ...s, failed }
        await $.state.set(sessionRef, s)
      }
      if (hit) await commit($, hit, true)
    } catch (err) {
      $.ui.log(`achievements: tool.call failed: ${String(err)}`)
    }
    return ran
  })

  on('command.run', { command: 'achievements' }, async $ => ({ text: trophyList({ ...emptyProgress(), ...(await loadProgress($)).value }) }))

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
