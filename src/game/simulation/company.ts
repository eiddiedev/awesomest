export type CompanyStrategyId =
  'open_ecosystem' | 'closed_frontier' | 'research_first' | 'blitz_scale'

export type CompanyCultureId =
  'hacker_flat' | 'military_sprint' | 'academic_open' | 'commercial_discipline'

/** Percentage modifiers (e.g. -0.2 = -20%, +0.35 = +35%). */
export interface PolicyModifiers {
  researchDays: number
  researchCost: number
  trainDays: number
  trainCost: number
  scoreGain: number
  openShare: number
  closedCash: number
}

export interface PolicyEffectLine {
  text: string
  positive: boolean
}

export interface CompanyPolicy<T extends string> {
  id: T
  name: string
  tagline: string
  desc: string
  modifiers: Partial<PolicyModifiers>
  lines: readonly PolicyEffectLine[]
}

export const companyStrategies: readonly CompanyPolicy<CompanyStrategyId>[] = [
  {
    id: 'open_ecosystem',
    name: '开源生态优先',
    tagline: '权重开放 · 开发者席卷全球',
    desc: '向社区开放核心权重与技术报告，用极高开发者粘性快速抢占市场份额。',
    modifiers: {
      openShare: 0.35,
      researchDays: -0.15,
      closedCash: -0.25,
    },
    lines: [
      { text: '开源生态吸引力 +35%', positive: true },
      { text: '科研研发耗时 -15%', positive: true },
      { text: '闭源 API 营收 -25%', positive: false },
    ],
  },
  {
    id: 'closed_frontier',
    name: '闭源旗舰冲顶',
    tagline: '单点押注 · 榜单断层领先',
    desc: '集中算力打磨最强闭源旗舰，凭借榜单绝对领先收取高额 API 溢价。',
    modifiers: {
      closedCash: 0.4,
      scoreGain: 0.15,
      openShare: -0.25,
      trainCost: 0.15,
    },
    lines: [
      { text: '闭源 API 营收 +40%', positive: true },
      { text: '模型评测涨幅 +15%', positive: true },
      { text: '开源生态吸引力 -25%', positive: false },
      { text: '模型训练成本 +15%', positive: false },
    ],
  },
  {
    id: 'research_first',
    name: '底层科研立国',
    tagline: '架构降维 · 科技树高速突破',
    desc: '把预算与算力倾斜给底层架构与新范式攻关，用代际技术差击败对手。',
    modifiers: {
      researchDays: -0.25,
      researchCost: -0.2,
      trainDays: 0.15,
      closedCash: -0.15,
    },
    lines: [
      { text: '科研研发耗时 -25%', positive: true },
      { text: '科研现金成本 -20%', positive: true },
      { text: '模型训练耗时 +15%', positive: false },
      { text: '闭源 API 营收 -15%', positive: false },
    ],
  },
  {
    id: 'blitz_scale',
    name: '闪电迭代扩张',
    tagline: '高频发版 · 抢占市场心智',
    desc: '压缩模型训练与发布周期，以高频版本迭代持续滚雪球扩大声量。',
    modifiers: {
      trainDays: -0.2,
      openShare: 0.15,
      researchCost: 0.2,
      scoreGain: -0.1,
    },
    lines: [
      { text: '模型训练耗时 -20%', positive: true },
      { text: '开源生态吸引力 +15%', positive: true },
      { text: '科研现金成本 +20%', positive: false },
      { text: '模型评测涨幅 -10%', positive: false },
    ],
  },
]

