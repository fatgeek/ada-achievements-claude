export type Banner = {
  id: string
  tier: string
  title: string
  blurb: string
  points: number
  unlocked: number
  total: number
  png: string | null
}

export type Session = { tools: number; agents: number; kinds: string[]; failed: string[] }

declare module 'claude-code' {
  interface PluginState {
    'ada-achievements': { banner: Banner | null; session: Session | null }
  }
}
