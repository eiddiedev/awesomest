import {
  type CompetitorEntry,
  leaderboard,
  openingMarket,
  type StandingEntry,
  type TrialParams,
  versions,
} from './impact'
import { releases } from './simulation'

export { versions }

const cap = (x: number, a = 0, b = 100): number => Math.min(b, Math.max(a, x))
const round = (x: number): number => Math.round(x * 10) / 10
const tick = 86_400_000

export const after = (iso: string, n: number): string =>
  new Date(Date.parse(iso) + n * tick).toISOString().slice(0, 10)

export const diff = (a: string, b: string): number =>
  Math.round((Date.parse(a) - Date.parse(b)) / tick)

export const fmt = (n: number): string => Number(n.toFixed(1)).toLocaleString('en-US')

export const ledgerDollars = (units: number): number => Math.round(units * 10_000_000)

export function funds(
  units: number,
  format: 'full' | 'compact' | 'number' = 'full',
  signed = false,
): string {
  const value = ledgerDollars(units) / 100_000_000
  const number = Math.abs(value).toLocaleString('en-US', { maximumFractionDigits: 2 })
  const prefix = value < 0 ? '−' : signed && value > 0 ? '+' : ''
  if (format === 'compact') return `${prefix}$${number} 亿`
  return `${prefix}${number}${format === 'number' ? '' : ' 亿美元'}`
}

export interface ReleaseMode {
  id: 'quiet' | 'social' | 'hall'
  name: string
  cost: number
  reach: number
  expect: number
  loss: number
  note: string
}

export const modes: readonly ReleaseMode[] = [
  {
    id: 'quiet',
    name: '官网静默上线',
    cost: 0,
    reach: 1,
    expect: 0,
    loss: 7,
    note: '直接更新官网，靠实测与口碑传播。',
  },
  {
    id: 'social',
    name: '社媒集中宣发',
    cost: 18,
    reach: 3,
    expect: 1,
    loss: 14,
    note: '在 X 推送实测帖，吸引三倍关注。',
  },
  {
    id: 'hall',
    name: '举办现场发布会',
    cost: 55,
    reach: 8,
    expect: 2,
    loss: 22,
    note: '包下 8 楼会场，全网直播开榜。',
  },
]

export interface NewsItem {
  date: string
  title: string
  news: string
}

export interface LedgerEntry {
  date: string
  label: string
  amount: number
}

export interface HistoryPoint {
  date: string
  cash: number
  active: number
  users: number
  progress: number
  score: number
  index: number
}

export interface SocialPost {
  id: string
  user: string
  body: string
  date: string
  metrics: [number, number, number, number]
  replyTo?: string
  pic?: {
    model: string
    rank: number
    score: string
    intelligence: string
    night?: boolean
  }
}

export interface SocialStore {
  mine?: SocialPost[]
  likes?: Record<string, boolean>
  reposts?: Record<string, boolean>
  bookmarks?: Record<string, boolean>
  replies?: Record<string, SocialPost[]>
  follows?: Record<string, boolean>
  messages?: Record<string, { from: string; text: string; time: string }[]>
  read?: Record<string, boolean>
  [key: string]: unknown
}

export interface PublishRecord {
  date: string
  model: string
  score: number
  intelligence: number
  index: number
  target: number
  delta: number
  pre: number
  peak: number
  leader: number
  audience: number
  trust: number
  id: ReleaseMode['id']
  rank: number
  tied: boolean
  title: string
}

export interface GameState {
  version: number
  company: string
  model: string
  current: string
  seq: number
  date: string
  day: number
  cash: number
  trust: number
  users: number
  active: number
  price: number
  gpu: number
  power: number
  plan: number
  progress: number
  tuning: number
  arch: number
  data: number
  pledge: number
  followers: number
  valuation: number
  shares: number
  hype: number
  sentiment: number
  currentPledge: number
  news: NewsItem[]
  ledger: LedgerEntry[]
  history: HistoryPoint[]
  social: SocialStore
  competitors: CompetitorEntry[]
  base: number
  currentDate: string
  funded: boolean
  event: string
  posts: unknown[]
  results: PublishRecord[]
  over: boolean
  goal: string
  next: string
  future: number
  lastPost?: string
  started?: boolean
  trial?: Partial<TrialParams>
}

