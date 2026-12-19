import type { FactorKey, RehearsalSummary, StandingEntry } from './impact'

export const peak = 10.27
export const recap = 14.2
export const run = 17.1
export const goldMargin = 3

export type CueSummary = Pick<RehearsalSummary, 'index' | 'leader'> & {
  intelligence?: number | undefined
  parts?: Record<FactorKey, number> | undefined
  penalty?: number | undefined
  board?: StandingEntry[] | undefined
}

export type CuePhase =
  'standby' | 'premiere' | 'factors' | 'count' | 'score' | 'burst' | 'result' | 'end' | 'promo'

export type CueFrame =
  [CuePhase] | [CuePhase, number | string] | [CuePhase, number | string, string]

const tenths = (n: number): number => Math.round(10 * n)
export const points = (n: number): string => n.toFixed(1)
export const margin = (s: Pick<CueSummary, 'index' | 'leader'>): number =>
  (tenths(s.index) - tenths(s.leader)) / 10

export const verdict = (s: Pick<CueSummary, 'index' | 'leader'>): string => {
  const d = margin(s)
  return d > 0 ? `超越榜首 ${points(d)} 分` : d < 0 ? `落后榜首 ${points(-d)} 分` : '追平榜首'
}

export function scoreSound(
  n: number,
  summary: Pick<CueSummary, 'leader'>,
  previous: number,
): ['tick'] | ['count', number] {
  const pitch = (v: number) =>
    Math.min(68, 65 + Math.floor((tenths(v) - tenths(summary.leader)) / 10))
  if (Number.isFinite(previous) && pitch(n) === pitch(previous)) return ['tick']
  return ['count', pitch(n)]
}

function miss(s: CueSummary): string {
  const lead = s.board?.find((v) => !v.player)
  if (lead && (s.intelligence ?? 0) > lead.intelligence) return '瘫坐的竟是我'
  return '冲榜落败'
}

export function decisiveFactor(s: CueSummary): string {
  const other = s.board?.find((v) => !v.player)
  if (!other?.parts || !s.parts) return '彩排完成　·　经营数据保持不变'
  const keys: Record<FactorKey, string> = {
    intelligence: '智能',
    affordability: '定价',
    opinion: '舆情',
    users: '满意度',
    trust: '信用',
  }
  const gaps: [string, number][] = (Object.entries(keys) as [FactorKey, string][]).map(
    ([key, label]) => [label, s.parts![key] - other.parts[key]],
  )
  gaps.push(['承诺', (other.penalty ?? 0) - (s.penalty ?? 0)])
  gaps.sort((a, b) => b[1] - a[1])
  const delta = margin(s)
  const best = gaps[0]!
  const worst = gaps[gaps.length - 1]!
  if (delta === 0 && best[1] >= 0.05 && worst[1] <= -0.05) {
    return `对比原榜首　·　${best[0]} +${points(best[1])}　${worst[0]} −${points(-worst[1])}`
  }
  const [label, diffVal] = delta < 0 ? worst : best
  const amount = points(Math.abs(diffVal))
  if (amount === '0.0') return '彩排完成　·　各项加权后几乎持平'
  if (label === '承诺') {
    return `彩排完成　·　承诺扣分比原榜首${diffVal < 0 ? '多' : '少'} ${amount} 分`
  }
  return `彩排完成　·　${label}项比原榜首${diffVal < 0 ? '少' : '多'}得 ${amount} 分`
}

export function cue(t: number, summary?: CueSummary | null): CueFrame {
  if (t < 0 || !summary) return ['standby']
  if (t < 0.76) return ['premiere']
  if (t < 2.58) return ['factors']
  if (t < 3.75) return ['count', String(Math.min(3, Math.ceil((3.75 - t) / 0.39)))]
  const end = tenths(summary.index)
  const top = tenths(summary.leader)
  const delta = margin(summary)
  if (t >= recap) return ['end', end / 10, verdict(summary)]
  if (t >= peak) {
    if (delta >= goldMargin) return ['burst', end / 10, '仿佛 1 万颗原子弹爆炸']
    return ['result', end / 10, delta < 0 ? miss(summary) : delta === 0 ? '追平榜首' : '超越榜首']
  }
  const close = delta > -1
  const near = Math.max(0, close ? top - 10 : end - 40)
  const base = Math.max(0, near - 40)
  if (t < 6.27) return ['score', Math.floor(((1 - (1 - (t - 3.75) / 2.52) ** 2.18) * base) / 10)]
  if (t < 7.71) {
    const beat = t < 6.62 ? 0 : t < 6.94 ? 1 : t < 7.26 ? 2 : 3
    return ['score', (base + Math.floor(((near - base) * beat) / 4)) / 10]
  }
  if (t < 8.51) return ['score', near / 10, close ? '震 惊' : '']
  const beat = t < 9.48 ? 0 : t < 9.74 ? 1 : 2
  if (delta > 0) {
    const n = top + Math.floor(((end - top) * beat) / 3)
    return ['score', n / 10, n === top ? '瘫 坐' : '']
  }
  return ['score', (near + Math.floor(((end - near) * (beat + 1)) / 4)) / 10]
}
