import {
  type CompanyCultureId,
  type CompanyPolicy,
  type CompanyStrategyId,
  companyCultures,
  companyStrategies,
  getCompanyModifiers,
  type ModifierSummaryItem,
  type PolicyModifiers,
  summarizeModifiers,
} from './company'
import {
  type EventChoice,
  type EventEffect,
  formatEventText,
  type StoryEvent,
  storyEvents,
} from './events'

import {
  addMarketBuzzword,
  advanceMarketOneDay,
  BASE_DAILY_TOKENS_B,
  type CompetitorModel,
  type CustomerSegmentId,
  type CustomerSegmentMeta,
  clampModelPrice,
  createInitialMarket,
  createInitialPlayerModels,
  customerSegments,
  evaluateMarketSnapshot,
  GW_DAILY_OPEX,
  getLoadStatus,
  getSentimentTier,
  type LoadStatusId,
  type LoadStatusInfo,
  type MarketBuzzword,
  type MarketCompetitor,
  type MarketFeedItem,
  type MarketMilestone,
  type MarketModelSnapshot,
  type MarketSegmentSnapshot,
  type MarketSnapshot,
  type MarketState,
  type MarketWave,
  MODEL_TIER_SPECS,
  type ModelTier,
  type ModelTierSpec,
  marketMilestones,
  marketWaves,
  type PlayerModel,
  PRICE_MAX,
  PRICE_MIN,
  PRICE_STEP,
  PRICE_WAR_COOLDOWN_DAYS,
  type SentimentTierInfo,
} from './market'
import {
  estimateTraining,
  type ModelTrainingConfig,
  type ModelTrainingEstimate,
  type TechTrainingBonus,
  TRAINING_LIMITS,
  techTrainingBonuses,
} from './training'

export {
  BASE_DAILY_TOKENS_B,
  type CompanyCultureId,
  type CompanyPolicy,
  type CompanyStrategyId,
  type CompetitorModel,
  type CustomerSegmentId,
  type CustomerSegmentMeta,
  clampModelPrice,
  companyCultures,
  companyStrategies,
  customerSegments,
  type EventChoice,
  type EventEffect,
  evaluateMarketSnapshot,
  formatEventText,
  GW_DAILY_OPEX,
  getCompanyModifiers,
  getLoadStatus,
  getSentimentTier,
  type LoadStatusId,
  type LoadStatusInfo,
  type MarketBuzzword,
  type MarketCompetitor,
  type MarketFeedItem,
  type MarketMilestone,
  type MarketModelSnapshot,
  type MarketSegmentSnapshot,
  type MarketSnapshot,
  type MarketState,
  type MarketWave,
  MODEL_TIER_SPECS,
  type ModelTier,
  type ModelTierSpec,
  type ModelTrainingConfig,
  type ModelTrainingEstimate,
  type ModifierSummaryItem,
  marketMilestones,
  marketWaves,
  type PlayerModel,
  type PolicyModifiers,
  PRICE_MAX,
  PRICE_MIN,
  PRICE_STEP,
  PRICE_WAR_COOLDOWN_DAYS,
  type SentimentTierInfo,
  type StoryEvent,
  storyEvents,
  summarizeModifiers,
  type TechTrainingBonus,
  TRAINING_LIMITS,
  techTrainingBonuses,
}

// Founding campaign — Slice 1: minimal core loop (cash + countdown + train → release → rank & earn).
export const openingDate = '2025-06-20'
export const deadline = '2026-12-20'
export const openingCash = 10_000_000_000
export const openingComputeGw = 2
export const monthlyCosts = { rent: 100_000, payroll: 0, compute: 0 } as const
export const burn = monthlyCosts.rent + monthlyCosts.payroll + monthlyCosts.compute

export const computeLease = { price: 100_000, capacity: '0.01 GW' } as const
export const technologies = [
  { id: 'attention', name: '自注意力机制', requires: [] },
  { id: 'heads', name: '多头注意力', requires: ['attention'] },
  { id: 'position', name: '位置编码', requires: ['attention'] },
  { id: 'decoder', name: 'Transformer 解码器', requires: ['heads', 'position'] },
  { id: 'pretrain', name: '自回归预训练', requires: ['decoder'] },
  { id: 'tune', name: '指令微调', requires: ['pretrain'] },
  { id: 'context', name: '长上下文', requires: ['pretrain'] },
]
export const firstAchievement = '展露头角'

export type TechTrack = 'architecture' | 'rl' | 'paradigm'

export interface TechNode {
  id: string
  track: TechTrack
  tier: 1 | 2 | 3
  col: 0 | 1 | 2
  row: number
  code: string
  name: string
  origin: string
  category: string
  requires: readonly string[]
  cost: number
  gw: number
  talent: number
  days: number
  summary: string
}