export type UpgradeKey = 'gpu' | 'power' | 'arch' | 'data'

export interface PlanSummary {
  gpu: number
  name: string
  pace: number
  cost: number
  good: number
}

export interface PledgeOffer {
  target: number
  amount: number
}

export interface GameInfo {
  board: StandingEntry[]
  rank: number
  peak: number
  leader: number
  range: string
  ready: boolean
  cost: number
  income: number
  burn: number
  pace: number
  due: string
  plans: PlanSummary[]
  offers: PledgeOffer[]
  upgrades: Record<UpgradeKey, number>
}

export interface ActionResult {
  ok: boolean
  message: string
}

export function initial(company = '折叠智能', boost = ''): GameState {
  const s: GameState = {
    version: 2,
    company,
    model: 'CHAIR-2',
    current: 'CHAIR-1',
    seq: 2,
    date: '2026-12-01',
    day: 1,
    cash: 420,
    trust: 73,
    users: 84,
    active: 265000,
    price: 8,
    gpu: 1024,
    power: 1536,
    plan: 1,
    progress: 40,
    tuning: 0,
    arch: 1,
    data: 1,
    pledge: 0,
    followers: 28560,
    valuation: 12500,
    shares: 88,
    hype: 32,
    sentiment: 74,
    currentPledge: 0,
    news: [],
    ledger: [],
    history: [],
    social: {},
    competitors: openingMarket(),
    base: 63.2,
    currentDate: '2026-11-19',
    funded: false,
    event: '',
    posts: [],
    results: [],
    over: false,
    goal: '2026-12-15',
    next: '2026-12-23',
    future: 0,
  }
  if (boost === 'research') s.arch++
  if (boost === 'compute') s.gpu += 256
  if (boost === 'cash') s.cash += 135
  s.news.push({
    date: s.date,
    title: '董事会',
    news: '请在 12 月 15 日前发布 CHAIR-2，保住现金，冲击全球第一。',
  })
  s.ledger.push({ date: s.date, label: '期初可用资金', amount: s.cash })
  snapshot(s)
  return s
}

function snapshot(s: GameState): void {
  const me = leaderboard(s).find((v) => v.player)
  s.history.push({
    date: s.date,
    cash: s.cash,
    active: s.active,
    users: s.users,
    progress: s.progress,
    score: s.base,
    index: me?.index ?? 0,
  })
  s.history = s.history.slice(-100)
}

function log(s: GameState, label: string, amount: number): void {
  s.cash = round(s.cash + amount)
  s.ledger.unshift({ date: s.date, label, amount: round(amount) })
  s.ledger.length = Math.min(s.ledger.length, 200)
}

export function note(s: GameState, title: string, news: string): void {
  s.news.unshift({ date: s.date, title, news })
  s.news.length = Math.min(s.news.length, 120)
}

export function companyPost(
  s: GameState,
  body: string,
  views: number,
  details: Partial<SocialPost> = {},
): void {
  if (!s.social.mine) s.social.mine = []
  const mine = s.social.mine
  mine.unshift({
    id: `announcement-${s.seq}-${s.date}-${mine.length}`,
    user: 'me',
    body,
    date: s.date,
    metrics: [
      Math.floor(views * 0.0018),
      Math.floor(views * 0.0024),
      Math.floor(views * 0.018),
      views,
    ],
    ...details,
  })
}

function potential(s: GameState): number {
  return round(
    s.base -
      3.8 +
      s.progress * 0.066 +
      s.tuning +
      0.46 * Math.log2(s.arch) +
      0.36 * Math.log2(s.data),
  )
}

