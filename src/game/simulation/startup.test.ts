import { expect, test } from 'vitest'
import {
  availableComputeGw,
  availableTalent,
  buyComputeGw,
  canStartModelTraining,
  canStartResearch,
  companyModifiers,
  computeBuyPrice,
  dailyDatacenterOpex,
  daysLeft,
  deadline,
  dollars,
  effectiveModelScale,
  effectiveTechCost,
  effectiveTechDays,
  estimateModelTraining,
  evaluateCurrentMarket,
  FORCED_REORG_COST,
  foundCompany,
  hireTalent,
  hireTalentCost,
  inferenceComputeGw,
  inferenceDiscountRatio,
  marketRank,
  modelRank,
  modelScales,
  POLICY_COOLDOWN_DAYS,
  releaseModel,
  researchStatus,
  resolveEvent,
  setCompanyCulture,
  setCompanyStrategy,
  setModelOnline,
  setModelPrice,
  startModel,
  startModelTraining,
  startResearch,
  summarizeModifiers,
  techTree,
  tickStartup,
} from './startup'

function startReadyCompany(name = '星海') {
  const s = foundCompany(name)
  s.pendingEvent = null
  s.speed = 1
  return s
}

test('开局立即触发「新的开始」事件，每个选项均有正负面代价且生效后继续推进', () => {
  const s = foundCompany('星海')
  expect(s.date).toBe('2025-06-20')
  expect(s.pendingEvent?.id).toBe('opening_new_start')
  expect(s.pendingEvent?.title).toBe('新的开始')
  expect(s.speed).toBe(0)
  for (const c of s.pendingEvent!.choices) {
    expect(c.effectTags.some((t) => t.positive)).toBe(true)
    expect(c.effectTags.some((t) => !t.positive)).toBe(true)
  }

  // 未处理事件时时间不推进
  expect(tickStartup(s, 10)).toBe(false)
  expect(s.date).toBe('2025-06-20')

  // 选择「重金锁死集群算力」：总算力 +0.8 GW，现金 -$15 亿
  const picked = resolveEvent(s, 'lock_compute')
  expect(picked?.id).toBe('lock_compute')
  expect(s.pendingEvent).toBeNull()
  expect(s.computeGw).toBe(2.8)
  expect(s.cash).toBe(8_500_000_000)

  // 恢复时间后正常推进，到达 2025-09-15 触发「算力荒与黑市配额」
  s.speed = 1
  s.date = '2025-09-14'
  expect(tickStartup(s, 1)).toBe(true)
  expect(s.date).toBe('2025-09-15')
  expect(s.pendingEvent?.id).toBe('compute_crunch_2025_09')
  expect(s.speed).toBe(0)
})

test('开局为 2025-06-20，100 亿美金、2 GW 算力，自带双上线模型且每日精确结算 API 营收与机房运维', () => {
  const s = startReadyCompany('星海')
  expect(s.date).toBe('2025-06-20')
  expect(daysLeft(s)).toBe(548)
  expect(modelRank(s)).toBe(4)
  expect(s.cash).toBe(10_000_000_000)
  expect(dollars(s.cash)).toBe('$100 亿')
  expect(s.computeGw).toBe(2)
  expect(s.models).toHaveLength(2)
  expect(s.models[0]?.tier).toBe('small')
  expect(s.models[1]?.tier).toBe('medium')

  const snap0 = evaluateCurrentMarket(s)
  expect(snap0.datacenterOpex).toBe(dailyDatacenterOpex(s))
  const beforeCash = s.cash
  tickStartup(s, 1)
  // 单日净现金变化约等于 apiRevenue - datacenterOpex
  expect(s.cash - beforeCash).toBeCloseTo(s.market.dailyApiRevenue - s.market.dailyOpex, -4)
})

