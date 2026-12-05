// Types for trophy-case.mjs (the shared renderer, plain JS so both editions can run it).
export type CaseTier = 'Bronze' | 'Silver' | 'Gold' | 'Legendary'
export type CaseBadge = { id: string; title: string; blurb: string; tier: CaseTier; points: number; earned: boolean; unlockedAt?: string; image?: string }
export type CaseSnapshot = {
  edition: { name: string; title: string }
  theme: { ground: string; surface: string; card: string; ink: string; muted: string; line: string; panelInk: string; accent: string; metals: Record<CaseTier, string> }
  fonts?: { comic?: string; text?: string }
  style: 'aura' | 'ring'
  generatedAt: string
  badges: CaseBadge[]
}
export const TIERS: CaseTier[]
export function renderTrophyCase(snapshot: CaseSnapshot): string