export const techTree: readonly TechNode[] = [
  // 一、底层架构与稀疏化（训练 + 推理）
  {
    id: 'nsa',
    track: 'architecture',
    tier: 1,
    col: 0,
    row: 0,
    code: 'NSA',
    name: '原生稀疏注意力',
    origin: '2025.02 · DeepSeek',
    category: '架构 / 训练与推理加速',
    requires: [],
    cost: 500_000_000,
    gw: 0.5,
    talent: 2,
    days: 25,
    summary:
      '将三分支并行稀疏机制（粗粒度压缩 + Top-k 精选 + 局部窗口）原生融入预训练并对齐 GPU 内存，在 64K+ 长上下文兼顾速度与精度',
  },
  {
    id: 'moba',
    track: 'architecture',
    tier: 1,
    col: 0,
    row: 1,
    code: 'MoBA',
    name: '块注意力混合',
    origin: '2025.02 · 月之暗面',
    category: '架构 / 长上下文推理',
    requires: [],
    cost: 500_000_000,
    gw: 0.5,
    talent: 2,
    days: 25,
    summary:
      '把 MoE 稀疏路由引入注意力层，将超长上下文切分为 KV 块，经无参 Top-k 门控动态筛选相关历史块，大幅提速百万 Token 级推理',
  },
  {
    id: 'mhc',
    track: 'architecture',
    tier: 2,
    col: 1,
    row: 0,
    code: 'mHC',
    name: '流形约束超连接',
    origin: '2025.12 · DeepSeek',
    category: '底层架构 / 大规模稳定训练',
    requires: ['nsa'],
    cost: 900_000_000,
    gw: 0.8,
    talent: 2,
    days: 35,
    summary:
      '用 Sinkhorn-Knopp 算法将残差混合矩阵约束在双随机流形，保留恒等映射特性，在拓宽残差流与网络容量的同时保障超大模型训练稳定',
  },
  {
    id: 'engram',
    track: 'architecture',
    tier: 3,
    col: 2,
    row: 0.5,
    code: 'Engram',
    name: '条件记忆',
    origin: '2026.01 · DeepSeek 等',
    category: '架构 / 稀疏化新维度',
    requires: ['moba', 'mhc'],
    cost: 1_400_000_000,
    gw: 1.0,
    talent: 3,
    days: 45,
    summary:
      '在 MoE 条件计算之外开辟“条件记忆”新维度，以 O(1) 哈希查表剥离静态词法与常识，解放 GPU 主干算力专注复杂逻辑推理',
  },

  // 二、强化学习与后训练范式
  {
    id: 'dapo',
    track: 'rl',
    tier: 1,
    col: 0,
    row: 2,
    code: 'DAPO',
    name: '解耦裁剪与动态采样 RL',
    origin: '2025.03 · 字节 Seed / 清华',
    category: '后训练 / 推理强化学习',
    requires: [],
    cost: 600_000_000,
    gw: 0.6,
    talent: 2,
    days: 30,
    summary:
      '面向 RLVR 提出解耦裁剪（Clip-Higher）、动态采样过滤无效组与 Token 级损失，缓解熵坍缩与样本浪费，拉高大规模推理 RL 上限',
  },
  {
    id: 'ttrl',
    track: 'rl',
    tier: 2,
    col: 1,
    row: 2,
    code: 'TTRL',
    name: '测试时强化学习',
    origin: '2025.04 · 清华 / PRIME-RL',
    category: '推理时训练 / 自我进化',
    requires: ['dapo'],
    cost: 1_000_000_000,
    gw: 0.8,
    talent: 3,
    days: 40,
    summary:
      '打破 RL 对标注答案集的依赖，在无标注测试现场通过多采样与多数投票构造伪奖励并实时执行 RL 更新，实现推理现场自我进化',
  },

  // 三、全新推理、记忆与生成范式
  {
    id: 'titans',
    track: 'paradigm',
    tier: 1,
    col: 0,
    row: 3,
    code: 'Titans',
    name: '神经长期记忆架构',
    origin: '2025.01 · Google Research',
    category: '架构 / 测试时记忆推理',
    requires: [],
    cost: 600_000_000,
    gw: 0.6,
    talent: 2,
    days: 30,
    summary:
      '引入测试时动态更新权重的神经长期记忆模块，按“惊奇度”将高预测误差信息压缩进固定状态，突破 KV Cache 线性显存瓶颈',
  },
  {
    id: 'llada',
    track: 'paradigm',
    tier: 1,
    col: 0,
    row: 4,
    code: 'LLaDA',
    name: '大语言扩散模型',
    origin: '2025.02 · 人大高瓴 / 蚂蚁',
    category: '生成与推理新范式',
    requires: [],
    cost: 700_000_000,
    gw: 0.7,
    talent: 2,
    days: 35,
    summary:
      '挑战自回归逐字预测范式，采用前向加噪掩码与反向去噪生成的离散扩散机制从零训练，支持多 Token 并行解码与双向全局编辑',
  },
  {
    id: 'huginn',
    track: 'paradigm',
    tier: 2,
    col: 1,
    row: 3,
    code: 'Huginn',
    name: '深度循环潜在推理',
    origin: '2025.02 · 马里兰大学等',
    category: '推理时扩展 / 潜在思考',
    requires: ['titans'],
    cost: 1_000_000_000,
    gw: 0.8,
    talent: 2,
    days: 40,
    summary:
      '摆脱冗长明文 CoT，在连续潜在空间中反复循环执行共享 Transformer 核心层，仅增加内部循环步数即可动态扩展测试时计算量',
  },
  {
    id: 'rlm',
    track: 'paradigm',
    tier: 3,
    col: 2,
    row: 2.5,
    code: 'RLM',
    name: '递归语言模型',
    origin: '2025.12 · MIT CSAIL',
    category: '推理与智能体范式',
    requires: ['ttrl', 'huginn'],
    cost: 1_600_000_000,
    gw: 1.2,
    talent: 4,
    days: 50,
    summary:
      '将超长输入视为外部编程环境数据，自主切片检索并递归调用自身或子代理，抵御 Context Rot，以极低开销处理百万 Token 级任务',
  },
]

