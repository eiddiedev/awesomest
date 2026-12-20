import type { ModelTier } from './training'

export type { ModelTier }

export type CustomerSegmentId = 'budget' | 'standard' | 'frontier'
export type LoadStatusId = 'healthy' | 'tight' | 'mild' | 'severe' | 'collapse'

export interface ModelTierSpec {
  tier: ModelTier
  label: string
  shortLabel: string
  /** Base GW occupied per 1 Billion tokens/day served via official API. */
  inferenceGwPerBToken: number
  /** Upper bound share of potential open-weight demand converted to community self-hosting. */
  selfHostCap: number
  /** Implied third-party self-hosting/cloud price ($ / M tokens) for open-weight models. */
  impliedHostPrice: number
  /** Default official API price ($ / M tokens) on release. */
  defaultPricePerM: number
  /** Reference floor price ($ / M tokens) for rival models. */
  rivalFloorPrice: number
}

export const MODEL_TIER_SPECS: Readonly<Record<ModelTier, ModelTierSpec>> = {
  small: {
    tier: 'small',
    label: '轻量 · 7B',
    shortLabel: '轻量',
    inferenceGwPerBToken: 0.06,
    selfHostCap: 0.45,
    impliedHostPrice: 1.5,
    defaultPricePerM: 1.5,
    rivalFloorPrice: 0.3,
  },
  medium: {
    tier: 'medium',
    label: '主力 · 70B+',
    shortLabel: '主力',
    inferenceGwPerBToken: 0.17,
    selfHostCap: 0.28,
    impliedHostPrice: 4.5,
    defaultPricePerM: 6,
    rivalFloorPrice: 1.5,
  },
  flagship: {
    tier: 'flagship',
    label: '旗舰 · 万亿级',
    shortLabel: '旗舰',
    inferenceGwPerBToken: 0.39,
    selfHostCap: 0.16,
    impliedHostPrice: 11.0,
    defaultPricePerM: 14,
    rivalFloorPrice: 3.5,
  },
}

export const MARKET_START_DATE = '2025-06-20'
export const BASE_DAILY_TOKENS_B = 15
export const BASE_DAILY_GROWTH_RATE = 4.5 ** (1 / 548) - 1
/** Daily fixed datacenter maintenance bill per total owned GW ($1.6M / GW / day). */
export const GW_DAILY_OPEX = 1_600_000
export const PRICE_MIN = 0
export const PRICE_MAX = 30
export const PRICE_STEP = 0.5
export const PRICE_WAR_COOLDOWN_DAYS = 45

export interface PlayerModel {
  id: string
  name: string
  tier: ModelTier
  score: number
  inferenceGwPerBToken: number
  releaseMode: 'open' | 'closed'
  pricePerM: number
  online: boolean
  releasedDate: string
}

export interface CompetitorModel {
  id: string
  name: string
  tier: ModelTier
  score: number
  pricePerM: number
  floorPrice: number
}

export interface MarketCompetitor {
  id: 'closeai' | 'gemini' | 'antihuman' | 'others'
  name: string
  alias: string
  color: string
  flagship: string
  score: number
  pricePerM: number
  sentiment: number
  share: number
  dailyDelta: number
  aggression: 'high' | 'medium' | 'low' | 'none'
  priceWarCooldown: number
  pressureDays: number
  models: CompetitorModel[]
}

export interface CustomerSegmentMeta {
  id: CustomerSegmentId
  name: string
  shortName: string
  desc: string
  baseWeight: number
  refPrice: number
}

export const customerSegments: readonly CustomerSegmentMeta[] = [
  {
    id: 'budget',
    name: '高频走量层',
    shortName: '高频走量',
    desc: '客服/摘要/批处理/轻 Agent · 极度价格敏感，性能够用即止',
    baseWeight: 0.5,
    refPrice: 1.4,
  },
  {
    id: 'standard',
    name: '主力商用层',
    shortName: '主力商用',
    desc: '日常办公/通用编程/SaaS 集成 · 追求综合性价比与稳定口碑',
    baseWeight: 0.35,
    refPrice: 4.5,
  },
  {
    id: 'frontier',
    name: '前沿旗舰层',
    shortName: '前沿旗舰',
    desc: '复杂科研/架构编程/核心决策 · 赢家通吃极强，愿付高溢价',
    baseWeight: 0.15,
    refPrice: 10.5,
  },
]

export interface MarketWave {
  id: string
  date: string
  label: string
  headline: string
  multipliers: Readonly<Record<CustomerSegmentId, number>>
}

export const marketWaves: readonly MarketWave[] = [
  {
    id: 'cot_boom',
    date: '2025-09-01',
    label: 'CoT 长思考浪潮',
    headline: '行业浪潮：推理长思考 (CoT) 全面普及，主力商用与前沿旗舰层 Token 消耗 +35%',
    multipliers: { budget: 1.0, standard: 1.35, frontier: 1.35 },
  },
  {
    id: 'open_edge_boom',
    date: '2026-01-01',
    label: '开源端侧爆发',
    headline: '行业浪潮：开源与端侧生态大爆发，高频走量层 Token 消耗 +45%',
    multipliers: { budget: 1.45, standard: 1.05, frontier: 1.0 },
  },
  {
    id: 'coding_agent_wave',
    date: '2026-05-01',
    label: 'Coding & Agent 浪潮',
    headline: '行业浪潮：全自动 Coding & Agent 爆发，主力与前沿层 Token 消耗暴涨 +60%',
    multipliers: { budget: 1.2, standard: 1.6, frontier: 1.6 },
  },
  {
    id: 'enterprise_multi_agent',
    date: '2026-09-01',
    label: '企业多智能体落地',
    headline: '行业浪潮：企业级多智能体编排全面落地，全球全层 Token 需求再涨 +40%',
    multipliers: { budget: 1.4, standard: 1.4, frontier: 1.4 },
  },
]