test('模型训练按日烧钱、期间占用算力与人才，完成后释放并支持搭载科技加成', () => {
  const open = startReadyCompany('星海')
  const beforeCash = open.cash

  // 模拟已掌握 NSA（耗时 -15%, +2分）与 DAPO（+5分）
  open.completedResearch.push('nsa', 'dapo')

  const plainEst = estimateModelTraining(open, {
    gw: 0.8,
    talent: 2,
    dailyCost: 30_000_000,
    techIds: [],
  })
  const techEst = estimateModelTraining(open, {
    gw: 0.8,
    talent: 2,
    dailyCost: 30_000_000,
    techIds: ['nsa', 'dapo'],
  })
  expect(techEst.totalDays).toBeLessThan(plainEst.totalDays)
  expect(techEst.scoreGain).toBeGreaterThan(plainEst.scoreGain)

  // 启动训练：不一次性扣款，但立即占用 0.8 GW 与 2 人（加上在线推理占用）
  const beforeAvailGw = availableComputeGw(open)
  expect(
    startModelTraining(open, {
      gw: 0.8,
      talent: 2,
      dailyCost: 30_000_000,
      techIds: ['nsa', 'dapo'],
    }),
  ).toBe(true)
  expect(open.cash).toBe(beforeCash)
  expect(availableComputeGw(open)).toBeCloseTo(beforeAvailGw - 0.8, 2)
  expect(availableTalent(open)).toBe(4)

  // 同一时间不能再开第二个训练，但可与科研并行共用剩余算力/人才
  expect(
    canStartModelTraining(open, { gw: 0.4, talent: 1, dailyCost: 10_000_000, techIds: [] }).ok,
  ).toBe(false)
  expect(startResearch(open, 'moba')).toBe(true)
  expect(availableComputeGw(open)).toBeCloseTo(beforeAvailGw - 1.3, 2)
  expect(availableTalent(open)).toBe(2)

  // 推进至训练完成：按日扣除总烧钱，算力与人才释放（仅剩在线推理占用）
  const totalDays = open.training!.totalDays
  const dailyCost = open.training!.dailyCost
  tickStartup(open, totalDays)
  expect(open.training).toBeNull()
  expect(open.pendingRelease).not.toBeNull()
  expect(open.pendingRelease?.techIds).toEqual(['nsa', 'dapo'])
  expect(open.speed).toBe(0)
  expect(open.cash).toBeLessThan(beforeCash - 500_000_000)
  // MoBA (25天) 也已完成释放，人才回归 6 人，可用算力 = 总算力 - 在线推理占用
  expect(availableComputeGw(open)).toBeCloseTo(open.computeGw - inferenceComputeGw(open), 2)
  expect(availableTalent(open)).toBe(6)

  const closed = structuredClone(open)
  const cashBeforeRelease = open.cash
  expect(releaseModel(open, 'open')).toBe(true)
  expect(releaseModel(closed, 'closed')).toBe(true)

  // 发布新模型追加至产品线（不覆盖开局双模型）
  expect(open.models).toHaveLength(3)
  expect(closed.models).toHaveLength(3)
  expect(open.score).toBe(64 + techEst.scoreGain)
  // 闭源发布不再发放旧版一次性巨额买断现金
  expect(closed.cash).toBe(cashBeforeRelease)
  // 开源发布带来更高的社区舆论与自部署生态加成
  expect(open.market.sentiment).toBeGreaterThan(closed.market.sentiment)
  expect(open.share).toBeGreaterThan(closed.share)
  // 防 unused warning
  expect(dailyCost).toBeGreaterThan(0)
})

test('拿到模型榜第一且市占第一即胜利', () => {
  const s = startReadyCompany('星海')
  s.models[1]!.score = 88
  s.score = 88
  s.computeGw = 12
  expect(setModelPrice(s, s.models[0]!.id, 0)).toBe(true)
  expect(setModelPrice(s, s.models[1]!.id, 1)).toBe(true)
  expect(startModel(s, 'small')).toBe(true)
  tickStartup(s, 30)
  expect(releaseModel(s, 'open')).toBe(true)
  expect(modelRank(s)).toBe(1)
  expect(marketRank(s)).toBe(1)
  expect(s.outcome).toBe('won')
})

test('到达 2026-12-20 未双第一则超时', () => {
  const late = startReadyCompany('星海')
  late.date = '2026-12-19'
  tickStartup(late, 5)
  expect(late.date).toBe(deadline)
  expect(late.outcome).toBe('timeout')
})