export interface ActiveResearch {
  id: string
  elapsedDays: number
  totalDays: number
}

export interface ModelScale {
  id: 'small' | 'medium' | 'flagship'
  name: string
  tag: string
  cost: number
  days: number
  scoreGain: number
  openShare: number
  closedCash: number
  closedShare: number
  desc: string
}

export const modelScales: readonly ModelScale[] = [
  {
    id: 'small',
    name: '轻量模型',
    tag: '7B',
    cost: 150_000,
    days: 30,
    scoreGain: 6,
    openShare: 5,
    closedCash: 260_000,
    closedShare: 2,
    desc: '便宜、训得快，适合稳健滚动现金与口碑',
  },
  {
    id: 'medium',
    name: '主力模型',
    tag: '70B',
    cost: 350_000,
    days: 60,
    scoreGain: 14,
    openShare: 11,
    closedCash: 620_000,
    closedShare: 4,
    desc: '均衡推进，快速杀进榜单前半区',
  },
  {
    id: 'flagship',
    name: '旗舰模型',
    tag: '万亿',
    cost: 700_000,
    days: 90,
    scoreGain: 26,
    openShare: 20,
    closedCash: 1_250_000,
    closedShare: 7,
    desc: '押上重注，直冲全球模型榜第一',
  },
]

export interface Rival {
  name: string
  score: number
  share: number
}

export const baseRivals: readonly Rival[] = [
  { name: 'CloseAI', score: 90, share: 30 },
  { name: '双子座', score: 86, share: 19 },
  { name: '深蓝', score: 82, share: 14 },
  { name: '北辰', score: 78, share: 10 },
  { name: '星云', score: 75, share: 8 },
  { name: '风行', score: 72, share: 6 },
  { name: '元镜', score: 69, share: 4 },
  { name: '向量', score: 66, share: 3 },
  { name: '光年', score: 64, share: 3 },
]

export interface ActiveTraining {
  name: string
  tier: ModelTier
  tag: string
  gw: number
  talent: number
  dailyCost: number
  spentCash: number
  totalDays: number
  elapsedDays: number
  scoreGain: number
  openShare: number
  closedCash: number
  closedShare: number
  techIds: string[]
}

export interface PendingRelease {
  version: number
  name: string
  tier: ModelTier
  tag: string
  prevScore: number
  nextScore: number
  prevRank: number
  nextRank: number
  openShare: number
  closedCash: number
  closedShare: number
  techIds: string[]
}

export type Outcome = 'won' | 'bankrupt' | 'timeout' | null

export function foundCompany(company: string) {
  const models = createInitialPlayerModels(company, openingDate)
  const state = {
    company,
    date: openingDate,
    cash: openingCash,
    computeGw: openingComputeGw,
    talent: 6,
    score: Math.max(...models.map((m) => m.score)),
    share: 3,
    version: 1,
    models,
    strategy: null as CompanyStrategyId | null,
    culture: null as CompanyCultureId | null,
    strategyCooldownDays: 0,
    cultureCooldownDays: 0,
    computePurchases: 0,
    speed: 1 as 0 | 1 | 2,
    dayProgress: 0,
    training: null as ActiveTraining | null,
    pendingRelease: null as PendingRelease | null,
    pendingEvent: null as StoryEvent | null,
    triggeredEvents: [] as string[],
    activeResearch: [] as ActiveResearch[],
    completedResearch: [] as string[],
    justCompletedResearch: [] as string[],
    market: createInitialMarket(),
    latestMarketHeadline: null as string | null,
    outcome: null as Outcome,
    // Kept for existing UI/cityMap/research compatibility
    compute: 'none' as 'none' | 'available' | 'used',
    researched: [] as string[],
  }
  const initSnap = refreshMarketSnapshot(state)
  for (const comp of state.market.competitors) {
    comp.share = initSnap.competitorShares[comp.id]
    comp.dailyDelta = 0
  }
  state.market.playerDailyDelta = 0
  triggerDueEvents(state)
  return state
}
export type Startup = ReturnType<typeof foundCompany>

