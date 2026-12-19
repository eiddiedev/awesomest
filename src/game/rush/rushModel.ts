// Release liquidity, contracts and quarterly settlement use $10M per unit.
// The API price is always dollars per million tokens.
import type { Ray } from 'three/webgpu'
import {
  type CompetitorEntry,
  leaderboard,
  openingMarket,
  type RehearsalSummary,
  rehearsal,
  type StandingEntry,
} from '../simulation/impact'
import type { FloorId } from '../world/lift'
import type { Point2, Point3 } from '../world/walk'

export type RushBeatKey = 'pledge' | 'gpu' | 'train' | 'board' | 'price' | 'channel'
export type RushChannel = 'quiet' | 'social' | 'hall'
export type RushContract = 'bet' | 'presale' | 'solo'
export type RushStatKey = 'cash' | 'intelligence' | 'users' | 'trust' | 'sentiment' | 'heat'

export interface RushRival {
  name: string
  org: string
  tag: string
  score: number
  price: number
  sentiment: number
  heat: number
  users: number
  trust: number
}

export type RushBeat = readonly [RushBeatKey, FloorId, string]

export interface RushHistoryEntry {
  key: RushBeatKey
  value: number
  title: string
  diff: Partial<Record<RushStatKey, number>>
}

export interface RushCoolingResult {
  hits: number
}

export interface RushState {
  company: string
  rival: number
  step: number
  cash: number
  intelligence: number
  users: number
  trust: number
  sentiment: number
  heat: number
  price: number
  pledge: number
  channel: '' | RushChannel
  hits: number
  coffee: boolean
  history: RushHistoryEntry[]
  contract?: RushContract | undefined
  cooling?: RushCoolingResult | undefined
}

export interface RushRate {
  cost: number
  gross: number
  refund: number
  net: number
}

export interface RushBoardSnapshot {
  date: string
  board: StandingEntry[]
}

export interface RushSummary extends RehearsalSummary {
  company: string
  channel: RushChannel
  quick: true
}

export interface RushReport extends RushRate {
  summary: RushSummary
  company: string
  channel: RushChannel
  cash: number
  charge: number
  bank: number
  cooling?: RushCoolingResult | undefined
  coffee: boolean
  history: RushHistoryEntry[]
  id: number
  title: string
  story: string
}

export interface RushDeviceView {
  eye: Point3
  look: Point3
  fov: number
}

export type RushPointerEventType = 'down' | 'move' | 'up' | 'cancel'

export interface RushDeviceHandle {
  point: Point3
  approach: Point2
  view(aspect: number): RushDeviceView
  pointer(type: RushPointerEventType, ray: Ray | null): boolean | undefined
  key(k: string): boolean | undefined
  tick(t: number, dt: number): void
  hint(): string
  destroy(): void
  readonly running?: boolean
}

export const bill = 100

export const money = (n: number): string => `${n / 10} 亿美元`

export const rivals: readonly RushRival[] = [
  {
    name: 'DeepSeek V4.1',
    org: 'DeepSeek',
    tag: 'API 跌至 $2',
    score: 61.5,
    price: 2,
    sentiment: 69,
    heat: 88,
    users: 77,
    trust: 69,
  },
  {
    name: 'Fable 5.2',
    org: 'Anthropic',
    tag: '数学盲测夺冠',
    score: 70.5,
    price: 10,
    sentiment: 76,
    heat: 96,
    users: 82,
    trust: 78,
  },
  {
    name: 'Gemini 4 Neon',
    org: 'Google',
    tag: '全网免费一个月',
    score: 64.5,
    price: 6,
    sentiment: 80,
    heat: 98,
    users: 83,
    trust: 73,
  },
]

export const beats: readonly RushBeat[] = [
  ['pledge', '36F', '发 X 预告'],
  ['gpu', 'B3', '接通 GPU'],
  ['train', 'B3', '分配算力'],
  ['board', '32F', '签署融资文件'],
  ['price', '8F', '设定 API 单价'],
  ['channel', '8F', '发布模型'],
]