export interface MarketMilestone {
  id: string
  date: string
  competitorId: MarketCompetitor['id']
  headline: string
  targetTier?: 'small' | 'flagship'
  modelName?: string
  score?: number
  pricePerM?: number
  sentiment?: number
}

export const marketMilestones: readonly MarketMilestone[] = [
  {
    id: 'gemini_25_ultra',
    date: '2025-08-05',
    competitorId: 'gemini',
    targetTier: 'flagship',
    headline: '双子座发布 Gemini 2.5 Ultra 并将单价降至 $4/M，引发性价比狂潮',
    modelName: 'Gemini 2.5 Ultra',
    score: 89,
    pricePerM: 4,
    sentiment: 78,
  },
  {
    id: 'antihuman_claude_45',
    date: '2025-10-10',
    competitorId: 'antihuman',
    targetTier: 'flagship',
    headline: 'AntiHuman 发布 Claude 4.5 Opus，代码与推理口碑横扫开发者社区',
    modelName: 'Claude 4.5 Opus',
    score: 92,
    sentiment: 88,
  },
  {
    id: 'closeai_gpt5',
    date: '2025-12-01',
    competitorId: 'closeai',
    targetTier: 'flagship',
    headline: 'CloseAI 祭出 GPT-5 重夺性能榜首，但 $18/M 高价引发社区争议',
    modelName: 'GPT-5',
    score: 95,
    pricePerM: 18,
    sentiment: 66,
  },
  {
    id: 'closeai_gpt5_mini',
    date: '2026-01-20',
    competitorId: 'closeai',
    targetTier: 'small',
    headline: 'CloseAI 跟进推出 GPT-5 Mini（84分 · $1.0/M），抢夺高频走量市场',
    modelName: 'GPT-5 Mini',
    score: 84,
    pricePerM: 1.0,
  },
  {
    id: 'gemini_30_price_war',
    date: '2026-03-01',
    competitorId: 'gemini',
    targetTier: 'flagship',
    headline: '双子座推出 Gemini 3.0 Pro 并掀起 $3.5/M 行业价格战',
    modelName: 'Gemini 3.0 Pro',
    score: 94,
    pricePerM: 3.5,
    sentiment: 82,
  },
  {
    id: 'gemini_30_flash',
    date: '2026-03-10',
    competitorId: 'gemini',
    targetTier: 'small',
    headline: '双子座同步上线 Gemini 3.0 Flash（85分 · $0.5/M），走量市场硝烟弥漫',
    modelName: 'Gemini 3.0 Flash',
    score: 85,
    pricePerM: 0.5,
  },
  {
    id: 'antihuman_claude_5',
    date: '2026-06-15',
    competitorId: 'antihuman',
    targetTier: 'flagship',
    headline: 'AntiHuman 推出 Claude 5 Agent 套件，稳固高端企业与极客口碑',
    modelName: 'Claude 5 Agent',
    score: 96,
    pricePerM: 14,
    sentiment: 86,
  },
  {
    id: 'closeai_gpt55_defense',
    date: '2026-09-10',
    competitorId: 'closeai',
    targetTier: 'flagship',
    headline: 'CloseAI 发布 GPT-5.5 并降价至 $10/M，全力死守全球第一宝座',
    modelName: 'GPT-5.5',
    score: 98,
    pricePerM: 10,
    sentiment: 78,
  },
]

export interface MarketFeedItem {
  date: string
  headline: string
}

export interface MarketBuzzword {
  id: string
  label: string
  positive: boolean
  daysLeft: number
  sentimentPerDay: number
}

export interface SentimentTierInfo {
  id: 'sanctuary' | 'solid' | 'controversial' | 'mocked'
  label: string
  hireMult: number
  hireNote: string
}

export function getSentimentTier(sentiment: number): SentimentTierInfo {
  if (sentiment >= 80) {
    return { id: 'sanctuary', label: '社区圣地', hireMult: 0.8, hireNote: '招聘 -20%' }
  }
  if (sentiment >= 55) {
    return { id: 'solid', label: '口碑稳健', hireMult: 1, hireNote: '正常薪资' }
  }
  if (sentiment >= 35) {
    return { id: 'controversial', label: '争议缠身', hireMult: 1.2, hireNote: '招聘 +20%' }
  }
  return { id: 'mocked', label: '全网群嘲', hireMult: 1.45, hireNote: '招聘 +45%' }
}

export interface LoadStatusInfo {
  id: LoadStatusId
  label: string
  tone: 'green' | 'yellow' | 'orange' | 'red' | 'crimson'
  sentimentPerDay: number
  buzzLabel: string | null
  note: string
}