export function info(s: GameState): GameInfo {
  const board = leaderboard(s)
  const me = board.find((i) => i.player)!
  const rank = me.rank
  const peak = Math.max(...board.map((i) => i.intelligence))
  const gpuRatios = [0.375, 0.625, 0.875] as const
  const paceBases = [3, 5, 8] as const
  const costBases = [16, 25, 39] as const
  const goodBases = [2, 0, -3] as const
  const plans: PlanSummary[] = ['优先服务', '均衡训练', '冲刺训练'].map((name, i) => {
    const gpu = Math.round(s.gpu * gpuRatios[i]!)
    const pace = round(paceBases[i]! * (s.gpu / 1024) ** 0.6 * (1 + (s.arch - 1) * 0.06))
    const cost = round(7 + (costBases[i]! + (s.power - 1536) / 768) * (s.gpu / 1024) ** 0.85)
    const good = cap(
      goodBases[i]! +
        Math.floor((8 - s.price) / 6) +
        (s.active > 480_000 ? -1 : 0) +
        Math.floor((s.gpu - 1024) / 1024),
      -7,
      4,
    )
    return { gpu, name, pace, cost, good }
  })
  const currentPlan = plans[s.plan]!
  const { cost, pace } = currentPlan
  const income = round((s.active * s.price) / 212_000)
  const due = after(s.date, Math.ceil((100 - s.progress) / pace))
  const a = Math.ceil(peak)
  const offers: PledgeOffer[] = [
    { target: a, amount: Math.round((80 * s.trust) / 73) },
    { target: a + 3, amount: Math.round((240 * s.trust) / 73) },
  ]
  const val = potential(s)
  const dev = s.progress >= 100 ? 1.1 : 2.1
  return {
    board,
    rank,
    peak,
    leader: board[0]!.index,
    range: `${(val - dev).toFixed(1)} – ${(val + dev).toFixed(1)}`,
    ready: s.progress >= 80 && !s.over,
    cost,
    income,
    burn: round(cost - income),
    pace,
    due,
    plans,
    offers,
    upgrades: { gpu: 68, power: 35, arch: s.arch * 45, data: s.data * 30 },
  }
}

export const deal = (s: GameState): { amount: number; share: number } => ({
  amount: Math.round(120 + 1.8 * s.hype + 1.4 * s.trust + Math.min(s.valuation / 110, 280)),
  share: Math.max(3, Math.round(11 - s.trust * 0.06)),
})

const ok = (message: string): ActionResult => ({ ok: true, message })
const no = (message: string): ActionResult => ({ ok: false, message })

export function act(s: GameState, key: string, value?: string | number): ActionResult {
  if (s.over) return no('现金已耗尽，请重新开始')
  const q = info(s)
  if (key === 'plan') {
    const idx = Number(value)
    const targetPlan = q.plans[idx]
    if (targetPlan) {
      s.plan = idx
      return ok(`已切换至${targetPlan.name}`)
    }
  }
  if (key === 'price' && Number(value) >= 1 && Number(value) <= 30) {
    s.price = round(Number(value))
    return ok('新费率已生效')
  }
  if (key === 'upgrade' && typeof value === 'string') {
    const upgKey = value as UpgradeKey
    const cost = q.upgrades[upgKey]
    if (!Number.isFinite(cost)) return no('未知项目')
    if (upgKey === 'gpu' && s.gpu + 256 > s.power) return no('供电不足，请先扩容')
    if ((upgKey === 'arch' || upgKey === 'data') && s[upgKey] >= 5) return no('已达最高等级')
    if (s.cash <= cost) return no('请先在董事会融资，预留运营资金')
    s[upgKey] += upgKey === 'gpu' ? 256 : upgKey === 'power' ? 512 : 1
    const labels: Record<UpgradeKey, string> = {
      gpu: '显卡采购',
      power: '电力扩容',
      arch: '架构研发',
      data: '语料采购',
    }
    const name = labels[upgKey]
    log(s, name, -cost)
    note(s, '研发中心', `${name}完成。`)
    return ok(`${name}完成`)
  }
  if (key === 'pledge') {
    if (s.pledge) return no('本轮已发预告')
    const offer = q.offers.find((i) => i.target === Number(value))
    if (!offer) return no('预期已变动，请重新选择')
    s.pledge = offer.target
    s.hype = cap(s.hype + (Number(value) === q.offers[0]!.target ? 10 : 28))
    s.followers += 3500
    log(s, '预告融资', offer.amount)
    note(s, '融资到账', `${s.model} 承诺智能指数 ${s.pledge}，融资 ${funds(offer.amount)}。`)
    return ok(`资金已到账，承诺智能指数 ${s.pledge}`)
  }
  if (key === 'post' && String(value ?? '').trim()) {
    if (s.lastPost !== s.date) {
      s.lastPost = s.date
      s.hype = cap(s.hype + 7)
      s.followers += Math.round(7 * s.trust)
      return ok('动态已发布，热度 +7')
    }
    return ok('动态已发布，今日推广收益已达上限')
  }
  if (key === 'deal') {
    if (s.funded || s.shares <= 15) return no('本轮暂无新融资')
    const terms = deal(s)
    s.shares -= terms.share
    s.funded = true
    log(s, '董事会增资', terms.amount)
    note(s, '董事会', `签署投资协议，融资 ${funds(terms.amount)}，出让 ${terms.share}% 股权。`)
    return ok('融资已到账')
  }
  return no('操作不可用')
}