export const channels: Record<RushChannel, string> = {
  quiet: '官网静默上线',
  social: 'X 直播发布',
  hall: '现场发布会',
}

export const endingTitles: readonly string[] = [
  '全硅谷瘫坐',
  '险胜半把椅子',
  '双人沙发',
  '登顶即破产',
  '电费刺客',
  '回旋镖',
  '智商税',
  '闷声发财',
  '明年一定',
]

const cap = (x: number): number => Math.max(0, Math.min(100, x))

export const opponent = (s: Pick<RushState, 'rival'>): RushRival => rivals[s.rival] ?? rivals[0]!

const competitors = (s: RushState): CompetitorEntry[] => {
  const opp = opponent(s)
  return openingMarket().map((v) => (s.step >= 3 && v.name === opp.name ? { ...v, ...opp } : v))
}

export const modelBoard = (s: RushState): RehearsalSummary =>
  rehearsal({ company: s.company, trial: s, competitors: competitors(s) })

export function rushBoard(s: RushState): RushBoardSnapshot {
  const board = leaderboard({
    company: s.company,
    current: 'CHAIR-1',
    base: 63.2,
    price: 8,
    users: 84,
    trust: 73,
    sentiment: 74,
    hype: 32,
    currentPledge: 0,
    currentDate: '2026-12-15',
    competitors: competitors(s),
  })
  return { date: '2026-12-15', board }
}

export const launchTarget = (s: RushState): StandingEntry =>
  modelBoard(s).board.find((v) => !v.player)!

export function newRush(company = '', rival = 0): RushState {
  return {
    company: Array.from(company.trim()).slice(0, 10).join('') || '折叠智能',
    rival,
    step: 0,
    cash: 108,
    intelligence: 60,
    users: 78,
    trust: 72,
    sentiment: 63,
    heat: 40,
    price: 8,
    pledge: 0,
    channel: '',
    hits: 0,
    coffee: false,
    history: [],
  }
}

export const coolingFee = 24

export function settleCooling(s: RushState, hits: number): RushState {
  if (s.step !== 3 || s.cooling || !Number.isInteger(hits) || hits < 0 || hits > 3) {
    throw new Error('Invalid cooling result')
  }
  return { ...s, cash: s.cash - coolingFee, cooling: { hits } }
}

export function rate(
  s: RushState,
  price: number = s.price,
  channel: RushChannel = s.channel || 'quiet',
): RushRate {
  // Committed volume in millions of tokens, measured in blocks of ten million.
  const loads: Record<RushChannel, number> = { quiet: 6, social: 11, hall: 18 }
  const cost = (s.cooling?.hits ?? 0) >= 2 ? 3 : 5
  const gross = (price - cost) * loads[channel]
  const refund = s.contract === 'presale' && price > 8 ? 70 : 0
  return { cost, gross, refund, net: s.cash + gross - refund - bill }
}

type MoveSpec = readonly [string, Partial<Record<RushStatKey, number>>, Partial<RushState>?]

// Every entry corresponds to an action on a physical device. No default
// decisions, simulated button presses or additional spending between floors.
function effect(key: RushBeatKey | undefined, value: number): MoveSpec | undefined {
  switch (key) {
    case 'pledge':
      return (
        [
          ['只发实测', { trust: 8, sentiment: 4 }],
          ['保底 66', { cash: 45, heat: 18 }, { pledge: 66 }],
          ['低于 72 我瘫坐', { cash: 90, heat: 40 }, { pledge: 72 }],
        ] as const satisfies readonly MoveSpec[]
      )[value]
    case 'gpu':
      if (value >= 0 && value <= 3) {
        return [`接通 ${value} / 3 组`, { intelligence: 2 * value }, { hits: value }]
      }
      break
    case 'train':
      return (
        [
          ['全部拉去训练', { intelligence: 7, users: -18, cash: -42 }],
          ['训练与推理各半', { intelligence: 4, cash: -22 }],
          ['优先服务老用户', { intelligence: 1, users: 14 }],
        ] as const satisfies readonly MoveSpec[]
      )[value]
    case 'board':
      return (
        [
          ['签榜首对赌', { cash: 100 }, { contract: 'bet' }],
          ['预售企业额度', { cash: 45 }, { contract: 'presale' }],
          ['自己出资', { trust: 9, users: 5 }, { contract: 'solo' }],
        ] as const satisfies readonly MoveSpec[]
      )[value]
    case 'price':
      if (value >= 1 && value <= 16) {
        return [`每百万 token $${value}`, {}, { price: value }]
      }
      break
    case 'channel':
      return (
        [
          [channels.quiet, { trust: 5, heat: -12 }, { channel: 'quiet' }],
          [channels.social, { sentiment: 5, heat: 22, cash: -12 }, { channel: 'social' }],
          [channels.hall, { sentiment: 10, heat: 40, cash: -36 }, { channel: 'hall' }],
        ] as const satisfies readonly MoveSpec[]
      )[value]
  }
  return undefined
}

