// All prices in USD per million tokens. Raw benchmark values stay independent.
export const versions: readonly (readonly [string, number, string])[] = [
  ['Fable 5.2', 64.8, 'Anthropic'],
  ['Gemini 4 Neon', 61.5, 'Google'],
  ['Opus 5.5', 59.1, 'Anthropic'],
  ['DeepSeek V4.1', 57.9, 'DeepSeek'],
  ['Kimi K3', 55.8, 'Moonshot'],
]

export interface CompetitorEntry {
  name: string
  score: number
  org: string
  date: string
  player: boolean
  price?: number
  sentiment?: number
  heat?: number
  users?: number
  trust?: number
  pledge?: number
}

export const openingMarket = (): CompetitorEntry[] =>
  versions.map(([name, score, org]) => ({ name, score, org, date: '2026-11-30', player: false }))

const profiles: Record<string, readonly [number, number, number, number, number]> = {
  Anthropic: [10, 72, 60, 85, 82],
  Google: [7, 62, 56, 71, 71],
  DeepSeek: [3.5, 62, 62, 72, 66],
  Moonshot: [4, 64, 45, 71, 69],
  OpenAI: [9, 70, 68, 82, 81],
}

export const referencePrice = 8

export const weights = Object.freeze({
  intelligence: 40,
  affordability: 20,
  opinion: 20,
  users: 10,
  trust: 10,
})

export type FactorKey = keyof typeof weights

export interface TrialParams {
  intelligence: number
  price: number
  sentiment: number
  heat: number
  users: number
  trust: number
  pledge: number
}

export const originalTrial: Readonly<TrialParams> = Object.freeze({
  intelligence: 66,
  price: 8,
  sentiment: 86,
  heat: 64,
  users: 84,
  trust: 73,
  pledge: 0,
})

export interface ImpactInput {
  intelligence?: number | undefined
  price?: number | undefined
  sentiment?: number | undefined
  heat?: number | undefined
  users?: number | undefined
  trust?: number | undefined
  pledge?: number | undefined
}

export interface ImpactResult {
  intelligence: number
  affordability: number
  opinion: number
  users: number
  trust: number
  price: number
  sentiment: number
  heat: number
  pledge: number
  parts: Record<FactorKey, number>
  penalty: number
  index: number
}

export interface StandingEntry extends ImpactResult {
  name: string
  org: string
  score?: number | undefined
  date?: string | undefined
  player: boolean
  rank: number
  tied: boolean
}

export interface RehearsalSummary extends StandingEntry {
  board: StandingEntry[]
  leader: number
  gap: number
  quick?: boolean | undefined
  channel?: string | undefined
  company?: string | undefined
}

export interface LeaderboardState {
  base: number
  price: number
  sentiment: number
  hype: number
  users: number
  trust: number
  currentPledge: number
  current: string
  company: string
  currentDate: string
  competitors: CompetitorEntry[]
}

export interface RehearsalInput {
  trial?: Partial<TrialParams> | undefined
  model?: string | undefined
  company?: string | undefined
  competitors?: CompetitorEntry[] | undefined
}

const limit = (v: number | undefined, defaultValue = 0): number =>
  Math.min(100, Math.max(0, typeof v === 'number' && Number.isFinite(v) ? v : defaultValue))

const tenth = (v: number): number => Math.round((v + 1e-9) * 10) / 10

export function impact(input: ImpactInput): ImpactResult {
  const intelligence = limit(input.intelligence)
  const price = Math.max(
    0,
    typeof input.price === 'number' && Number.isFinite(input.price) ? input.price : referencePrice,
  )
  const sentiment = limit(input.sentiment, 50)
  const heat = limit(input.heat)
  const users = limit(input.users, 50)
  const trust = limit(input.trust, 50)
  const pledge = limit(input.pledge)
  const affordability = (100 * referencePrice) / (referencePrice + price)
  const opinion = 50 + (sentiment - 50) * (0.5 + heat / 200)
  const penalty = Math.min(12, 2 * Math.max(0, pledge - intelligence))
  const factors: Record<FactorKey, number> = {
    intelligence,
    affordability,
    opinion,
    users,
    trust,
  }
  const parts: Record<FactorKey, number> = {
    intelligence: (factors.intelligence * weights.intelligence) / 100,
    affordability: (factors.affordability * weights.affordability) / 100,
    opinion: (factors.opinion * weights.opinion) / 100,
    users: (factors.users * weights.users) / 100,
    trust: (factors.trust * weights.trust) / 100,
  }
  const total =
    parts.intelligence + parts.affordability + parts.opinion + parts.users + parts.trust - penalty
  return {
    ...factors,
    price,
    sentiment,
    heat,
    pledge,
    parts,
    penalty,
    index: tenth(limit(total)),
  }
}

function opponent(v: CompetitorEntry): StandingEntry {
  const [price, sentiment, heat, users, trust] = profiles[v.org] ?? [8, 50, 50, 75, 70]
  return {
    ...v,
    ...impact({ price, sentiment, heat, users, trust, intelligence: v.score, ...v }),
    player: false,
    rank: 0,
    tied: false,
  }
}

function standings(
  competitors: CompetitorEntry[],
  own: Omit<StandingEntry, 'rank' | 'tied'>,
): StandingEntry[] {
  const ownEntry: StandingEntry = { ...own, rank: 0, tied: false }
  const board = [...competitors.map(opponent), ownEntry].sort((a, b) => b.index - a.index)
  for (let i = 0; i < board.length; i++) {
    const item = board[i]!
    const previous = board[i - 1]
    item.rank = previous && item.index === previous.index ? previous.rank : i + 1
    item.tied = previous?.index === item.index || board[i + 1]?.index === item.index
  }
  return board
}

export function leaderboard(s: LeaderboardState): StandingEntry[] {
  const current = impact({
    intelligence: s.base,
    price: s.price,
    sentiment: s.sentiment,
    heat: s.hype,
    users: s.users,
    trust: s.trust,
    pledge: s.currentPledge,
  })
  return standings(s.competitors, {
    name: s.current,
    org: s.company,
    score: s.base,
    date: s.currentDate,
    player: true,
    ...current,
  })
}

export function rehearsal(state: RehearsalInput = {}): RehearsalSummary {
  const trial = impact({ ...originalTrial, ...state.trial })
  const own: StandingEntry = {
    ...trial,
    name: state.model || 'CHAIR-2',
    org: state.company || '折叠智能',
    player: true,
    rank: 0,
    tied: false,
  }
  const board = standings(state.competitors ?? openingMarket(), own)
  const playerEntry = board.find((v) => v.player) ?? own
  const leader = board.find((v) => !v.player)?.index ?? 0
  return {
    ...playerEntry,
    board,
    leader,
    gap: tenth(playerEntry.index - leader),
  }
}
