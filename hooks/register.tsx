import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Banner } from '../types'
import {
  CATALOG, POINTS, TIER_COLOR, apply, emptyProgress, emptySession, judge,
} from './catalog'
import type { Hit, Progress, SessionStats, Tier } from './catalog'
import { persist, readHeld, serial } from './progress'
import type { Held, Io } from './progress'
import { renderTrophyCase } from '../case/trophy-case.mjs'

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
  await $.command.register({ name: 'achievements', description: 'Show your achievements (/achievements case: the visual trophy case)' })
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

// The site's palette (promo/site/theme.js), so the trophy case looks like the landing page.
const CASE_THEME = {
  ground: '#16120E', surface: '#211B15', card: '#25211C', ink: '#F2E6CC', muted: '#B8AA92', line: '#3A3229', panelInk: '#0B0907', accent: '#E07A4F',
  metals: { Bronze: '#E0904F', Silver: '#C9D0DC', Gold: '#F0BE3C', Legendary: '#E8D24A' },
}

const CASE_MARK = '<!-- Ada Claude trophy case export v1 -->'
// A file:// URL with every path segment encoded, so '#', '?' or spaces in a folder name stay part of the path.
export const fileUrl = (path: string) => 'file://' + path.replace(/\\/g, '/').replace(/^(?!\/)/, '/')
  .split('/').map((seg, i) => (i === 1 && /^[A-Za-z]:$/.test(seg) ? seg : encodeURIComponent(seg))).join('/')

// /achievements case: one offline HTML page of this person's badges, written beside the plugin and linked.
async function writeCase($: EngineInterface, p: Progress) {
  const font = async (f: string) => {
    try { return `data:font/woff2;base64,${(await $.fs.read(`${$.plugin.root}/case/fonts/${f}`, { as: 'bytes' })).base64}` } catch { return '' }
  }
  const badges = await Promise.all(CATALOG.map(async r => {
    const at = p.unlocked[r.id]
    const png = at ? await badge($, r.id) : null
    return { id: r.id, title: r.title, blurb: r.blurb, tier: r.tier, points: POINTS[r.tier], earned: !!at, unlockedAt: at ?? '',
      image: png ? `data:image/png;base64,${png}` : '' }
  }))
  const html = renderTrophyCase({
    edition: { name: 'Claude', title: "Ada's Achievements" }, theme: CASE_THEME, style: style === 'ring' ? 'ring' : 'aura',
    generatedAt: new Date(await $.clock.now()).toISOString(), badges,
    fonts: { comic: await font('bangers-400-latin.woff2'), text: await font('work-sans-latin.woff2') },
  })
  const licenses = (await Promise.all(['bangers-OFL.txt', 'worksans-OFL.txt'].map(f =>
    $.fs.read(`${$.plugin.root}/case/fonts/${f}`).catch(() => '')))).join('\n\n').replace(/-->/g, '')
  const path = `${$.plugin.root}/trophy-case.html`
  try {
    if (await $.fs.exists(path) && !(await $.fs.read(path, { length: 64 })).startsWith(CASE_MARK))
      return `Didn't save the trophy case: ${path} exists and wasn't made by this command. Move it and run /achievements case again.`
    await $.fs.write(path, `${CASE_MARK}\n${licenses ? `<!-- Embedded font licenses\n${licenses}\n-->\n` : ''}${html}`)
  } catch (err) {
    return `Couldn't save the trophy case to ${path}: ${String(err)}`
  }
  const url = fileUrl(path)
  const got = badges.filter(b => b.earned).length
  return `Trophy case saved: ${got}/${CATALOG.length} badges. Open it in your browser:\n${url}`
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

  on('command.run', { command: 'achievements' }, async ($, e) => {
    const p = { ...emptyProgress(), ...(await loadProgress($)).value }
    if (e.args.trim().toLowerCase() === 'case') return { text: await writeCase($, p) }
    return { text: `${trophyList(p)}\n\nType /achievements case for the visual trophy case.` }
  })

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
