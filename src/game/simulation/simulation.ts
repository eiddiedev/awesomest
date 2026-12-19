export interface HistoricalRelease {
  date: string
  name: string
  news: string
  score?: number
  source: string
}

export const releases: readonly HistoricalRelease[] = [
  {
    date: '2026-12-02',
    name: 'Gemini 4 Live',
    news: 'Google 发布 Gemini 4 Live 和 Live Translate，语音赛道提速。',
    source:
      'https://blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-4-live-gemini-4-live-translate/',
  },
  {
    date: '2026-12-11',
    name: 'GPT-6.3 Astra',
    news: 'GPT-6.3 Astra 上线 API，挤进榜单第二。',
    score: 64,
    source: 'https://help.openai.com/en/articles/9624314-model-release-notes',
  },
  {
    date: '2026-12-14',
    name: 'DeepSeek V4.1 Flash',
    news: 'DeepSeek V4.1-Flash-1214 提速不加价。用户催你缩短等待时间。',
    source: 'https://api-docs.deepseek.com/zh-cn/updates/',
  },
]

export const dateAt = (d: number): string =>
  new Date(Date.UTC(2026, 11, d)).toISOString().slice(0, 10)
export const pad = (n: number): string => String(n).padStart(2, '0')
export const days = ['日', '一', '二', '三', '四', '五', '六'] as const
export const week = (d: number): string => days[new Date(dateAt(d)).getUTCDay()] ?? '日'
export const historyEnd = '2026-12-14'

export interface SimPlan {
  name: string
  gpu: number
  pace: number
  cost: number
  good: number
  desc: string
}

export const plans: readonly SimPlan[] = [
  { name: '优先服务', gpu: 384, pace: 3, cost: 12, good: 2, desc: '缩短排队，稳住用户' },
  { name: '均衡训练', gpu: 640, pace: 5, cost: 22, good: 0, desc: '兼顾训练和在线推理' },
  { name: '冲刺训练', gpu: 896, pace: 8, cost: 38, good: -3, desc: '进度快，服务拥堵' },
]

export interface SimNewsEntry {
  day: number
  title: string
  news: string
  date?: string
  name?: string
  score?: number
  source?: string
}

export interface SimState {
  day: number
  plan: number
  tuning: number
  cash: number
  trust: number
  users: number
  progress: number
  pledge: number
  news: SimNewsEntry[]
  event: string
  published: number
  over: boolean
}

export const initial = (): SimState => ({
  day: 1,
  plan: 1,
  tuning: 0,
  cash: 360,
  trust: 72,
  users: 84,
  progress: 40,
  pledge: 0,
  news: [{ day: 1, title: '董事会', news: '给你 14 天。让 CHAIR-2 登顶，别把公司烧没了。' }],
  event: '',
  published: 0,
  over: false,
})

export interface SimBoardEntry {
  name: string
  score: number
  player?: boolean
}

export function board(s: SimState): SimBoardEntry[] {
  const list: SimBoardEntry[] = [
    { name: 'Fable 5.2', score: 64.8 },
    { name: 'Gemini 4 Neon', score: 61.5 },
    { name: 'Opus 5.5', score: 59.1 },
  ]
  for (const entry of releases) {
    if (entry.score && entry.date <= dateAt(s.day)) {
      list.push({ name: entry.name, score: entry.score })
    }
  }
  list.push({ name: s.published ? 'CHAIR-2' : 'CHAIR-1', player: true, score: s.published || 63.2 })
  return list.sort((a, b) => b.score - a.score)
}

export const rank = (s: SimState): number => board(s).findIndex((i) => i.player) + 1
export const due = (s: SimState): number =>
  s.day + Math.ceil((100 - s.progress) / plans[s.plan]!.pace)
export const cap = (n: number): number => Math.min(100, Math.max(0, n))
export const score = (s: SimState): number =>
  Math.round((55 + s.progress * 0.11 + s.tuning) * 10) / 10
export const ready = (s: SimState): boolean => s.progress >= 80
export const range = (s: SimState): string =>
  `${(score(s) - 2).toFixed(1)} – ${(score(s) + 2).toFixed(1)}`

export const post = (s: SimState, pledge: number): void => {
  if (s.pledge || s.over || ![65, 68].includes(pledge)) return
  s.pledge = pledge
  const amount = pledge === 65 ? 80 : 240
  s.cash += amount
  s.news.unshift({
    day: s.day,
    title: '折叠智能 · 置顶',
    news: `这次至少 ${pledge} 分。融资到账 ${amount} 万。`,
  })
}

export function step(s: SimState): void {
  if (s.over || s.day >= 15 || s.published) return
  s.event = ''
  const prevRank = rank(s)
  const before = s.progress
  const p = plans[s.plan]!
  if (before === 100 && s.plan === 2) s.tuning = Math.min(2, s.tuning + 1)
  s.day++
  s.cash -= p.cost
  s.progress = cap(before + p.pace)
  s.users = cap(s.users + p.good)
  const items = releases.filter((i) => i.date === dateAt(s.day))
  const reasons: string[] = []
  for (const item of items) {
    s.news.unshift({ ...item, day: s.day, title: item.name })
    if (item.score && rank(s) > prevRank) {
      reasons.push(`新模型入榜，你的名次从第 ${prevRank} 降至第 ${rank(s)}`)
    }
    if (item.date === '2026-12-14') {
      if (s.plan !== 0) s.users = cap(s.users - 10)
      reasons.push(
        s.plan === 0 ? '推理资源充足，扛住了对手的提速' : '对手提速不加价，用户满意度下降 10',
      )
    }
  }
  if (before < 100 && s.progress === 100) reasons.push('CHAIR-2 训练完成')
  if (s.cash <= 0) {
    s.over = true
    reasons.push('现金耗尽，公司清算')
  } else if (s.day === 15) {
    reasons.push('董事会验收，今天必须发布')
  } else if (s.cash <= p.cost) {
    reasons.unshift('现金只够一天，继续将破产')
  }
  s.event = reasons.join(' · ')
}

export interface SimPublishResult {
  score: number
  rank: number
  delta: number
  loss: boolean
}

export function publish(s: SimState): SimPublishResult | undefined {
  if (!ready(s) || s.over || s.published) return
  s.published = score(s)
  s.over = true
  const delta = s.published - (s.pledge || 64.8)
  s.trust = cap(s.trust + (delta >= 0 ? 12 : -20))
  return { score: s.published, rank: rank(s), delta: Math.round(delta * 10) / 10, loss: delta < 0 }
}
