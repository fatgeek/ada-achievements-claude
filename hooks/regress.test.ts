// Regression tests for issues #1-#5 and #8.
// The test kit's store has no versions, so the save loop is tested against a versioned fake here.
import { expect, mock, test } from 'claude-code/testing'
import type { On } from 'claude-code'

import { classify, emptyProgress, emptySession, judge } from './catalog'
import type { Progress } from './catalog'
import { persist, readHeld, serial } from './progress'
import { fileUrl } from './register'
import type { Io } from './progress'

const DAY1 = Date.parse('2026-12-02T10:00:00')

// A store that versions its one key like $.store does; `between` runs once between a read and the next write.
function fakeStore(initial?: Partial<Progress>) {
  const db = { value: initial, version: initial ? 1 : 0 }
  const f = {
    db,
    between: null as null | (() => void),
    io: {
      get: async () => ({ value: db.value, version: db.version, isVersioned: true }),
      set: async (p, held) => {
        await Promise.resolve()   // let other saves interleave
        if (f.between) { const run = f.between; f.between = null; run() }
        if (held.version !== db.version) return false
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

// A store as Claude Code had it before 2.1.330 (#8): get answers the raw value and set answers
// nothing, whatever options are passed. These run the whole mod the way an older host does.
function host(on: On, exists = false) {
  mock.clock(on, { now: DAY1 })
  const db = new Map<string, unknown>()   // JSON-copied, like a real store
  on('store.get', async (_$: unknown, e: { key: string }) => ({ value: db.has(e.key) ? JSON.parse(JSON.stringify(db.get(e.key))) : undefined }) as never)
  on('store.set', async (_$: unknown, e: { key: string; value: unknown }) => { db.set(e.key, JSON.parse(JSON.stringify(e.value))); return { value: undefined } as never })
  const logs: string[] = []
  on('ui.log', async (_$: unknown, e: { text: string }) => { logs.push(e.text); return { value: undefined } as never })
  on('ui.toast', async () => ({ value: undefined }) as never)
  on('fs.exists', async () => ({ value: exists }) as never)
  on('command.register', async () => ({ value: undefined }) as never)
  on('session.messages', async () => ({ value: [] }) as never)
  on('session.start', async () => ({ cwd: '/w' }) as never)
  on('tool.call', async () => ({ result: 'ok' }) as never)
  const start = () => ($: unknown) => ($ as { session: { start: (e: object) => Promise<unknown> } })
    .session.start({ cwd: '/w', surface: null, isInteractive: true })
  return { logs, start: start(), progress: () => db.get('progress') as Progress }
}
const trophies = async ($: unknown) => ((await ($ as { command: { run: (e: object) => Promise<{ text?: string }> } })
  .command.run({ command: 'achievements', args: '', origin: { kind: 'composer' } })).text ?? '')

test('#8 readHeld tells a versioned answer from a plain one', async () => {
  expect(readHeld({ value: undefined, version: 0 })).toEqual({ value: undefined, version: 0, isVersioned: true })
  expect(readHeld({ value: { counts: { edit: 1 } }, version: 4 }).version).toBe(4)
  expect(readHeld(undefined).isVersioned).toBe(false)
  const plain = { counts: { edit: 1 }, hosts: [], exts: [], days: [], unlocked: {}, version: 3 }
  expect(readHeld(plain)).toEqual({ value: plain, version: 0, isVersioned: false })
})

test('#8 on a store without versions, progress survives and /achievements reads it', async ($, on) => {
  const h = host(on)
  await h.start($)
  await $.tool.call({ tool: 'Edit', file_path: '/w/a.ts', old_string: 'a', new_string: 'b' })
  await $.tool.call({ tool: 'Bash', command: 'git push origin main' })
  expect(h.logs).toEqual([])
  const p = h.progress()
  expect(p.counts).toEqual({ session: 1, edit: 1, bash: 1, push: 1 })
  expect(Object.keys(p.unlocked).sort()).toEqual(['code', 'hello', 'push'])
  const list = await trophies($)
  expect(list.includes('Achievements: 3/50')).toBe(true)
  expect(list.includes('Hands On')).toBe(true)
})

test('#5 a hot reload counts no new session and keeps session stats', async ($, on) => {
  const h = host(on)
  await h.start($)
  await $.tool.call({ tool: 'Read', file_path: '/w/a.ts' })
  await h.start($)   // what a reload raises
  await $.tool.call({ tool: 'Read', file_path: '/w/b.ts' })
  expect(h.logs).toEqual([])
  const p = h.progress()
  expect(p.counts.session).toBe(1)
  expect(p.counts.read).toBe(2)
})

test('/achievements case writes an offline trophy case and links it; the list mentions it', async ($, on) => {
  const h = host(on)
  const written: { path: string; data: string }[] = []
  on('fs.write', async (_$: unknown, e: { path: string; text: string }) => { written.push({ path: e.path, data: e.text }); return { value: undefined } as never })
  on('fs.read', async () => { throw new Error('ENOENT') })
  await h.start($)
  await $.tool.call({ tool: 'Edit', file_path: '/w/a.ts', old_string: 'a', new_string: 'b' })
  const run = async (args: string) => ((await ($ as unknown as { command: { run: (e: object) => Promise<{ text?: string }> } })
    .command.run({ command: 'achievements', args, origin: { kind: 'composer' } })).text ?? '')
  const text = await run('case')
  expect(written.length).toBe(1)
  expect(written[0]!.path.endsWith('/trophy-case.html')).toBe(true)
  expect(text.includes('2/50 badges')).toBe(true)
  expect(text.includes('file:///')).toBe(true)
  const html = written[0]!.data
  expect(html.includes('<!doctype html>')).toBe(true)
  expect(html.includes('Hands On')).toBe(true)                 // earned
  expect(html.includes('Thousand Commands')).toBe(false)       // locked: withheld
  expect((await run('')).includes('/achievements case')).toBe(true)
})

test('the trophy-case link keeps #, ? and spaces inside the path, on Unix and Windows paths', async () => {
  expect(fileUrl('/home/a b/#plugins?/trophy-case.html')).toBe('file:///home/a%20b/%23plugins%3F/trophy-case.html')
  expect(fileUrl('C:\\Users\\Me\\ada#1\\trophy-case.html')).toBe('file:///C:/Users/Me/ada%231/trophy-case.html')
})

test('/achievements case will not overwrite a trophy-case.html it did not make', async ($, on) => {
  const h = host(on, true)
  const written: string[] = []
  on('fs.read', async () => ({ value: '<html>my own notes</html>' }) as never)
  on('fs.write', async (_$: unknown, e: { path: string }) => { written.push(e.path); return { value: undefined } as never })
  await h.start($)
  const text = ((await ($ as unknown as { command: { run: (e: object) => Promise<{ text?: string }> } })
    .command.run({ command: 'achievements', args: 'case', origin: { kind: 'composer' } })).text ?? '')
  expect(written).toEqual([])
  expect(text.includes("wasn't made by this command")).toBe(true)
})
