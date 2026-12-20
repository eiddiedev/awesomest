import type { PolicyModifiers } from './company'

export interface TechTrainingBonus {
  scoreBonus?: number
  daysMult?: number
  costMult?: number
  openShareBonus?: number
  closedCashMult?: number
  summary: string
}

export const techTrainingBonuses: Record<string, TechTrainingBonus> = {
  nsa: {
    daysMult: -0.15,
    scoreBonus: 2,
    summary: '耗时 -15% · 评测 +2 分',
  },
  moba: {
    daysMult: -0.12,
    openShareBonus: 2,
    summary: '耗时 -12% · 开源市占 +2%',
  },
  mhc: {
    scoreBonus: 4,
    costMult: -0.1,
    summary: '评测 +4 分 · 烧钱 -10%',
  },
  engram: {
    scoreBonus: 6,
    daysMult: -0.15,
    summary: '评测 +6 分 · 耗时 -15%',
  },
  dapo: {
    scoreBonus: 5,
    summary: '评测 +5 分',
  },
  ttrl: {
    scoreBonus: 6,
    closedCashMult: 0.2,
    summary: '评测 +6 分 · 闭源收入 +20%',
  },
  titans: {
    scoreBonus: 3,
    closedCashMult: 0.15,
    summary: '评测 +3 分 · 闭源收入 +15%',
  },
  llada: {
    daysMult: -0.15,
    openShareBonus: 3,
    summary: '耗时 -15% · 开源市占 +3%',
  },
  huginn: {
    scoreBonus: 5,
    costMult: -0.12,
    summary: '评测 +5 分 · 烧钱 -12%',
  },
  rlm: {
    scoreBonus: 8,
    openShareBonus: 4,
    closedCashMult: 0.25,
    summary: '评测 +8 分 · 开源 +4% · 闭源 +25%',
  },
}

export interface ModelTrainingConfig {
  gw: number
  talent: number
  dailyCost: number
  techIds: readonly string[]
}

export type ModelTier = 'small' | 'medium' | 'flagship'

export interface ModelTrainingEstimate {
  gw: number
  talent: number
  dailyCost: number
  totalDays: number
  totalCost: number
  tier: ModelTier
  tag: string
  scoreGain: number
  openShare: number
  closedCash: number
  closedShare: number
  techIds: string[]
}

export const TRAINING_LIMITS = {
  minGw: 0.2,
  stepGw: 0.1,
  minTalent: 1,
  minDailyCost: 10_000_000,
  maxDailyCost: 120_000_000,
  stepDailyCost: 5_000_000,
} as const

const round1 = (n: number) => Math.round(n * 10) / 10
const round2 = (n: number) => Math.round(n * 100) / 100

export function estimateTraining(
  config: ModelTrainingConfig,
  completedResearch: readonly string[],
  mods: PolicyModifiers,
): ModelTrainingEstimate {
  const gw = Math.max(TRAINING_LIMITS.minGw, round2(config.gw))
  const talent = Math.max(TRAINING_LIMITS.minTalent, Math.round(config.talent))
  const baseDailyCost = Math.max(
    TRAINING_LIMITS.minDailyCost,
    Math.min(TRAINING_LIMITS.maxDailyCost, Math.round(config.dailyCost)),
  )

  const validTechIds = [...new Set(config.techIds)].filter((id) => completedResearch.includes(id))

  let techScore = 0
  let techDaysMult = 0
  let techCostMult = 0
  let techOpenShare = 0
  let techClosedMult = 0

  for (const id of validTechIds) {
    const b = techTrainingBonuses[id]
    if (!b) continue
    techScore += b.scoreBonus ?? 0
    techDaysMult += b.daysMult ?? 0
    techCostMult += b.costMult ?? 0
    techOpenShare += b.openShareBonus ?? 0
    techClosedMult += b.closedCashMult ?? 0
  }

  // Scaling Law: larger compute & daily budget lengthen the run; more talent & techs accelerate it.
  const scaleFactor = gw * (baseDailyCost / 20_000_000)
  const rawDays = Math.max(
    15,
    Math.min(95, Math.round(24 + Math.sqrt(scaleFactor) * 14 - Math.sqrt(talent) * 2.5)),
  )
  const totalDays = Math.max(
    10,
    Math.round(rawDays * Math.max(0.35, 1 + mods.trainDays + techDaysMult)),
  )

  const dailyCost = Math.max(
    5_000_000,
    Math.round(baseDailyCost * Math.max(0.35, 1 + mods.trainCost + techCostMult)),
  )
  const totalCost = dailyCost * totalDays

  // Diminishing-returns Scaling Law score gain + equipped tech breakthroughs
  const computeTerm = (gw * rawDays) ** 0.5
  const budgetTerm = (baseDailyCost / 15_000_000) ** 0.36
  const talentTerm = talent ** 0.34
  const baseScore = Math.max(3, Math.round(computeTerm * budgetTerm * talentTerm * 1.15))
  const scoreGain = Math.max(
    2,
    Math.round((baseScore + techScore) * Math.max(0.4, 1 + mods.scoreGain)),
  )

  const tier: ModelTier =
    totalCost >= 1_800_000_000 || gw >= 1.4
      ? 'flagship'
      : totalCost >= 650_000_000 || gw >= 0.7
        ? 'medium'
        : 'small'
  const tag =
    tier === 'flagship' ? '旗舰 · 万亿级' : tier === 'medium' ? '主力 · 70B+' : '轻量 · 7B'

  const baseOpenShare = Math.max(3, round1(scoreGain * 0.72 + techOpenShare))
  const openShare = Math.max(1, round1(baseOpenShare * Math.max(0.3, 1 + mods.openShare)))

  const baseClosedCash = totalCost * 0.85 + scoreGain * 35_000_000
  const closedCash = Math.max(
    100_000_000,
    Math.round(baseClosedCash * (1 + techClosedMult) * Math.max(0.3, 1 + mods.closedCash)),
  )
  const closedShare = Math.max(1, round1(openShare * 0.35))

  return {
    gw,
    talent,
    dailyCost,
    totalDays,
    totalCost,
    tier,
    tag,
    scoreGain,
    openShare,
    closedCash,
    closedShare,
    techIds: validTechIds,
  }
}
