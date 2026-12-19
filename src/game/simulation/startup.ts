// Founding campaign. All amounts are whole US dollars, settled once per month.
export const openingDate = '2025-06-01'
export const openingCash = 1_000_000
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

export function foundCompany(company: string) {
  return {
    company,
    date: openingDate,
    cash: openingCash,
    compute: 'none' as 'none' | 'available' | 'used',
    researched: [] as string[],
  }
}
export type Startup = ReturnType<typeof foundCompany>

export const monthLabel = (date: string) => `${date.slice(0, 4)} 年 ${Number(date.slice(5, 7))} 月`
export const runway = (state: Startup) => Math.floor(state.cash / burn)
export const dollars = (value: number) => (value ? `$${value / 10000} 万` : '$0')

// This month's compute is prepaid. Month-end settlement only includes recurring costs.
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
  if (state.cash <= 0) return
  state.compute = 'none'
  const date = new Date(state.date)
  date.setUTCMonth(date.getUTCMonth() + 1)
  state.date = date.toISOString().slice(0, 10)
  state.cash = Math.max(0, state.cash - burn)
}