export function getLoadStatus(
  loadRatio: number,
  availableInfGw: number,
  requiredInfGw: number,
): LoadStatusInfo {
  if (requiredInfGw > 0 && availableInfGw <= 0) {
    return {
      id: 'collapse',
      label: '严重崩服',
      tone: 'crimson',
      sentimentPerDay: -2.2,
      buzzLabel: '服务器崩盘 / 群嘲',
      note: '可用推理算力归零，全站 429 瘫痪',
    }
  }
  if (loadRatio <= 0.85) {
    return {
      id: 'healthy',
      label: '流畅健康',
      tone: 'green',
      sentimentPerDay: 0.05,
      buzzLabel: null,
      note: '毫秒级响应，口碑稳步提升',
    }
  }
  if (loadRatio <= 1) {
    return {
      id: 'tight',
      label: '算力紧绷',
      tone: 'yellow',
      sentimentPerDay: 0,
      buzzLabel: null,
      note: '接近上限，高峰期轻微排队',
    }
  }
  if (loadRatio <= 1.3) {
    return {
      id: 'mild',
      label: '轻度过载',
      tone: 'orange',
      sentimentPerDay: -0.4,
      buzzLabel: '接口排队变慢',
      note: '响应变慢，已开始按比例限流丢单',
    }
  }
  if (loadRatio <= 1.8) {
    return {
      id: 'severe',
      label: '中度过载',
      tone: 'red',
      sentimentPerDay: -1.1,
      buzzLabel: '服务器繁忙报错',
      note: '频繁 429 报错，大量营收与市占流失',
    }
  }
  return {
    id: 'collapse',
    label: '严重崩服',
    tone: 'crimson',
    sentimentPerDay: -2.2,
    buzzLabel: '服务器崩盘 / 群嘲',
    note: '全站瘫痪，社区口碑正在雪崩',
  }
}

export interface MarketModelSnapshot {
  modelId: string
  name: string
  tier: ModelTier
  releaseMode: 'open' | 'closed'
  online: boolean
  pricePerM: number
  apiDemandB: number
  servedApiTokensB: number
  droppedApiTokensB: number
  selfHostTokensB: number
  totalShareTokensB: number
  requiredGw: number
  dailyRevenue: number
  segmentDemandB: Record<CustomerSegmentId, number>
}

export interface MarketSegmentSnapshot {
  id: CustomerSegmentId
  name: string
  totalDemandB: number
  waveMultiplier: number
  jevonsMultiplier: number
  avgPrice: number
  playerTokensB: number
  playerShare: number
  competitorShares: Record<MarketCompetitor['id'], number>
}

export interface MarketSnapshot {
  date: string
  baseGrowthMultiplier: number
  activeWaves: { id: string; label: string }[]
  jevonsMultiplier: number
  totalDemandB: number
  totalServedB: number
  topScore: number
  availableInferenceGw: number
  requiredInferenceGw: number
  effectiveInferenceGw: number
  loadRatio: number
  fulfillmentRatio: number
  loadStatus: LoadStatusInfo
  freePricingActive: boolean
  playerShare: number
  competitorShares: Record<MarketCompetitor['id'], number>
  dailyApiRevenue: number
  datacenterOpex: number
  dailyMarketNet: number
  models: MarketModelSnapshot[]
  segments: Record<CustomerSegmentId, MarketSegmentSnapshot>
}

export interface MarketState {
  sentiment: number
  playerDailyDelta: number
  dailyApiRevenue: number
  dailyOpex: number
  competitors: MarketCompetitor[]
  triggeredMilestones: string[]
  triggeredWaves: string[]
  buzzwords: MarketBuzzword[]
  feed: MarketFeedItem[]
  snapshot: MarketSnapshot | null
}

export function createInitialPlayerModels(
  company: string,
  date = MARKET_START_DATE,
): PlayerModel[] {
  return [
    {
      id: 'model-v1-mini',
      name: `${company} v1-Mini`,
      tier: 'small',
      score: 58,
      inferenceGwPerBToken: MODEL_TIER_SPECS.small.inferenceGwPerBToken,
      releaseMode: 'closed',
      pricePerM: MODEL_TIER_SPECS.small.defaultPricePerM,
      online: true,
      releasedDate: date,
    },
    {
      id: 'model-v1',
      name: `${company} v1`,
      tier: 'medium',
      score: 64,
      inferenceGwPerBToken: MODEL_TIER_SPECS.medium.inferenceGwPerBToken,
      releaseMode: 'closed',
      pricePerM: MODEL_TIER_SPECS.medium.defaultPricePerM,
      online: true,
      releasedDate: date,
    },
  ]
}