export const monthLabel = (date: string) => `${date.slice(0, 4)} 年 ${Number(date.slice(5, 7))} 月`
export const dateLabel = (date: string) =>
  `${date.slice(0, 4)}/${date.slice(5, 7)}/${date.slice(8, 10)}`
export const daysLeft = (state: Startup) =>
  Math.max(0, Math.round((Date.parse(deadline) - Date.parse(state.date)) / 86_400_000))
export const runway = (state: Startup) => Math.floor(state.cash / burn)
export const dollars = (value: number) => {
  if (!value) return '$0'
  const sign = value < 0 ? '-' : ''
  const abs = Math.abs(value)
  if (abs >= 100_000_000) {
    const yi = Math.round((abs / 100_000_000) * 100) / 100
    return `${sign}$${yi} 亿`
  }
  if (abs >= 10_000) return `${sign}$${Math.round(abs / 10_000)} 万`
  return `${sign}$${abs.toLocaleString('en-US')}`
}

const majorCompetitors = (state: Startup) =>
  state.market.competitors.filter((c) => c.id !== 'others')

export const modelRank = (state: Startup) =>
  majorCompetitors(state).filter((r) => r.score >= state.score).length + 1

export const marketRank = (state: Startup) =>
  majorCompetitors(state).filter((r) => r.share >= state.share).length + 1

export const monthlyRevenue = (state: Startup) => Math.round(state.market.dailyApiRevenue * 30)

export const dailyDatacenterOpex = (state: Startup) => Math.round(state.computeGw * GW_DAILY_OPEX)

export const dailyNet = (state: Startup) =>
  Math.round(state.market.dailyApiRevenue - dailyDatacenterOpex(state))

const roundGw = (n: number) => Math.round(n * 100) / 100

export const formatGw = (gw: number) => `${roundGw(gw)} GW`

export const POLICY_COOLDOWN_DAYS = 30
export const FORCED_REORG_COST = 300_000_000
export const FORCED_REORG_SENTIMENT = 10

export const inferenceTechDiscounts: Record<string, number> = {
  nsa: 0.18,
  moba: 0.15,
  engram: 0.22,
  llada: 0.15,
}

export function inferenceDiscountRatio(state: Startup): number {
  let sum = 0
  for (const id of state.completedResearch) {
    sum += inferenceTechDiscounts[id] ?? 0
  }
  return Math.min(0.6, Math.round(sum * 100) / 100)
}

export const reservedComputeGw = (state: Startup) =>
  roundGw(
    state.activeResearch.reduce((sum, r) => {
      const node = techTree.find((t) => t.id === r.id)
      return sum + (node?.gw ?? 0)
    }, 0) + (state.training?.gw ?? 0),
  )

export const availableInferenceGw = (state: Startup) =>
  Math.max(0, roundGw(state.computeGw - reservedComputeGw(state)))

export function evaluateCurrentMarket(state: Startup): MarketSnapshot {
  const mods = companyModifiers(state)
  return evaluateMarketSnapshot({
    date: state.date,
    models: state.models,
    competitors: state.market.competitors,
    playerSentiment: state.market.sentiment,
    totalComputeGw: state.computeGw,
    reservedComputeGw: reservedComputeGw(state),
    inferenceDiscount: inferenceDiscountRatio(state),
    openShareMod: mods.openShare,
    closedCashMod: mods.closedCash,
  })
}

export function refreshMarketSnapshot(state: Startup): MarketSnapshot {
  const snap = evaluateCurrentMarket(state)
  state.market.snapshot = snap
  state.market.dailyApiRevenue = snap.dailyApiRevenue
  state.market.dailyOpex = snap.datacenterOpex
  state.share = snap.playerShare
  return snap
}

/** Online inference compute required by all live player API models, reduced by sparse techs. */
export function inferenceComputeGw(state: Startup): number {
  const snap = evaluateCurrentMarket(state)
  return roundGw(snap.requiredInferenceGw)
}

export function isInferenceOverloaded(state: Startup): boolean {
  const snap = evaluateCurrentMarket(state)
  return snap.loadRatio > 1 + 1e-6
}

export const usedComputeGw = (state: Startup) =>
  roundGw(reservedComputeGw(state) + inferenceComputeGw(state))

export const availableComputeGw = (state: Startup) =>
  Math.max(0, roundGw(state.computeGw - usedComputeGw(state)))

export const usedTalent = (state: Startup) =>
  state.activeResearch.reduce((sum, r) => {
    const node = techTree.find((t) => t.id === r.id)
    return sum + (node?.talent ?? 0)
  }, 0) + (state.training?.talent ?? 0)

