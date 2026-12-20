import { describe, expect, test } from 'vitest'
import {
  advanceMarketOneDay,
  BASE_DAILY_TOKENS_B,
  createInitialMarket,
  createInitialPlayerModels,
  evaluateMarketSnapshot,
  GW_DAILY_OPEX,
  getLoadStatus,
  MODEL_TIER_SPECS,
  type PlayerModel,
  PRICE_WAR_COOLDOWN_DAYS,
} from './market'
import {
  availableComputeGw,
  canStartResearch,
  foundCompany,
  setCompanyStrategy,
  setModelOnline,
  setModelPrice,
  tickStartup,
} from './startup'

function readyState() {
  const s = foundCompany('星海')
  s.pendingEvent = null
  s.speed = 1
  return s
}

describe('全球 Token 市场引擎', () => {
  test('开局自带轻量 + 主力双闭源模型，规格倍率与默认值对齐设计文档', () => {
    const models = createInitialPlayerModels('星海')
    expect(models).toHaveLength(2)
    expect(models[0]).toMatchObject({
      tier: 'small',
      score: 58,
      releaseMode: 'closed',
      pricePerM: 1.5,
      online: true,
    })
    expect(models[1]).toMatchObject({
      tier: 'medium',
      score: 64,
      releaseMode: 'closed',
      pricePerM: 6,
      online: true,
    })
    expect(
      MODEL_TIER_SPECS.medium.inferenceGwPerBToken / MODEL_TIER_SPECS.small.inferenceGwPerBToken,
    ).toBeCloseTo(2.83, 1)
    expect(
      MODEL_TIER_SPECS.flagship.inferenceGwPerBToken / MODEL_TIER_SPECS.small.inferenceGwPerBToken,
    ).toBeCloseTo(6.5, 1)
  })

  test('全球 Token 总需求随时间指数增长、4 个浪潮节点叠加、杰文斯悖论诱导扩容', () => {
    const market = createInitialMarket()
    const models = createInitialPlayerModels('星海')

    const startSnap = evaluateMarketSnapshot({
      date: '2025-06-20',
      models,
      competitors: market.competitors,
      playerSentiment: 64,
      totalComputeGw: 10,
      reservedComputeGw: 0,
      inferenceDiscount: 0,
      openShareMod: 0,
      closedCashMod: 0,
    })
    expect(startSnap.totalDemandB).toBeGreaterThanOrEqual(BASE_DAILY_TOKENS_B)
    expect(startSnap.activeWaves).toHaveLength(0)

    const endSnap = evaluateMarketSnapshot({
      date: '2026-12-20',
      models,
      competitors: market.competitors,
      playerSentiment: 64,
      totalComputeGw: 40,
      reservedComputeGw: 0,
      inferenceDiscount: 0,
      openShareMod: 0,
      closedCashMod: 0,
    })
    expect(endSnap.baseGrowthMultiplier).toBeCloseTo(4.5, 1)
    expect(endSnap.activeWaves).toHaveLength(4)
    expect(endSnap.totalDemandB).toBeGreaterThan(startSnap.totalDemandB * 10)

    // 杰文斯悖论：大幅降价会把市场均价拉低，从而放大总 Token 需求池
    const cheapModels = models.map((m) => ({ ...m, pricePerM: 0, score: 88 }))
    const cheapRivals = market.competitors.map((c) => ({
      ...c,
      models: c.models.map((cm) => ({ ...cm, pricePerM: 0.3 })),
    }))
    const jevonsSnap = evaluateMarketSnapshot({
      date: '2025-06-20',
      models: cheapModels,
      competitors: cheapRivals,
      playerSentiment: 64,
      totalComputeGw: 40,
      reservedComputeGw: 0,
      inferenceDiscount: 0,
      openShareMod: 0,
      closedCashMod: 0,
    })
    expect(jevonsSnap.jevonsMultiplier).toBeGreaterThan(1.15)
    expect(jevonsSnap.jevonsMultiplier).toBeLessThanOrEqual(1.45)
    expect(jevonsSnap.totalDemandB).toBeGreaterThan(startSnap.totalDemandB * 1.15)
  })

  test('三层客群分化：高频走量层极度价格敏感，前沿旗舰层赢家通吃', () => {
    const market = createInitialMarket()
    const baseModel: PlayerModel = {
      id: 'm-test',
      name: '星海 Test',
      tier: 'flagship',
      score: 88,
      inferenceGwPerBToken: MODEL_TIER_SPECS.flagship.inferenceGwPerBToken,
      releaseMode: 'closed',
      pricePerM: 2,
      online: true,
      releasedDate: '2025-06-20',
    }
    const lowPrice = evaluateMarketSnapshot({
      date: '2025-06-20',
      models: [baseModel],
      competitors: market.competitors,
      playerSentiment: 70,
      totalComputeGw: 40,
      reservedComputeGw: 0,
      inferenceDiscount: 0,
      openShareMod: 0,
      closedCashMod: 0,
    })
    const highPrice = evaluateMarketSnapshot({
      date: '2025-06-20',
      models: [{ ...baseModel, pricePerM: 20 }],
      competitors: market.competitors,
      playerSentiment: 70,
      totalComputeGw: 40,
      reservedComputeGw: 0,
      inferenceDiscount: 0,
      openShareMod: 0,
      closedCashMod: 0,
    })
    const budgetDrop = lowPrice.segments.budget.playerShare / highPrice.segments.budget.playerShare
    const frontierDrop =
      lowPrice.segments.frontier.playerShare / highPrice.segments.frontier.playerShare
    expect(budgetDrop).toBeGreaterThan(frontierDrop * 3)

    // 低分模型在前沿层几乎拿不到份额
    const weakModel = evaluateMarketSnapshot({
      date: '2025-06-20',
      models: [{ ...baseModel, score: 62, pricePerM: 0 }],
      competitors: market.competitors,
      playerSentiment: 70,
      totalComputeGw: 40,
      reservedComputeGw: 0,
      inferenceDiscount: 0,
      openShareMod: 0,
      closedCashMod: 0,
    })
    expect(weakModel.segments.frontier.playerShare).toBeLessThan(2)
  })

  test('开源模型双轨运作：自部署计入市占且不耗算力；下架官方 API 后自部署仍自然存活', () => {
    const market = createInitialMarket()
    const openModel: PlayerModel = {
      id: 'm-open',
      name: '星海 Open-7B',
      tier: 'small',
      score: 82,
      inferenceGwPerBToken: MODEL_TIER_SPECS.small.inferenceGwPerBToken,
      releaseMode: 'open',
      pricePerM: 2,
      online: true,
      releasedDate: '2025-06-20',
    }
    const onlineSnap = evaluateMarketSnapshot({
      date: '2025-06-20',
      models: [openModel],
      competitors: market.competitors,
      playerSentiment: 70,
      totalComputeGw: 10,
      reservedComputeGw: 0,
      inferenceDiscount: 0,
      openShareMod: 0,
      closedCashMod: 0,
    })
    const mOn = onlineSnap.models[0]!
    expect(mOn.selfHostTokensB).toBeGreaterThan(0)
    expect(mOn.servedApiTokensB).toBeGreaterThan(0)
    expect(mOn.requiredGw).toBeGreaterThan(0)

    // 开源生态策略加成提升自部署量
    const boostedSnap = evaluateMarketSnapshot({
      date: '2025-06-20',
      models: [openModel],
      competitors: market.competitors,
      playerSentiment: 70,
      totalComputeGw: 10,
      reservedComputeGw: 0,
      inferenceDiscount: 0,
      openShareMod: 0.35,
      closedCashMod: 0,
    })
    expect(boostedSnap.models[0]!.selfHostTokensB).toBeGreaterThan(mOn.selfHostTokensB)

    // 下架官方 API 后：官方需求、算力与营收归零，但自部署生态仍存活
    const offlineSnap = evaluateMarketSnapshot({
      date: '2025-06-20',
      models: [{ ...openModel, online: false }],
      competitors: market.competitors,
      playerSentiment: 70,
      totalComputeGw: 10,
      reservedComputeGw: 0,
      inferenceDiscount: 0,
      openShareMod: 0,
      closedCashMod: 0,
    })
    const mOff = offlineSnap.models[0]!
    expect(mOff.servedApiTokensB).toBe(0)
    expect(mOff.requiredGw).toBe(0)
    expect(mOff.dailyRevenue).toBe(0)
    expect(mOff.selfHostTokensB).toBeGreaterThan(0)
    expect(offlineSnap.playerShare).toBeGreaterThan(0)
  })

  test('算力硬封顶按比例限流、阻止开新科研，并触发五档负载状态与舆论惩罚', () => {
    expect(getLoadStatus(0.7, 2, 1.4).id).toBe('healthy')
    expect(getLoadStatus(0.92, 2, 1.84).id).toBe('tight')
    expect(getLoadStatus(1.15, 2, 2.3).id).toBe('mild')
    expect(getLoadStatus(1.5, 2, 3.0).id).toBe('severe')
    expect(getLoadStatus(2.1, 2, 4.2).id).toBe('collapse')
    expect(getLoadStatus(9.9, 0, 1.0).id).toBe('collapse')

    const s = readyState()
    s.computeGw = 0.25
    s.models[0]!.score = 88
    s.models[1]!.score = 90
    setModelPrice(s, s.models[0]!.id, 0)
    setModelPrice(s, s.models[1]!.id, 1)

    const snap = s.market.snapshot!
    expect(snap.loadRatio).toBeGreaterThan(1)
    expect(snap.fulfillmentRatio).toBeCloseTo(1 / snap.loadRatio, 2)
    expect(snap.models[1]!.droppedApiTokensB).toBeGreaterThan(0)
    expect(availableComputeGw(s)).toBe(0)
    expect(canStartResearch(s, 'nsa').ok).toBe(false)

    // 过载推进一天后，舆论显著下跌并挂负面词条
    const beforeSent = s.market.sentiment
    tickStartup(s, 1)
    expect(s.market.sentiment).toBeLessThan(beforeSent)
    expect(s.market.buzzwords.some((b) => b.id === 'server_overload')).toBe(true)

    // 下架高能耗模型后立即恢复健康并释放算力
    setModelOnline(s, s.models[0]!.id, false)
    setModelOnline(s, s.models[1]!.id, false)
    expect(availableComputeGw(s)).toBe(0.25)
    expect(s.market.snapshot!.loadStatus.id).toBe('healthy')
  })

  test('闭源策略加成闭源 API 营收，且预览函数与日结算完全一致', () => {
    const s1 = readyState()
    const s2 = readyState()
    setCompanyStrategy(s1, 'closed_frontier')
    setCompanyStrategy(s2, 'open_ecosystem')
    expect(s1.market.dailyApiRevenue).toBeGreaterThan(s2.market.dailyApiRevenue)
    expect(s1.market.dailyOpex).toBe(s1.computeGw * GW_DAILY_OPEX)
  })

  test('巨头多档模型受低价长期施压后触发轻度价格战反制，严格遵守底价与 45 天冷却', () => {
    const market = createInitialMarket()
    const aggressiveModel: PlayerModel = {
      id: 'm-killer',
      name: '星海 Killer',
      tier: 'small',
      score: 85,
      inferenceGwPerBToken: MODEL_TIER_SPECS.small.inferenceGwPerBToken,
      releaseMode: 'closed',
      pricePerM: 0,
      online: true,
      releasedDate: '2025-06-20',
    }
    const gemini = market.competitors.find((c) => c.id === 'gemini')!
    const initFlashPrice = gemini.models.find((m) => m.tier === 'small')!.pricePerM

    let warHeadline: string | null = null
    for (let d = 1; d <= 15; d++) {
      const date = new Date(Date.parse('2025-06-20') + d * 86_400_000).toISOString().slice(0, 10)
      const res = advanceMarketOneDay({
        date,
        models: [aggressiveModel],
        playerShare: 10,
        totalComputeGw: 30,
        reservedComputeGw: 0,
        inferenceDiscount: 0,
        openShareMod: 0,
        closedCashMod: 0,
        market,
      })
      if (res.milestoneHeadline?.includes('双子座')) warHeadline = res.milestoneHeadline
    }

    const nextFlash = gemini.models.find((m) => m.tier === 'small')!
    expect(warHeadline).toContain('降价')
    expect(nextFlash.pricePerM).toBeLessThan(initFlashPrice)
    expect(nextFlash.pricePerM).toBeGreaterThanOrEqual(nextFlash.floorPrice)
    expect(gemini.priceWarCooldown).toBeGreaterThan(0)
    expect(gemini.priceWarCooldown).toBeLessThanOrEqual(PRICE_WAR_COOLDOWN_DAYS)
  })
})