export function createInitialMarket(): MarketState {
  return {
    sentiment: 64,
    playerDailyDelta: 0,
    dailyApiRevenue: 0,
    dailyOpex: 0,
    competitors: [
      {
        id: 'closeai',
        name: 'CloseAI',
        alias: '全能霸主',
        color: '#e05c5c',
        flagship: 'GPT-4.5o',
        score: 90,
        pricePerM: 12,
        sentiment: 72,
        share: 34,
        dailyDelta: 0,
        aggression: 'medium',
        priceWarCooldown: 0,
        pressureDays: 0,
        models: [
          {
            id: 'closeai-small',
            name: 'GPT-4.5 Mini',
            tier: 'small',
            score: 80,
            pricePerM: 1.5,
            floorPrice: 0.4,
          },
          {
            id: 'closeai-flagship',
            name: 'GPT-4.5o',
            tier: 'flagship',
            score: 90,
            pricePerM: 12,
            floorPrice: 5.0,
          },
        ],
      },
      {
        id: 'gemini',
        name: '双子座',
        alias: '基建狂魔',
        color: '#5598e6',
        flagship: 'Gemini 2.5 Pro',
        score: 86,
        pricePerM: 5,
        sentiment: 71,
        share: 25,
        dailyDelta: 0,
        aggression: 'high',
        priceWarCooldown: 0,
        pressureDays: 0,
        models: [
          {
            id: 'gemini-small',
            name: 'Gemini 2.5 Flash',
            tier: 'small',
            score: 79,
            pricePerM: 0.8,
            floorPrice: 0.3,
          },
          {
            id: 'gemini-flagship',
            name: 'Gemini 2.5 Pro',
            tier: 'flagship',
            score: 86,
            pricePerM: 5,
            floorPrice: 3.0,
          },
        ],
      },
      {
        id: 'antihuman',
        name: 'AntiHuman',
        alias: '企业高口碑',
        color: '#d49758',
        flagship: 'Claude 4 Sonnet',
        score: 88,
        pricePerM: 15,
        sentiment: 82,
        share: 21,
        dailyDelta: 0,
        aggression: 'low',
        priceWarCooldown: 0,
        pressureDays: 0,
        models: [
          {
            id: 'antihuman-small',
            name: 'Claude 4 Haiku',
            tier: 'small',
            score: 78,
            pricePerM: 2.0,
            floorPrice: 0.8,
          },
          {
            id: 'antihuman-flagship',
            name: 'Claude 4 Sonnet',
            tier: 'flagship',
            score: 88,
            pricePerM: 15,
            floorPrice: 6.0,
          },
        ],
      },
      {
        id: 'others',
        name: '其他厂商',
        alias: '开源生态长尾',
        color: '#6b7785',
        flagship: '开源生态集群',
        score: 76,
        pricePerM: 1.2,
        sentiment: 65,
        share: 14,
        dailyDelta: 0,
        aggression: 'none',
        priceWarCooldown: 0,
        pressureDays: 0,
        models: [
          {
            id: 'others-cluster',
            name: '开源生态集群',
            tier: 'small',
            score: 76,
            pricePerM: 1.2,
            floorPrice: 0.5,
          },
        ],
      },
    ],
    triggeredMilestones: [],
    triggeredWaves: [],
    buzzwords: [],
    feed: [
      {
        date: MARKET_START_DATE,
        headline: 'CloseAI、双子座、AntiHuman 三强鼎立，新一轮全球 Token 市占争夺战打响',
      },
    ],
    snapshot: null,
  }
}

const round1 = (n: number) => Math.round(n * 10) / 10
const round2 = (n: number) => Math.round(n * 100) / 100
const round3 = (n: number) => Math.round(n * 1000) / 1000
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n))

export function addMarketBuzzword(market: MarketState, buzz: MarketBuzzword): void {
  const existing = market.buzzwords.find((b) => b.id === buzz.id)
  if (existing) {
    existing.daysLeft = Math.max(existing.daysLeft, buzz.daysLeft)
    existing.sentimentPerDay = buzz.sentimentPerDay
    existing.label = buzz.label
    return
  }
  market.buzzwords.unshift({ ...buzz })
  if (market.buzzwords.length > 4) market.buzzwords.length = 4
}

export function clampModelPrice(pricePerM: number): number {
  const snapped = Math.round(pricePerM / PRICE_STEP) * PRICE_STEP
  return clamp(round1(snapped), PRICE_MIN, PRICE_MAX)
}

function segmentPerfFactor(score: number, topScore: number, segment: CustomerSegmentId): number {
  if (segment === 'budget') {
    // Low sensitivity: saturates quickly once past basic usability (~62)
    return 0.18 + 1.02 / (1 + Math.exp(-(score - 62) / 6.5))
  }
  if (segment === 'standard') {
    // Balanced sensitivity with mild decay if far behind frontier
    const base = (Math.max(35, score) / 70) ** 2.2
    const lag = Math.max(0, topScore - score - 22)
    return base * Math.exp(-lag * 0.04)
  }
  // Frontier: winner-take-all exponential decay by gap from global #1 score
  const gap = Math.max(0, topScore - score)
  return Math.exp(-gap * 0.22)
}

function segmentPriceFactor(pricePerM: number, segment: CustomerSegmentId): number {
  const p = Math.max(0, pricePerM)
  if (segment === 'budget') {
    return 1 / (1 + p / 1.4) ** 2.15
  }
  if (segment === 'standard') {
    return 1 / (1 + p / 5.5) ** 1.45
  }
  return 1 / (1 + p / 16) ** 0.72
}

function sentimentFactor(sentiment: number): number {
  return 0.55 + (clamp(sentiment, 10, 99) / 100) * 0.8
}

function segmentAttractiveness(
  score: number,
  topScore: number,
  pricePerM: number,
  sentiment: number,
  segment: CustomerSegmentId,
  weight = 1,
): number {
  return (
    segmentPerfFactor(score, topScore, segment) *
    segmentPriceFactor(pricePerM, segment) *
    sentimentFactor(sentiment) *
    weight
  )
}

function daysSinceStart(date: string): number {
  return Math.max(0, Math.round((Date.parse(date) - Date.parse(MARKET_START_DATE)) / 86_400_000))
}