function addModel(s: GameState, name: string, org: string, score: number): void {
  s.competitors.unshift({ name, org, date: s.date, player: false, score })
  s.competitors = s.competitors.slice(0, 28)
}

export function day(s: GameState): void {
  if (s.over) return
  const q = info(s)
  const before = s.progress
  s.date = after(s.date, 1)
  s.day++
  s.event = ''
  const pause: string[] = []
  log(s, 'API 收入', q.income)
  log(s, '集群与运营', -q.cost)
  s.users = cap(s.users + q.plans[s.plan]!.good)
  s.active = Math.round(
    s.active *
      cap(
        1 + (s.users - 78) * 0.00065 + (8 - s.price) * 0.003 + (s.hype - 30) * 0.00013,
        0.89,
        1.065,
      ),
  )
  s.progress = cap(round(s.progress + q.pace))
  if (before === 100 && s.plan === 2) s.tuning = Math.min(2, s.tuning + 1)
  s.hype = cap(s.hype - 0.5)
  s.hype = Math.round(s.hype * 2) / 2
  const event = releases.find((i) => i.date === s.date)
  if (event) {
    note(s, event.name, event.score ? `${event.name} 上线 API，加入模拟总榜。` : event.news)
    if (event.score) addModel(s, event.name, 'OpenAI', event.score)
    if (event.name.startsWith('DeepSeek')) {
      if (s.plan !== 0) s.users = cap(s.users - 10)
      pause.push(
        s.plan === 0 ? '对手提速，服务优先保住了用户' : 'DeepSeek 提速不加价，满意度下降 10',
      )
    }
  }
  if (s.date >= s.next) {
    const k = s.future++
    const f = k % 5
    const j = Math.floor(k / 5)
    const schedule: readonly (readonly [string, string])[] = [
      ['OpenAI', `GPT-${(6.5 + j * 0.5).toFixed(1)}`],
      [
        'Anthropic',
        j % 3 === 2
          ? `Fable ${(5.3 + Math.floor(j / 3) * 0.2).toFixed(1)}`
          : `Opus ${(5.6 + j * 0.2).toFixed(1)}`,
      ],
      ['DeepSeek', `DeepSeek V${5 + j}`],
      ['Google', `Gemini ${5 + j}`],
      ['Moonshot', `Kimi K${4 + j}`],
    ]
    const [org, name] = schedule[f]!
    const v = round(Math.max(q.peak, s.base) + 0.4 + ((k * 71 + 3) % 16) * 0.1)
    addModel(s, name, org, v)
    note(s, `未来推演 · ${name}`, `${org} 发布 ${name}，模拟智能指数 ${v}。`)
    const intervals = [12, 10, 15, 11, 8] as const
    s.next = after(s.date, intervals[f]!)
  }
  const r = info(s).rank
  if (r > q.rank) pause.push(`${s.news[0]!.title} 上榜，你从第 ${q.rank} 降到第 ${r}`)
  if (before < 100 && s.progress === 100) pause.push(`${s.model} 训练完成，可以发布`)
  if (s.goal === s.date) {
    s.trust = cap(s.trust - 6)
    pause.push('董事会验收日，延期使信用下降 6')
    s.goal = after(s.date, 14)
  }
  if (s.cash <= 0) {
    s.over = true
    pause.unshift('现金耗尽，董事会终止运营')
  } else if (s.cash <= 2 * q.burn) {
    pause.unshift('现金不足两天，融资或减少支出')
  }
  if (s.day % 6 === 0 && !pause.length) {
    const chatter = [
      '竞品又重置额度了。用户正在问，你们的额度什么时候重置？',
      '一张跑分截图传遍了全网。热评问，为什么我的账号用不到这个模型？',
      '有人发帖说，你的对话模型已经能完美地解释为什么它做不到。',
    ]
    note(s, '开发者社区', chatter[((s.day / 6) % 3) | 0]!)
  }
  s.event = pause.join(' · ')
  snapshot(s)
}