export const companyCultures: readonly CompanyPolicy<CompanyCultureId>[] = [
  {
    id: 'hacker_flat',
    name: '极客扁平',
    tagline: '去层级化 · 代码与实验至上',
    desc: '取消繁冗审批，让一线研究员直接调动集群与核心代码库，激发架构灵感。',
    modifiers: {
      researchDays: -0.15,
      scoreGain: 0.1,
      trainCost: 0.15,
    },
    lines: [
      { text: '科研研发耗时 -15%', positive: true },
      { text: '模型评测涨幅 +10%', positive: true },
      { text: '模型训练成本 +15%', positive: false },
    ],
  },
  {
    id: 'military_sprint',
    name: '战时冲刺',
    tagline: '全员战备 · 死磕终局倒计时',
    desc: '以最高强度并行推进训练与科研，但高强度加班与试错会推高研发开销。',
    modifiers: {
      trainDays: -0.2,
      researchDays: -0.1,
      researchCost: 0.2,
      openShare: -0.15,
    },
    lines: [
      { text: '模型训练耗时 -20%', positive: true },
      { text: '科研研发耗时 -10%', positive: true },
      { text: '科研现金成本 +20%', positive: false },
      { text: '开源生态吸引力 -15%', positive: false },
    ],
  },
  {
    id: 'academic_open',
    name: '学术自由',
    tagline: '顶会驱动 · 吸引顶尖学者',
    desc: '鼓励自由探索与论文发表，大幅压低前沿攻关成本并赢得开源社区好感。',
    modifiers: {
      researchCost: -0.2,
      openShare: 0.15,
      trainDays: 0.15,
    },
    lines: [
      { text: '科研现金成本 -20%', positive: true },
      { text: '开源生态吸引力 +15%', positive: true },
      { text: '模型训练耗时 +15%', positive: false },
    ],
  },
  {
    id: 'commercial_discipline',
    name: '商业铁律',
    tagline: '严控 ROI · 现金流为王',
    desc: '精细核算每一瓦算力与每笔训练账单，但保守的立项流程会拖慢前沿科研。',
    modifiers: {
      closedCash: 0.3,
      trainCost: -0.2,
      researchDays: 0.15,
    },
    lines: [
      { text: '闭源 API 营收 +30%', positive: true },
      { text: '模型训练成本 -20%', positive: true },
      { text: '科研研发耗时 +15%', positive: false },
    ],
  },
]

export function getCompanyModifiers(
  strategyId: CompanyStrategyId | null,
  cultureId: CompanyCultureId | null,
): PolicyModifiers {
  const total: PolicyModifiers = {
    researchDays: 0,
    researchCost: 0,
    trainDays: 0,
    trainCost: 0,
    scoreGain: 0,
    openShare: 0,
    closedCash: 0,
  }
  const policies = [
    companyStrategies.find((p) => p.id === strategyId),
    companyCultures.find((p) => p.id === cultureId),
  ]
  for (const policy of policies) {
    if (!policy) continue
    for (const key of Object.keys(total) as (keyof PolicyModifiers)[]) {
      const delta = policy.modifiers[key]
      if (delta) total[key] = Math.round((total[key] + delta) * 100) / 100
    }
  }
  return total
}

export interface ModifierSummaryItem {
  label: string
  valueText: string
  positive: boolean
}

const modifierMeta: readonly {
  key: keyof PolicyModifiers
  label: string
  lowerIsBetter: boolean
}[] = [
  { key: 'researchDays', label: '科研研发耗时', lowerIsBetter: true },
  { key: 'researchCost', label: '科研现金成本', lowerIsBetter: true },
  { key: 'trainDays', label: '模型训练耗时', lowerIsBetter: true },
  { key: 'trainCost', label: '模型训练成本', lowerIsBetter: true },
  { key: 'scoreGain', label: '模型评测涨幅', lowerIsBetter: false },
  { key: 'openShare', label: '开源生态吸引力', lowerIsBetter: false },
  { key: 'closedCash', label: '闭源 API 营收', lowerIsBetter: false },
]

export function summarizeModifiers(mods: PolicyModifiers): {
  positives: ModifierSummaryItem[]
  negatives: ModifierSummaryItem[]
} {
  const positives: ModifierSummaryItem[] = []
  const negatives: ModifierSummaryItem[] = []
  for (const item of modifierMeta) {
    const val = mods[item.key]
    if (!val) continue
    const pct = Math.round(val * 100)
    const sign = pct > 0 ? '+' : ''
    const positive = item.lowerIsBetter ? val < 0 : val > 0
    const entry: ModifierSummaryItem = {
      label: item.label,
      valueText: `${sign}${pct}%`,
      positive,
    }
    if (positive) positives.push(entry)
    else negatives.push(entry)
  }
  return { positives, negatives }
}