function syncCompetitorSummary(comp: MarketCompetitor): void {
  if (comp.models.length === 0) return
  const flagship =
    comp.models.find((m) => m.tier === 'flagship') ??
    comp.models.reduce((best, m) => (m.score > best.score ? m : best), comp.models[0]!)
  comp.flagship = flagship.name
  comp.score = flagship.score
  comp.pricePerM = flagship.pricePerM
}

export interface EvaluateMarketParams {
  date: string
  models: readonly PlayerModel[]
  competitors: readonly MarketCompetitor[]
  playerSentiment: number
  totalComputeGw: number
  reservedComputeGw: number
  inferenceDiscount: number
  openShareMod: number
  closedCashMod: number
}

/**
 * Pure real-time market evaluator shared by daily ticks and live slider previews.
 * Never mutates inputs.
 */
export function evaluateMarketSnapshot(params: EvaluateMarketParams): MarketSnapshot {
  const {
    date,
    models,
    competitors,
    playerSentiment,
    totalComputeGw,
    reservedComputeGw,
    inferenceDiscount,
    openShareMod,
    closedCashMod,
  } = params

  const availableInferenceGw = Math.max(0, round3(totalComputeGw - reservedComputeGw))
  const discountMult = Math.max(0.4, 1 - clamp(inferenceDiscount, 0, 0.6))
  const openBonus = clamp(1 + openShareMod, 0.4, 2.0)
  const closedRevMult = Math.max(0.3, 1 + closedCashMod)

  // 1. Base global Token growth + active industry waves
  const elapsed = daysSinceStart(date)
  const baseGrowthMultiplier = round2((1 + BASE_DAILY_GROWTH_RATE) ** elapsed)
  const activeWaves: { id: string; label: string }[] = []
  const waveMults: Record<CustomerSegmentId, number> = {
    budget: 1,
    standard: 1,
    frontier: 1,
  }
  for (const w of marketWaves) {
    if (date >= w.date) {
      activeWaves.push({ id: w.id, label: w.label })
      waveMults.budget *= w.multipliers.budget
      waveMults.standard *= w.multipliers.standard
      waveMults.frontier *= w.multipliers.frontier
    }
  }

  // 2. Determine global frontier top score across active player models and rivals
  const playerScores = models.map((m) => m.score)
  const rivalScores = competitors.flatMap((c) => c.models.map((m) => m.score))
  const topScore = Math.max(60, ...playerScores, ...rivalScores)

  // 3. Per-segment attractiveness, Jevons expansion, and raw demand distribution
  const modelMap = new Map<string, MarketModelSnapshot>()
  for (const m of models) {
    modelMap.set(m.id, {
      modelId: m.id,
      name: m.name,
      tier: m.tier,
      releaseMode: m.releaseMode,
      online: m.online,
      pricePerM: m.pricePerM,
      apiDemandB: 0,
      servedApiTokensB: 0,
      droppedApiTokensB: 0,
      selfHostTokensB: 0,
      totalShareTokensB: 0,
      requiredGw: 0,
      dailyRevenue: 0,
      segmentDemandB: { budget: 0, standard: 0, frontier: 0 },
    })
  }

  const compApiTokensB: Record<MarketCompetitor['id'], number> = {
    closeai: 0,
    gemini: 0,
    antihuman: 0,
    others: 0,
  }
  const compSegmentTokensB: Record<CustomerSegmentId, Record<MarketCompetitor['id'], number>> = {
    budget: { closeai: 0, gemini: 0, antihuman: 0, others: 0 },
    standard: { closeai: 0, gemini: 0, antihuman: 0, others: 0 },
    frontier: { closeai: 0, gemini: 0, antihuman: 0, others: 0 },
  }

  const segmentSnapshots = {} as Record<CustomerSegmentId, MarketSegmentSnapshot>
  let totalWithoutJevonsB = 0
  let totalDemandB = 0

  for (const seg of customerSegments) {
    const segId = seg.id
    const baseSegB = BASE_DAILY_TOKENS_B * baseGrowthMultiplier * seg.baseWeight * waveMults[segId]
    totalWithoutJevonsB += baseSegB

    interface Entry {
      kind: 'player_api' | 'player_selfhost' | 'rival'
      ownerId: string
      price: number
      attr: number
      modelRef?: PlayerModel
      compId?: MarketCompetitor['id']
    }
    const entries: Entry[] = []

    // Competitor models
    for (const comp of competitors) {
      const longTailWeight = comp.id === 'others' ? 0.8 : 1
      for (const cm of comp.models) {
        const attr = segmentAttractiveness(
          cm.score,
          topScore,
          cm.pricePerM,
          comp.sentiment,
          segId,
          longTailWeight,
        )
        entries.push({
          kind: 'rival',
          ownerId: comp.id,
          price: cm.pricePerM,
          attr,
          compId: comp.id,
        })
      }
    }

    // Player models (dual-track for open weights: official API + community self-hosting)
    for (const pm of models) {
      const spec = MODEL_TIER_SPECS[pm.tier]
      if (pm.online) {
        let capture = 1
        if (pm.releaseMode === 'open') {
          const overRatio =
            Math.max(0, pm.pricePerM - spec.impliedHostPrice * 1.1) / (spec.impliedHostPrice * 1.6)
          capture = 1 / (1 + overRatio ** 1.6)
        }
        const apiAttr = segmentAttractiveness(
          pm.score,
          topScore,
          pm.pricePerM,
          playerSentiment,
          segId,
          capture,
        )
        entries.push({
          kind: 'player_api',
          ownerId: pm.id,
          price: pm.pricePerM,
          attr: apiAttr,
          modelRef: pm,
        })
      }
      if (pm.releaseMode === 'open') {
        const eraDecay = Math.exp(-Math.max(0, topScore - pm.score) * 0.08)
        const selfHostWeight = spec.selfHostCap * openBonus * eraDecay
        const hostAttr = segmentAttractiveness(
          pm.score,
          topScore,
          spec.impliedHostPrice,
          playerSentiment,
          segId,
          selfHostWeight,
        )
        entries.push({
          kind: 'player_selfhost',
          ownerId: pm.id,
          price: spec.impliedHostPrice,
          attr: hostAttr,
          modelRef: pm,
        })
      }
    }

    const totalAttr = Math.max(
      1e-6,
      entries.reduce((sum, e) => sum + e.attr, 0),
    )
    const avgPrice = entries.reduce((sum, e) => sum + e.price * (e.attr / totalAttr), 0)

    // Jevons paradox: lower weighted average price expands total segment Token demand (cap 1.45x)
    const priceDropRatio =
      seg.refPrice > 0 ? clamp((seg.refPrice - avgPrice) / seg.refPrice, 0, 1) : 0
    const jevonsMult = clamp(1 + priceDropRatio * 0.55, 1, 1.45)
    const segDemandB = baseSegB * jevonsMult
    totalDemandB += segDemandB

    for (const e of entries) {
      const tokensB = segDemandB * (e.attr / totalAttr)
      if (e.kind === 'rival' && e.compId) {
        compApiTokensB[e.compId] += tokensB
        compSegmentTokensB[segId][e.compId] += tokensB
      } else if (e.kind === 'player_api' && e.modelRef) {
        const snap = modelMap.get(e.modelRef.id)!
        snap.apiDemandB += tokensB
        snap.segmentDemandB[segId] += tokensB
      } else if (e.kind === 'player_selfhost' && e.modelRef) {
        const snap = modelMap.get(e.modelRef.id)!
        snap.selfHostTokensB += tokensB
        snap.segmentDemandB[segId] += tokensB
      }
    }

    segmentSnapshots[segId] = {
      id: segId,
      name: seg.name,
      totalDemandB: round2(segDemandB),
      waveMultiplier: round2(waveMults[segId]),
      jevonsMultiplier: round2(jevonsMult),
      avgPrice: round2(avgPrice),
      playerTokensB: 0,
      playerShare: 0,
      competitorShares: { closeai: 0, gemini: 0, antihuman: 0, others: 0 },
    }
  }

  // 4. Compute required inference GW & hard-cap proportional throttling
  let requiredInferenceGw = 0
  let freePricingActive = false
  for (const pm of models) {
    const snap = modelMap.get(pm.id)!
    if (pm.online && pm.pricePerM <= 0) freePricingActive = true
    snap.requiredGw = pm.online ? snap.apiDemandB * pm.inferenceGwPerBToken * discountMult : 0
    requiredInferenceGw += snap.requiredGw
  }

  const loadRatio =
    availableInferenceGw > 0
      ? requiredInferenceGw / availableInferenceGw
      : requiredInferenceGw > 0
        ? 9.99
        : 0
  const fulfillmentRatio = loadRatio <= 1 ? 1 : availableInferenceGw <= 0 ? 0 : 1 / loadRatio
  const effectiveInferenceGw = Math.min(requiredInferenceGw, availableInferenceGw)
  const loadStatus = getLoadStatus(loadRatio, availableInferenceGw, requiredInferenceGw)

  // 5. Apply throttling, compute served Tokens, revenue, and market shares
  let dailyApiRevenue = 0
  let totalPlayerShareTokensB = 0
  const playerSegTokensB: Record<CustomerSegmentId, number> = {
    budget: 0,
    standard: 0,
    frontier: 0,
  }

  const modelSnapshots: MarketModelSnapshot[] = []
  for (const pm of models) {
    const snap = modelMap.get(pm.id)!
    snap.servedApiTokensB = snap.apiDemandB * fulfillmentRatio
    snap.droppedApiTokensB = Math.max(0, snap.apiDemandB - snap.servedApiTokensB)
    snap.totalShareTokensB = snap.servedApiTokensB + snap.selfHostTokensB

    // 1 B tokens * $1/M = $1,000 * 1000 = $1,000,000
    const modeRevMult = pm.releaseMode === 'closed' ? closedRevMult : 1
    snap.dailyRevenue =
      pm.online && pm.pricePerM > 0
        ? Math.round(snap.servedApiTokensB * pm.pricePerM * 1_000 * modeRevMult)
        : 0

    dailyApiRevenue += snap.dailyRevenue
    totalPlayerShareTokensB += snap.totalShareTokensB

    // Allocate served + self-hosted tokens proportionally back to segment summaries
    const rawTotal = snap.apiDemandB + snap.selfHostTokensB
    const effectiveRatio = rawTotal > 0 ? snap.totalShareTokensB / rawTotal : 0
    playerSegTokensB.budget += snap.segmentDemandB.budget * effectiveRatio
    playerSegTokensB.standard += snap.segmentDemandB.standard * effectiveRatio
    playerSegTokensB.frontier += snap.segmentDemandB.frontier * effectiveRatio

    modelSnapshots.push({
      ...snap,
      apiDemandB: round3(snap.apiDemandB),
      servedApiTokensB: round3(snap.servedApiTokensB),
      droppedApiTokensB: round3(snap.droppedApiTokensB),
      selfHostTokensB: round3(snap.selfHostTokensB),
      totalShareTokensB: round3(snap.totalShareTokensB),
      requiredGw: round3(snap.requiredGw),
      segmentDemandB: {
        budget: round3(snap.segmentDemandB.budget),
        standard: round3(snap.segmentDemandB.standard),
        frontier: round3(snap.segmentDemandB.frontier),
      },
    })
  }

  const totalCompTokensB =
    compApiTokensB.closeai +
    compApiTokensB.gemini +
    compApiTokensB.antihuman +
    compApiTokensB.others
  const totalServedB = Math.max(1e-6, totalPlayerShareTokensB + totalCompTokensB)

  const playerShare = round1(clamp((totalPlayerShareTokensB / totalServedB) * 100, 0, 100))
  const compIds: MarketCompetitor['id'][] = ['closeai', 'gemini', 'antihuman', 'others']
  const competitorShares: Record<MarketCompetitor['id'], number> = {
    closeai: 0,
    gemini: 0,
    antihuman: 0,
    others: 0,
  }
  let remaining = round1(100 - playerShare)
  for (let i = 0; i < compIds.length; i++) {
    const cid = compIds[i]!
    const share =
      i === compIds.length - 1
        ? Math.max(0, round1(remaining))
        : round1((compApiTokensB[cid] / totalServedB) * 100)
    competitorShares[cid] = share
    remaining = round1(remaining - share)
  }

  // Segment-level shares after throttling
  for (const seg of customerSegments) {
    const segId = seg.id
    const pTok = playerSegTokensB[segId]
    const cTok = compSegmentTokensB[segId]
    const segServed = Math.max(
      1e-6,
      pTok + cTok.closeai + cTok.gemini + cTok.antihuman + cTok.others,
    )
    const segSnap = segmentSnapshots[segId]
    segSnap.playerTokensB = round2(pTok)
    segSnap.playerShare = round1((pTok / segServed) * 100)
    let rem = round1(100 - segSnap.playerShare)
    for (let i = 0; i < compIds.length; i++) {
      const cid = compIds[i]!
      const sh =
        i === compIds.length - 1 ? Math.max(0, round1(rem)) : round1((cTok[cid] / segServed) * 100)
      segSnap.competitorShares[cid] = sh
      rem = round1(rem - sh)
    }
  }

  const datacenterOpex = Math.round(totalComputeGw * GW_DAILY_OPEX)
  const jevonsMultiplier = round2(totalWithoutJevonsB > 0 ? totalDemandB / totalWithoutJevonsB : 1)

  return {
    date,
    baseGrowthMultiplier,
    activeWaves,
    jevonsMultiplier,
    totalDemandB: round2(totalDemandB),
    totalServedB: round2(totalServedB),
    topScore,
    availableInferenceGw,
    requiredInferenceGw: round3(requiredInferenceGw),
    effectiveInferenceGw: round3(effectiveInferenceGw),
    loadRatio: round3(loadRatio),
    fulfillmentRatio: round3(fulfillmentRatio),
    loadStatus,
    freePricingActive,
    playerShare,
    competitorShares,
    dailyApiRevenue,
    datacenterOpex,
    dailyMarketNet: dailyApiRevenue - datacenterOpex,
    models: modelSnapshots,
    segments: segmentSnapshots,
  }
}