export const availableTalent = (state: Startup) => Math.max(0, state.talent - usedTalent(state))

export function researchStatus(
  state: Startup,
  id: string,
): 'completed' | 'active' | 'available' | 'locked' {
  if (state.completedResearch.includes(id)) return 'completed'
  if (state.activeResearch.some((r) => r.id === id)) return 'active'
  const node = techTree.find((t) => t.id === id)
  if (!node) return 'locked'
  return node.requires.every((req) => state.completedResearch.includes(req))
    ? 'available'
    : 'locked'
}

export function companyModifiers(state: Startup): PolicyModifiers {
  return getCompanyModifiers(state.strategy, state.culture)
}

export interface PolicyChangeResult {
  ok: boolean
  forced: boolean
  reason?: string
}

export function setCompanyStrategy(state: Startup, id: CompanyStrategyId): PolicyChangeResult {
  if (state.outcome || !companyStrategies.some((s) => s.id === id)) {
    return { ok: false, forced: false, reason: '无效战略' }
  }
  if (state.strategy === id) return { ok: false, forced: false, reason: '当前已生效该战略' }
  const forced = state.strategyCooldownDays > 0
  if (forced) {
    if (state.cash < FORCED_REORG_COST) {
      return { ok: false, forced: true, reason: `强行改组需 ${dollars(FORCED_REORG_COST)}` }
    }
    state.cash -= FORCED_REORG_COST
    state.market.sentiment = Math.max(
      10,
      Math.round((state.market.sentiment - FORCED_REORG_SENTIMENT) * 10) / 10,
    )
    addMarketBuzzword(state.market, {
      id: 'forced_reorg',
      label: '管理层路线摇摆',
      positive: false,
      daysLeft: 15,
      sentimentPerDay: -0.15,
    })
  }
  state.strategy = id
  state.strategyCooldownDays = POLICY_COOLDOWN_DAYS
  refreshMarketSnapshot(state)
  return { ok: true, forced }
}

export function setCompanyCulture(state: Startup, id: CompanyCultureId): PolicyChangeResult {
  if (state.outcome || !companyCultures.some((c) => c.id === id)) {
    return { ok: false, forced: false, reason: '无效文化' }
  }
  if (state.culture === id) return { ok: false, forced: false, reason: '当前已生效该文化' }
  const forced = state.cultureCooldownDays > 0
  if (forced) {
    if (state.cash < FORCED_REORG_COST) {
      return { ok: false, forced: true, reason: `强行改组需 ${dollars(FORCED_REORG_COST)}` }
    }
    state.cash -= FORCED_REORG_COST
    state.market.sentiment = Math.max(
      10,
      Math.round((state.market.sentiment - FORCED_REORG_SENTIMENT) * 10) / 10,
    )
    addMarketBuzzword(state.market, {
      id: 'forced_reorg',
      label: '组织文化剧烈动荡',
      positive: false,
      daysLeft: 15,
      sentimentPerDay: -0.15,
    })
  }
  state.culture = id
  state.cultureCooldownDays = POLICY_COOLDOWN_DAYS
  refreshMarketSnapshot(state)
  return { ok: true, forced }
}

export function computeBuyPrice(state: Startup, amountGw: 0.5 | 1): number {
  const unitHalfGw = 600_000_000 + state.computePurchases * 150_000_000
  return amountGw === 1 ? Math.round(unitHalfGw * 1.9) : unitHalfGw
}

export function buyComputeGw(state: Startup, amountGw: 0.5 | 1): boolean {
  if (state.outcome) return false
  const price = computeBuyPrice(state, amountGw)
  if (state.cash < price) return false
  state.cash -= price
  state.computeGw = roundGw(state.computeGw + amountGw)
  state.computePurchases += amountGw === 1 ? 2 : 1
  refreshMarketSnapshot(state)
  return true
}

export function hireTalentCost(state: Startup): number {
  const base = 300_000_000 + Math.max(0, state.talent - 6) * 100_000_000
  const mult = getSentimentTier(state.market.sentiment).hireMult
  return Math.round((base * mult) / 10_000_000) * 10_000_000
}

export function hireTalent(state: Startup): boolean {
  if (state.outcome) return false
  const price = hireTalentCost(state)
  if (state.cash < price) return false
  state.cash -= price
  state.talent += 1
  return true
}

export function setModelPrice(state: Startup, modelId: string, pricePerM: number): boolean {
  if (state.outcome) return false
  const model = state.models.find((m) => m.id === modelId)
  if (!model) return false
  model.pricePerM = clampModelPrice(pricePerM)
  refreshMarketSnapshot(state)
  return true
}

export function setModelOnline(state: Startup, modelId: string, online: boolean): boolean {
  if (state.outcome) return false
  const model = state.models.find((m) => m.id === modelId)
  if (!model) return false
  model.online = online
  refreshMarketSnapshot(state)
  return true
}

