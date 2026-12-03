// Regression tests for issues #1-#5.
// The test kit's store has no versions, so the save loop is tested against a versioned fake here.
import { expect, mock, test } from 'claude-code/testing'

import { classify, emptyProgress, emptySession, judge } from './catalog'
import type { Progress } from './catalog'
import { persist, serial } from './progress'
import type { Io } from './progress'

const DAY1 = Date.parse('2026-12-02T10:00:00')

// A store that versions its one key like $.store does; `between` runs once between a read and the next write.
function fakeStore(initial?: Partial<Progress>) {
  const db = { value: initial, version: initial ? 1 : 0 }
  const f = {
    db,
    between: null as null | (() => void),
    io: {
      get: async () => ({ value: db.value, version: db.version }),
      set: async (p, version) => {
        await Promise.resolve()   // let other saves interleave
        if (f.between) { const run = f.between; f.between = null; run() }
        if (version !== db.version) return false
        db.value = p
        db.version++
        return true
      },
    } as Io,
  }
  return f
}
const stored = (f: ReturnType<typeof fakeStore>) => f.db.value as Progress
const edit = classify('Edit', { file_path: '/w/a.ts' })

test('#1 progress another chat saved is merged, not overwritten', async () => {
  const f = fakeStore({ ...emptyProgress(), counts: { search: 1 }, unlocked: { search: 'x' } })
  // Another chat writes between this chat's read and its write.
  f.between = () => { f.db.value = { ...stored(f), counts: { ...stored(f).counts, plan: 1 } }; f.db.version++ }
  const saved = await persist(f.io, edit, emptySession(), DAY1)
  expect(saved?.ids.includes('code')).toBe(true)
  const p = stored(f)
  expect(p.counts).toEqual({ search: 1, plan: 1, edit: 1 })
  expect(p.unlocked.search).toBe('x')
  expect(typeof p.unlocked.code).toBe('string')
})

test('#1 a save that keeps losing races gives up instead of overwriting', async () => {
  const f = fakeStore(emptyProgress())
  f.io.set = async () => false
  expect(await persist(f.io, edit, emptySession(), DAY1, 3)).toBe(null)
})

test('#2 denied and failed calls count for nothing', async () => {
  const push = { command: 'git push origin main' }
  expect(judge('Bash', push, { deny: 'no' }, []).hit).toBe(null)
  expect(judge('Edit', { file_path: '/w/a.ts' }, { isError: true }, []).hit).toBe(null)
  const t = { command: 'npm test' }
  const failed = judge('Bash', t, { isError: true }, [])
  expect(failed.hit).toBe(null)
  expect(failed.failed).toEqual(['npm test'])
  // failed -> denied -> succeeded: Comeback Kid and Green Light only on the success.
  expect(judge('Bash', t, { deny: 'no' }, failed.failed).hit).toBe(null)
  const ok = judge('Bash', t, {}, failed.failed).hit?.keys ?? []
  expect(ok.includes('comeback') && ok.includes('test')).toBe(true)
})

test('#3 parallel saves announce an achievement once', async () => {
  const f = fakeStore()
  const s = emptySession()
  const results = await Promise.all([1, 2, 3].map(() => persist(f.io, edit, s, DAY1)))
  expect(results.flatMap(r => r?.ids ?? [])).toEqual(['code'])
  expect(stored(f).counts.edit).toBe(3)
})

test('#3 serial runs jobs in order and survives a failed one', async () => {
  const inOrder = serial()
  const seen: number[] = []
  let release = () => {}
  const gate = new Promise<void>(r => { release = r })
  const all = Promise.all([
    inOrder(async () => { await gate; seen.push(1) }),
    inOrder(async () => { throw new Error('x') }).catch(() => undefined),
    inOrder(async () => { seen.push(2) }),
  ])
  await Promise.resolve()
  expect(seen).toEqual([])   // job 2 waits for job 1
  release()
  await all
  expect(seen).toEqual([1, 2])
})

test('#4 every save records the day, so a chat past midnight extends the streak', async () => {
  const f = fakeStore()
  await persist(f.io, { keys: ['session'] }, emptySession(), DAY1)
  await persist(f.io, edit, emptySession(), DAY1 + 24 * 3600 * 1000)
  expect(stored(f).days).toEqual(['2026-12-02', '2026-12-03'])
})

test('#5 a hot reload counts no new session and keeps session stats', async ($, on) => {
  mock.clock(on, { now: DAY1 })
  let reads = 0
  on('store.get', async () => { reads++; return { value: undefined } as never })
  on('store.set', async () => ({ value: undefined }) as never)
  const logs: string[] = []
  on('ui.log', async (_$, e) => { logs.push(e.text); return { value: undefined } as never })
  on('command.register', async () => ({ value: undefined }) as never)
  on('session.messages', async () => ({ value: [] }) as never)
  on('session.start', async () => ({ cwd: '/w' }) as never)
  on('tool.call', async () => ({ result: 'ok' }) as never)
  const start = () => ($ as unknown as { session: { start: (e: object) => Promise<unknown> } })
    .session.start({ cwd: '/w', surface: null, isInteractive: true })
  await start()
  await $.tool.call({ tool: 'Read', file_path: '/w/a.ts' })
  const before = reads
  const logged = logs.length
  await start()   // what a reload raises
  expect(before > 0).toBe(true)
  expect(reads).toBe(before)   // nothing counted, nothing saved
  expect(logs.length).toBe(logged)   // and nothing failed
})