function checkRivalPriceWar(
  date: string,
  market: MarketState,
  playerModels: readonly PlayerModel[],
): string | null {
  let headline: string | null = null
  const onlinePlayer = playerModels.filter((m) => m.online)

  for (const comp of market.competitors) {
    if (comp.aggression === 'none') continue
    if (comp.priceWarCooldown > 0) {
      comp.priceWarCooldown -= 1
      continue
    }

    const thresholdDays = comp.aggression === 'high' ? 10 : comp.aggression === 'medium' ? 14 : 22
    const cutRatio = comp.aggression === 'high' ? 0.25 : comp.aggression === 'medium' ? 0.15 : 0.1

    // Find rival model most pressured by an aggressive lower-priced player model
    let pressuredModel: CompetitorModel | null = null
    for (const cm of comp.models) {
      const undercutter = onlinePlayer.some(
        (pm) => pm.score >= cm.score - 14 && pm.pricePerM < cm.pricePerM * 0.72,
      )
      if (undercutter && cm.pricePerM > cm.floorPrice + 0.05) {
        if (!pressuredModel || cm.tier === 'small') pressuredModel = cm
      }
    }

    if (pressuredModel) {
      comp.pressureDays += 1
      if (comp.pressureDays >= thresholdDays) {
        const prevPrice = pressuredModel.pricePerM
        const nextPrice = Math.max(
          pressuredModel.floorPrice,
          round1(Math.round(prevPrice * (1 - cutRatio) * 10) / 10),
        )
        comp.pressureDays = 0
        if (nextPrice < prevPrice - 0.05) {
          pressuredModel.pricePerM = nextPrice
          comp.priceWarCooldown = PRICE_WAR_COOLDOWN_DAYS
          syncCompetitorSummary(comp)
          const pct = Math.round(((prevPrice - nextPrice) / prevPrice) * 100)
          const msg = `${comp.name} 宣布 ${pressuredModel.name} 降价 ${pct}%（$${prevPrice}/M → $${nextPrice}/M）回击价格战`
          market.feed.unshift({ date, headline: msg })
          if (market.feed.length > 10) market.feed.length = 10
          if (!headline) headline = msg
        }
      }
    } else {
      comp.pressureDays = Math.max(0, comp.pressureDays - 1)
    }
  }

  return headline
}