export const expectation = (s: GameState, mode: ReleaseMode): number =>
  round(Math.max(s.pledge, info(s).peak + mode.expect))

export function publish(s: GameState, id: ReleaseMode['id']): PublishRecord | null {
  const m = modes.find((i) => i.id === id)
  const q = info(s)
  if (!m || !q.ready || s.cash <= m.cost) return null
  const score = potential(s)
  const target = expectation(s, m)
  const delta = round(score - target)
  const pre = s.pledge
  const audience = Math.round((s.followers * 1.7 + 16_000) * (1 + s.hype / 65)) * m.reach
  if (m.cost) log(s, m.name, -m.cost)
  const trust =
    delta < 0 ? -m.loss - (pre > score ? 6 : 0) : Math.min(19, Math.ceil(6 + delta * 2 + m.reach))
  s.currentPledge = pre
  s.sentiment = cap(Math.round((s.sentiment ?? 74) + delta * 4))
  const model = s.model
  s.current = model
  s.base = score
  s.currentDate = s.date
  s.seq++
  s.model = `CHAIR-${s.seq}`
  s.trust = cap(s.trust + trust)
  s.active += Math.floor(audience * (delta < 0 ? 0.006 : 0.075))
  s.followers += Math.round(audience * (delta < 0 ? 0.018 : 0.07))
  s.hype = cap(Math.round(s.hype * 0.4 + m.reach * 3))
  s.valuation = Math.round(s.valuation * (1 + trust * 0.009 + Math.log10(audience) * 0.01))
  const { rank, index, tied } = info(s).board.find((v) => v.player)!
  const title =
    tied && rank === 1
      ? '并列榜首。'
      : rank === 1
        ? delta < 0
          ? '全球第一，低于预期。'
          : '登顶。同行集体瘫坐。'
        : delta < 0
          ? '这次瘫坐的是你。'
          : delta === 0
            ? '兑现预期，继续追赶。'
            : '超出预期，继续追赶。'
  const res: PublishRecord = {
    date: s.date,
    model,
    score,
    intelligence: score,
    index,
    target,
    delta,
    pre,
    peak: q.peak,
    leader: q.leader,
    audience,
    trust,
    id,
    rank,
    tied,
    title,
  }
  s.results.unshift(res)
  s.results = s.results.slice(0, 40)
  s.pledge = 0
  s.progress = 0
  s.tuning = 0
  s.funded = false
  s.goal = after(s.date, 24)
  s.event = title
  if (id !== 'quiet') {
    companyPost(
      s,
      `${model} 今日上线。瘫坐指数 ${index.toFixed(1)}，模拟总榜第 ${rank}，智能指数 ${score.toFixed(1)}。\n\n${id === 'hall' ? '感谢来到旧金山现场的每一位朋友。' : 'API 已开放，欢迎来测。'} #模型榜`,
      audience,
      {
        pic: { model, rank, score: index.toFixed(1), intelligence: score.toFixed(1), night: true },
      },
    )
  }
  note(
    s,
    `${model} 发布`,
    `${m.name} · 瘫坐指数 ${index.toFixed(1)}，智能指数 ${score.toFixed(1)}，${title}`,
  )
  snapshot(s)
  return res
}