export function advanceRush(s: RushState, value: number): RushState {
  const key = beats[s.step]?.[0]
  const move = Number.isInteger(value) ? effect(key, value) : undefined
  if (!key || !move) throw new Error(`Invalid release action: ${key}`)
  const [title, effects, flags] = move
  const next: RushState = { ...s, ...(flags ?? {}), step: s.step + 1 }
  const diff: Partial<Record<RushStatKey, number>> = {}
  for (const [k, v] of Object.entries(effects) as [RushStatKey, number][]) {
    next[k] = k === 'cash' ? s[k] + v : cap(s[k] + v)
    diff[k] = next[k] - s[k]
  }
  if (key === 'train' && next.pledge && next.intelligence >= next.pledge) {
    next.sentiment = cap(s.sentiment + 8)
    diff.sentiment = next.sentiment - s.sentiment
  }
  next.history = [...s.history, { key, value, title, diff }]
  return next
}

export function finishRush(s: RushState): RushReport {
  if (s.step !== beats.length || !s.channel) throw new Error('Unfinished release')
  const summary: RushSummary = {
    ...modelBoard(s),
    company: s.company,
    channel: s.channel,
    quick: true,
  }
  const terms = rate(s)
  const charge = s.contract === 'bet' && summary.rank !== 1 ? 160 : 0
  const cash = terms.net - charge
  const win = summary.rank === 1
  let id: number
  let story: string
  if (cash < 0 && win) {
    id = 3
    story = '模型登顶了。庆功宴还没散，云厂商已经把集群关了。'
  } else if (cash < 0) {
    id = 4
    story = charge
      ? '未登顶，退款条款生效。最后一笔钱用来买回了那把椅子。'
      : '财务没有等到开香槟，先等到了欠费短信。'
  } else if (win && summary.tied) {
    id = 2
    story = '两家公司的指数精确到小数点后一位，椅子却只准备了一把。'
  } else if (win && summary.gap >= 3) {
    id = 0
    story =
      s.channel === 'quiet'
        ? '官网只改了一行字。隔壁公司连夜改了三年规划。'
        : '全行业集体后仰。次日旧金山人体工学椅全部售罄。'
  } else if (win) {
    id = 1
    story = `领先 ${summary.gap.toFixed(1)} 分。同行刚要站起来庆祝，又坐下了。`
  } else if (summary.penalty) {
    id = 5
    story = '你删掉了那条预告。网友把截屏发了回来，还顺手做成了表情包。'
  } else if (cash >= 100) {
    id = 7
    story = '没能登顶，首夜却有了大笔结余。董事会问能不能每天发一次。'
  } else if (summary.intelligence > (summary.board.find((v) => !v.player)?.intelligence ?? 0)) {
    id = 6
    story = '智能指数赢了，瘫坐指数输了。投资人让你把两个榜都投到大屏上。'
  } else {
    id = 8
    story = '发布帖下面只有一条评论。你妈问你今晚还回不回来吃饭。'
  }
  return {
    summary,
    company: s.company,
    channel: s.channel,
    cash,
    charge,
    ...terms,
    bank: s.cash,
    cooling: s.cooling,
    coffee: s.coffee,
    history: s.history,
    id,
    title: endingTitles[id]!,
    story,
  }
}