export function advanceMarketOneDay(params: {
  date: string
  models: readonly PlayerModel[]
  playerShare: number
  totalComputeGw: number
  reservedComputeGw: number
  inferenceDiscount: number
  openShareMod: number
  closedCashMod: number
  market: MarketState
}): {
  nextShare: number
  apiRevenue: number
  datacenterOpex: number
  snapshot: MarketSnapshot
  milestoneHeadline: string | null
} {
  const {
    date,
    models,
    totalComputeGw,
    reservedComputeGw,
    inferenceDiscount,
    openShareMod,
    closedCashMod,
    market,
  } = params
  let milestoneHeadline: string | null = null

  // 1. Trigger global industry demand waves
  for (const w of marketWaves) {
    if (date >= w.date && !market.triggeredWaves.includes(w.id)) {
      market.triggeredWaves.push(w.id)
      market.feed.unshift({ date, headline: w.headline })
      if (market.feed.length > 10) market.feed.length = 10
      if (!milestoneHeadline) milestoneHeadline = w.headline
    }
  }

  // 2. Check scheduled rival model milestones
  for (const m of marketMilestones) {
    if (date >= m.date && !market.triggeredMilestones.includes(m.id)) {
      market.triggeredMilestones.push(m.id)
      const comp = market.competitors.find((c) => c.id === m.competitorId)
      if (comp) {
        if (m.sentiment !== undefined) comp.sentiment = m.sentiment
        const target =
          comp.models.find((cm) => cm.tier === (m.targetTier ?? 'flagship')) ?? comp.models[0]
        if (target) {
          if (m.modelName) target.name = m.modelName
          if (m.score !== undefined) target.score = m.score
          if (m.pricePerM !== undefined) target.pricePerM = m.pricePerM
        }
        syncCompetitorSummary(comp)
      }
      market.feed.unshift({ date, headline: m.headline })
      if (market.feed.length > 10) market.feed.length = 10
      milestoneHeadline = m.headline
    }
  }

  // 3. Light dynamic rival price-war counter-moves (with floor prices & 45d cooldown)
  const priceWarHeadline = checkRivalPriceWar(date, market, models)
  if (priceWarHeadline && !milestoneHeadline) milestoneHeadline = priceWarHeadline

  // 4. Evaluate real-time market snapshot using the shared pure function
  const snapshot = evaluateMarketSnapshot({
    date,
    models,
    competitors: market.competitors,
    playerSentiment: market.sentiment,
    totalComputeGw,
    reservedComputeGw,
    inferenceDiscount,
    openShareMod,
    closedCashMod,
  })

  // 5. Tick buzzwords & update community sentiment from load status, pricing, and top score gap
  let buzzDrift = 0
  const nextBuzz: MarketBuzzword[] = []
  for (const b of market.buzzwords) {
    buzzDrift += b.sentimentPerDay
    b.daysLeft -= 1
    if (b.daysLeft > 0) nextBuzz.push(b)
  }
  market.buzzwords = nextBuzz

  if (snapshot.loadStatus.buzzLabel) {
    addMarketBuzzword(market, {
      id: 'server_overload',
      label: snapshot.loadStatus.buzzLabel,
      positive: false,
      daysLeft: 3,
      sentimentPerDay: 0,
    })
  }

  const freeDrift = snapshot.freePricingActive ? 0.08 : 0
  const playerTopScore = models.length ? Math.max(...models.map((m) => m.score)) : 0
  const topRivalScore = Math.max(
    60,
    ...market.competitors.flatMap((c) => c.models.map((m) => m.score)),
  )
  const perfDrift =
    playerTopScore >= topRivalScore ? 0.12 : playerTopScore >= topRivalScore - 6 ? 0.03 : -0.02

  market.sentiment = round1(
    clamp(
      market.sentiment + snapshot.loadStatus.sentimentPerDay + freeDrift + perfDrift + buzzDrift,
      10,
      99,
    ),
  )

  // 6. Persist shares and daily deltas
  const prevPlayerShare = params.playerShare
  market.playerDailyDelta = round2(snapshot.playerShare - prevPlayerShare)
  for (const comp of market.competitors) {
    const nextCompShare = snapshot.competitorShares[comp.id]
    comp.dailyDelta = round2(nextCompShare - comp.share)
    comp.share = nextCompShare
  }

  market.dailyApiRevenue = snapshot.dailyApiRevenue
  market.dailyOpex = snapshot.datacenterOpex
  market.snapshot = snapshot

  return {
    nextShare: snapshot.playerShare,
    apiRevenue: snapshot.dailyApiRevenue,
    datacenterOpex: snapshot.datacenterOpex,
    snapshot,
    milestoneHeadline,
  }
}
