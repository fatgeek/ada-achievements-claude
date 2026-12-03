// Saving progress safely: merge into what is stored now, write only if nobody wrote in between.
import { apply, earned, emptyProgress, localDay } from './catalog'
import type { Hit, Progress, SessionStats } from './catalog'

// isVersioned is false on hosts without the versioned store (before 2.1.330).
export type Held = { value?: Partial<Progress>; version: number; isVersioned: boolean }
export type Io = {
  get: () => Promise<Held>
  set: (p: Progress, held: Held) => Promise<boolean>
}

// What a versioned read answered. A host without versions ignores the option and answers the
// stored progress itself (or undefined), which never has a numeric `version` beside no `counts`.
export function readHeld(raw: unknown): Held {
  const r = raw as { value?: Partial<Progress>; version?: unknown; counts?: unknown } | undefined
  if (r && typeof r === 'object' && typeof r.version === 'number' && !('counts' in r)) {
    return { value: r.value, version: r.version, isVersioned: true }
  }
  return { value: r as Partial<Progress> | undefined, version: 0, isVersioned: false }
}

// Returns the saved progress and the ids it newly unlocked, or null when every try lost a race.
export async function persist(io: Io, hit: Hit, s: SessionStats, now: number, tries = 8) {
  const iso = new Date(now).toISOString()
  const day = localDay(new Date(now))
  for (let i = 0; i < tries; i++) {
    const held = await io.get()
    let p = apply({ p: { ...emptyProgress(), ...held.value }, s }, hit).p
    p = { ...p, days: [...new Set([...p.days, day])].slice(-400) }
    const ids = earned({ p, s })
    p = { ...p, unlocked: { ...p.unlocked, ...Object.fromEntries(ids.map(id => [id, iso])) } }
    if (await io.set(p, held)) return { p, ids }
  }
  return null
}

// Runs jobs one at a time, in order; a failed job doesn't stop the next.
export function serial() {
  let chain: Promise<unknown> = Promise.resolve()
  return <T>(job: () => Promise<T>) => {
    const run = chain.then(job)
    chain = run.catch(() => undefined)
    return run
  }
}