test('科研一次性扣现金并占用算力和人才，完成后自动释放并解锁下层', () => {
  const s = startReadyCompany('星海')
  expect(researchStatus(s, 'nsa')).toBe('available')
  expect(researchStatus(s, 'moba')).toBe('available')
  expect(researchStatus(s, 'mhc')).toBe('locked')
  expect(researchStatus(s, 'engram')).toBe('locked')
  expect(researchStatus(s, 'rlm')).toBe('locked')
  expect(canStartResearch(s, 'mhc').ok).toBe(false)

  // 并行启动第一层 NSA (5亿, 0.5 GW, 2人, 25天) + DAPO (6亿, 0.6 GW, 2人, 30天)
  const initAvailGw = availableComputeGw(s)
  expect(startResearch(s, 'nsa')).toBe(true)
  expect(startResearch(s, 'dapo')).toBe(true)
  expect(s.cash).toBe(8_900_000_000)
  expect(availableComputeGw(s)).toBeCloseTo(initAvailGw - 1.1, 2)
  expect(availableTalent(s)).toBe(2)

  // 推进 25 天后 NSA 先完成，释放 0.5 GW 和 2 人，解锁 mHC；DAPO 仍在研发
  tickStartup(s, 20)
  expect(researchStatus(s, 'nsa')).toBe('completed')
  expect(researchStatus(s, 'dapo')).toBe('active')
  expect(researchStatus(s, 'mhc')).toBe('available')
  expect(researchStatus(s, 'engram')).toBe('locked')
  expect(availableComputeGw(s)).toBeCloseTo(s.computeGw - 0.6 - inferenceComputeGw(s), 2)
  expect(availableTalent(s)).toBe(4)

  // 再推进 5 天完成 DAPO，算力与人才释放，TTRL 解锁
  tickStartup(s, 5)
  expect(researchStatus(s, 'dapo')).toBe('completed')
  expect(researchStatus(s, 'ttrl')).toBe('available')
  expect(availableComputeGw(s)).toBeCloseTo(s.computeGw - inferenceComputeGw(s), 2)
  expect(availableTalent(s)).toBe(6)

  // 同时研发 MoBA (25天) 与 mHC (35天)，两者都完成后解锁 Engram
  expect(startResearch(s, 'moba')).toBe(true)
  expect(startResearch(s, 'mhc')).toBe(true)
  tickStartup(s, 29)
  expect(researchStatus(s, 'moba')).toBe('completed')
  expect(researchStatus(s, 'mhc')).toBe('completed')
  expect(researchStatus(s, 'engram')).toBe('available')
})

test('选择公司战略与企业文化后叠加正负面修正，并支持 30 天冷却与强行改组', () => {
  const s = startReadyCompany('星海')
  const firstStr = setCompanyStrategy(s, 'research_first')
  const firstCul = setCompanyCulture(s, 'hacker_flat')
  expect(firstStr.ok).toBe(true)
  expect(firstStr.forced).toBe(false)
  expect(firstCul.ok).toBe(true)
  expect(s.strategyCooldownDays).toBe(POLICY_COOLDOWN_DAYS)
  expect(s.cultureCooldownDays).toBe(POLICY_COOLDOWN_DAYS)

  // 冷却期内强行改组战略：扣 $3 亿现金、扣 10 舆论并挂负面热搜
  const cashBeforeReorg = s.cash
  const sentBeforeReorg = s.market.sentiment
  const forcedRes = setCompanyStrategy(s, 'open_ecosystem')
  expect(forcedRes.ok).toBe(true)
  expect(forcedRes.forced).toBe(true)
  expect(s.cash).toBe(cashBeforeReorg - FORCED_REORG_COST)
  expect(s.market.sentiment).toBeCloseTo(sentBeforeReorg - 10, 1)
  expect(s.market.buzzwords.some((b) => b.id === 'forced_reorg')).toBe(true)

  // 切回 research_first 继续校验修正计算
  s.strategyCooldownDays = 0
  expect(setCompanyStrategy(s, 'research_first').ok).toBe(true)
  const mods = companyModifiers(s)
  // 科研耗时 -25% + (-15%) = -40%，科研成本 -20%，评测涨幅 +10%，训练耗时 +15%，训练成本 +15%，闭源收入 -15%
  expect(mods.researchDays).toBe(-0.4)
  expect(mods.researchCost).toBe(-0.2)
  expect(mods.scoreGain).toBe(0.1)
  expect(mods.trainDays).toBe(0.15)
  expect(mods.trainCost).toBe(0.15)
  expect(mods.closedCash).toBe(-0.15)

  const { positives, negatives } = summarizeModifiers(mods)
  expect(positives.length).toBe(3)
  expect(negatives.length).toBe(3)

  // NSA 基础 5亿 / 25天 → 修正后 4亿 / 15天
  const nsa = techTree.find((t) => t.id === 'nsa')!
  expect(effectiveTechCost(s, nsa)).toBe(400_000_000)
  expect(effectiveTechDays(s, nsa)).toBe(15)
  expect(startResearch(s, 'nsa')).toBe(true)
  expect(s.activeResearch[0]?.totalDays).toBe(15)

  // 轻量模型基础 15万 / 30天 → 修正后 172,500 / 35天
  const small = modelScales.find((m) => m.id === 'small')!
  const effSmall = effectiveModelScale(s, small)
  expect(effSmall.cost).toBe(172_500)
  expect(effSmall.days).toBe(35)
})

