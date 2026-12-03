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

declare module 'claude-code' {
  interface PluginState {
    'ada-achievements': { banner: Banner | null }
  }
}