export function effectiveTechCost(state: Startup, node: TechNode): number {
  const mult = Math.max(0.25, 1 + companyModifiers(state).researchCost)
  return Math.round(node.cost * mult)
}

export function effectiveTechDays(state: Startup, node: TechNode): number {
  const mult = Math.max(0.25, 1 + companyModifiers(state).researchDays)
  return Math.max(5, Math.round(node.days * mult))
}

export function effectiveModelScale(state: Startup, scale: ModelScale) {
  const mods = companyModifiers(state)
  return {
    cost: Math.round(scale.cost * Math.max(0.25, 1 + mods.trainCost)),
    days: Math.max(5, Math.round(scale.days * Math.max(0.25, 1 + mods.trainDays))),
    scoreGain: Math.max(1, Math.round(scale.scoreGain * Math.max(0.25, 1 + mods.scoreGain))),
    openShare: Math.max(
      1,
      Math.round(scale.openShare * Math.max(0.25, 1 + mods.openShare) * 10) / 10,
    ),
    closedCash: Math.round(scale.closedCash * Math.max(0.25, 1 + mods.closedCash)),
    closedShare: scale.closedShare,
  }
}

export function canStartResearch(state: Startup, id: string): { ok: boolean; reason?: string } {
  if (state.outcome) return { ok: false, reason: '本局已结束' }
  const node = techTree.find((t) => t.id === id)
  if (!node) return { ok: false, reason: '未知技术' }
  const status = researchStatus(state, id)
  if (status === 'completed') return { ok: false, reason: '已完成' }
  if (status === 'active') return { ok: false, reason: '科研进行中' }
  if (status === 'locked') return { ok: false, reason: '需先完成前置科研' }
  if (state.cash < effectiveTechCost(state, node)) return { ok: false, reason: '现金不足' }
  if (availableComputeGw(state) + 1e-9 < node.gw) return { ok: false, reason: '可用算力不足' }
  if (availableTalent(state) < node.talent) return { ok: false, reason: '可用人才不足' }
  return { ok: true }
}

export function startResearch(state: Startup, id: string): boolean {
  const check = canStartResearch(state, id)
  if (!check.ok) return false
  const node = techTree.find((t) => t.id === id)!
  state.cash -= effectiveTechCost(state, node)
  state.activeResearch.push({
    id: node.id,
    elapsedDays: 0,
    totalDays: effectiveTechDays(state, node),
  })
  refreshMarketSnapshot(state)
  return true
}

export function estimateModelTraining(
  state: Startup,
  config: ModelTrainingConfig,
): ModelTrainingEstimate {
  return estimateTraining(config, state.completedResearch, companyModifiers(state))
}

export function defaultModelConfig(state: Startup): ModelTrainingConfig {
  const availGw = availableComputeGw(state)
  const availTalent = availableTalent(state)
  return {
    gw: Math.max(TRAINING_LIMITS.minGw, Math.min(0.8, roundGw(availGw || TRAINING_LIMITS.minGw))),
    talent: Math.max(TRAINING_LIMITS.minTalent, Math.min(2, availTalent || 1)),
    dailyCost: 30_000_000,
    techIds: [...state.completedResearch],
  }
}

export function canStartModelTraining(
  state: Startup,
  config: ModelTrainingConfig,
): { ok: boolean; reason?: string; estimate: ModelTrainingEstimate } {
  const estimate = estimateModelTraining(state, config)
  if (state.outcome) return { ok: false, reason: '本局已结束', estimate }
  if (state.training) return { ok: false, reason: '已有模型正在训练中', estimate }
  if (state.pendingRelease) return { ok: false, reason: '请先发布已完成模型', estimate }
  if (availableComputeGw(state) + 1e-9 < estimate.gw) {
    return { ok: false, reason: '可用算力不足', estimate }
  }
  if (availableTalent(state) < estimate.talent) {
    return { ok: false, reason: '可用人才不足', estimate }
  }
  if (state.cash < estimate.dailyCost) {
    return { ok: false, reason: '现金不足以支付首日训练开支', estimate }
  }
  return { ok: true, estimate }
}

export function startModelTraining(state: Startup, config: ModelTrainingConfig): boolean {
  const check = canStartModelTraining(state, config)
  if (!check.ok) return false
  const est = check.estimate
  state.training = {
    name: `${state.company} v${state.version + 1}`,
    tier: est.tier,
    tag: est.tag,
    gw: est.gw,
    talent: est.talent,
    dailyCost: est.dailyCost,
    spentCash: 0,
    totalDays: est.totalDays,
    elapsedDays: 0,
    scoreGain: est.scoreGain,
    openShare: est.openShare,
    closedCash: est.closedCash,
    closedShare: est.closedShare,
    techIds: est.techIds,
  }
  refreshMarketSnapshot(state)
  return true
}