test('在线推理算力随模型需求动态变化、稀疏科技减负，支持买断算力与按口碑招聘人才', () => {
  const s = startReadyCompany('星海')
  const rawInf = inferenceComputeGw(s)
  expect(rawInf).toBeGreaterThan(0)

  // 点亮 NSA (-18%) 与 Engram (-22%) 后推理算力降低 40%
  s.completedResearch.push('nsa', 'engram')
  expect(inferenceDiscountRatio(s)).toBe(0.4)
  expect(inferenceComputeGw(s)).toBeCloseTo(rawInf * 0.6, 1)

  // 下架所有官方 API 后，在线推理算力归零
  for (const m of s.models) expect(setModelOnline(s, m.id, false)).toBe(true)
  expect(inferenceComputeGw(s)).toBe(0)

  // 咕噜咕噜永久买断算力，价格递增
  const p1 = computeBuyPrice(s, 0.5)
  expect(buyComputeGw(s, 0.5)).toBe(true)
  expect(s.computeGw).toBe(2.5)
  expect(computeBuyPrice(s, 0.5)).toBeGreaterThan(p1)

  // 口碑影响招聘成本：社区圣地 (85) 比 争议缠身 (40) 更便宜
  s.market.sentiment = 85
  const cheapHire = hireTalentCost(s)
  s.market.sentiment = 40
  const expensiveHire = hireTalentCost(s)
  expect(cheapHire).toBeLessThan(expensiveHire)
  expect(hireTalent(s)).toBe(true)
  expect(s.talent).toBe(7)
})

test('全球市场由多模型定价、三层客群与社区舆论驱动，三大巨头随时间动态演进', () => {
  const freeRun = startReadyCompany('星海')
  const premiumRun = startReadyCompany('星海')
  freeRun.computeGw = 12
  premiumRun.computeGw = 12
  for (const s of [freeRun, premiumRun]) {
    s.models[1]!.score = 88
    s.score = 88
  }

  expect(setModelPrice(freeRun, freeRun.models[0]!.id, 0)).toBe(true)
  expect(setModelPrice(freeRun, freeRun.models[1]!.id, 0)).toBe(true)
  expect(setModelPrice(premiumRun, premiumRun.models[0]!.id, 18)).toBe(true)
  expect(setModelPrice(premiumRun, premiumRun.models[1]!.id, 22)).toBe(true)

  tickStartup(freeRun, 16)
  tickStartup(premiumRun, 16)

  // 免费闭源路线：市占率与社区舆论高于高价路线，但 API 营收为 0
  expect(freeRun.share).toBeGreaterThan(premiumRun.share)
  expect(freeRun.market.sentiment).toBeGreaterThan(premiumRun.market.sentiment)
  expect(freeRun.market.dailyApiRevenue).toBe(0)
  expect(premiumRun.market.dailyApiRevenue).toBeGreaterThan(0)
  expect(premiumRun.cash).toBeGreaterThan(freeRun.cash)

  // 到达 2025-08-05 双子座自动发布 Gemini 2.5 Ultra 并降价
  const s = startReadyCompany('星海')
  s.date = '2025-08-04'
  tickStartup(s, 1)
  const gemini = s.market.competitors.find((c) => c.id === 'gemini')!
  expect(gemini.flagship).toBe('Gemini 2.5 Ultra')
  expect(gemini.score).toBe(89)
  expect(gemini.pricePerM).toBe(4)
  expect(s.latestMarketHeadline).toContain('双子座')
})