export function startModel(state: Startup, scaleId: ModelScale['id']): boolean {
  const presets: Record<ModelScale['id'], ModelTrainingConfig> = {
    small: { gw: 0.4, talent: 1, dailyCost: 15_000_000, techIds: state.completedResearch },
    medium: { gw: 0.8, talent: 2, dailyCost: 35_000_000, techIds: state.completedResearch },
    flagship: { gw: 1.4, talent: 4, dailyCost: 70_000_000, techIds: state.completedResearch },
  }
  return startModelTraining(state, presets[scaleId])
}

export function releaseModel(state: Startup, mode: 'open' | 'closed'): boolean {
  const rel = state.pendingRelease
  if (!rel || state.outcome) return false
  const spec = MODEL_TIER_SPECS[rel.tier]
  const newModel: PlayerModel = {
    id: `model-v${rel.version}`,
    name: rel.name,
    tier: rel.tier,
    score: rel.nextScore,
    inferenceGwPerBToken: spec.inferenceGwPerBToken,
    releaseMode: mode,
    pricePerM: spec.defaultPricePerM,
    online: true,
    releasedDate: state.date,
  }
  state.models.push(newModel)
  state.version = rel.version
  state.score = Math.max(...state.models.map((m) => m.score))

  if (mode === 'open') {
    state.market.sentiment = Math.min(99, Math.round((state.market.sentiment + 10) * 10) / 10)
    addMarketBuzzword(state.market, {
      id: 'open_hero',
      label: '开源社区热捧',
      positive: true,
      daysLeft: 20,
      sentimentPerDay: 0.2,
    })
    state.market.feed.unshift({
      date: state.date,
      headline: `${state.company} 开源发布 ${rel.name}（${spec.shortLabel} · ${rel.nextScore} 分），社区自部署与官方 API 双轨启动`,
    })
  } else {
    state.market.sentiment = Math.min(99, Math.round((state.market.sentiment + 4) * 10) / 10)
    addMarketBuzzword(state.market, {
      id: 'closed_launch',
      label: '新模型首发热度',
      positive: true,
      daysLeft: 12,
      sentimentPerDay: 0.1,
    })
    state.market.feed.unshift({
      date: state.date,
      headline: `${state.company} 闭源上线 ${rel.name}（${spec.shortLabel} · ${rel.nextScore} 分），官方 API 定价 $${spec.defaultPricePerM}/M 持续营收`,
    })
  }
  if (state.market.feed.length > 10) state.market.feed.length = 10
  state.pendingRelease = null
  const snap = refreshMarketSnapshot(state)
  for (const comp of state.market.competitors) {
    comp.share = snap.competitorShares[comp.id]
  }
  checkOutcome(state)
  return true
}

export function checkOutcome(state: Startup): Outcome {
  if (state.outcome) return state.outcome
  if (state.cash <= 0) {
    state.cash = 0
    state.outcome = 'bankrupt'
    state.speed = 0
    return state.outcome
  }
  if (modelRank(state) === 1 && marketRank(state) === 1) {
    state.outcome = 'won'
    state.speed = 0
    return state.outcome
  }
  if (state.date >= deadline) {
    state.outcome = 'timeout'
    state.speed = 0
    return state.outcome
  }
  return null
}

export function triggerDueEvents(state: Startup): StoryEvent | null {
  if (state.outcome || state.pendingRelease || state.pendingEvent) return null
  const due = storyEvents.find(
    (ev) => state.date >= ev.triggerDate && !state.triggeredEvents.includes(ev.id),
  )
  if (!due) return null
  state.triggeredEvents.push(due.id)
  state.pendingEvent = due
  state.speed = 0
  return due
}

export function canPickEventChoice(
  state: Startup,
  choice: EventChoice,
): { ok: boolean; reason?: string } {
  if (state.outcome) return { ok: false, reason: '本局已结束' }
  const cashDelta = choice.effect?.cash ?? 0
  if (cashDelta < 0 && state.cash < -cashDelta) {
    return { ok: false, reason: '现金不足' }
  }
  const gwDelta = choice.effect?.computeGw ?? 0
  if (gwDelta < 0 && availableComputeGw(state) + 1e-9 < -gwDelta) {
    return { ok: false, reason: '可用算力不足' }
  }
  return { ok: true }
}

export function resolveEvent(state: Startup, choiceId: string): EventChoice | null {
  const ev = state.pendingEvent
  if (!ev || state.outcome) return null
  const choice = ev.choices.find((c) => c.id === choiceId)
  if (!choice) return null
  if (!canPickEventChoice(state, choice).ok) return null

  const eff = choice.effect
  if (eff) {
    if (eff.cash) state.cash = Math.max(0, state.cash + eff.cash)
    if (eff.computeGw) state.computeGw = Math.max(0, roundGw(state.computeGw + eff.computeGw))
    if (eff.talent) state.talent = Math.max(1, state.talent + eff.talent)
    if (eff.score) {
      state.score = Math.max(0, state.score + eff.score)
      const best = state.models.reduce<PlayerModel | null>(
        (top, m) => (!top || m.score > top.score ? m : top),
        null,
      )
      if (best) best.score = Math.max(0, best.score + eff.score)
    }
    if (eff.share) {
      state.market.sentiment = Math.min(
        99,
        Math.round((state.market.sentiment + eff.share * 1.5) * 10) / 10,
      )
      addMarketBuzzword(state.market, {
        id: 'event_hype',
        label: '行业峰会声量暴涨',
        positive: true,
        daysLeft: 18,
        sentimentPerDay: 0.12,
      })
    }
  }

  state.pendingEvent = null
  refreshMarketSnapshot(state)
  checkOutcome(state)
  return choice
}

function advanceOneDay(state: Startup): boolean {
  if (state.outcome || state.pendingRelease || state.pendingEvent) return false
  const next = new Date(Date.parse(state.date) + 86_400_000)
  state.date = next.toISOString().slice(0, 10)

  if (state.activeResearch.length > 0) {
    const remaining: ActiveResearch[] = []
    for (const item of state.activeResearch) {
      item.elapsedDays += 1
      if (item.elapsedDays >= item.totalDays) {
        state.completedResearch.push(item.id)
        state.justCompletedResearch.push(item.id)
      } else {
        remaining.push(item)
      }
    }
    state.activeResearch = remaining
  }

  if (state.training) {
    state.cash -= state.training.dailyCost
    state.training.spentCash += state.training.dailyCost
    state.training.elapsedDays += 1
    if (state.cash > 0 && state.training.elapsedDays >= state.training.totalDays) {
      const t = state.training
      const prevScore = state.score
      const nextScore = prevScore + t.scoreGain
      const prevRank = modelRank(state)
      const nextRank = majorCompetitors(state).filter((r) => r.score >= nextScore).length + 1
      state.pendingRelease = {
        version: state.version + 1,
        name: t.name,
        tier: t.tier,
        tag: t.tag,
        prevScore,
        nextScore,
        prevRank,
        nextRank,
        openShare: t.openShare,
        closedCash: t.closedCash,
        closedShare: t.closedShare,
        techIds: t.techIds,
      }
      state.training = null
      state.speed = 0
    }
  }

  if (state.strategyCooldownDays > 0) state.strategyCooldownDays -= 1
  if (state.cultureCooldownDays > 0) state.cultureCooldownDays -= 1

  const mods = companyModifiers(state)
  const marketStep = advanceMarketOneDay({
    date: state.date,
    models: state.models,
    playerShare: state.share,
    totalComputeGw: state.computeGw,
    reservedComputeGw: reservedComputeGw(state),
    inferenceDiscount: inferenceDiscountRatio(state),
    openShareMod: mods.openShare,
    closedCashMod: mods.closedCash,
    market: state.market,
  })
  state.share = marketStep.nextShare
  state.cash += marketStep.apiRevenue - marketStep.datacenterOpex
  if (marketStep.milestoneHeadline) state.latestMarketHeadline = marketStep.milestoneHeadline

  checkOutcome(state)
  triggerDueEvents(state)
  return true
}

/** Advance simulation by real seconds. 1x = 1 game day per 0.8s, 2x = 1 game day per 0.35s. */
export function tickStartup(state: Startup, dtSeconds: number): boolean {
  if (
    state.outcome ||
    state.pendingRelease ||
    state.pendingEvent ||
    state.speed === 0 ||
    dtSeconds <= 0
  )
    return false
  const daysPerSec = state.speed === 2 ? 3 : 1.25
  state.dayProgress += dtSeconds * daysPerSec
  let changed = false
  while (state.dayProgress >= 1 && !state.outcome && !state.pendingRelease && !state.pendingEvent) {
    state.dayProgress -= 1
    if (advanceOneDay(state)) changed = true
  }
  if (state.outcome || state.pendingRelease || state.pendingEvent) state.dayProgress = 0
  return changed
}

// Legacy helpers kept for existing cityMap / research compatibility
export function rentCompute(state: Startup) {
  if (state.compute !== 'none' || state.cash < computeLease.price + burn) return false
  state.cash -= computeLease.price
  state.compute = 'available'
  return true
}
export function canStudy(state: Startup, tech: (typeof technologies)[number]) {
  return (
    !state.researched.includes(tech.id) &&
    tech.requires.every((id) => state.researched.includes(id))
  )
}
export function study(state: Startup, id: string) {
  const tech = technologies.find((t) => t.id === id)
  if (state.compute !== 'available' || !tech || !canStudy(state, tech)) return false
  state.researched.push(id)
  state.compute = 'used'
  return true
}

export function nextMonth(state: Startup) {
  if (state.outcome) return
  for (let i = 0; i < 30 && !state.outcome && !state.pendingRelease; i++) {
    advanceOneDay(state)
  }
}
