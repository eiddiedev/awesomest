import { expect, test } from 'vitest'
import {
  act,
  after,
  day,
  deal,
  expectation,
  funds,
  type GameState,
  info,
  initial,
  ledgerDollars,
  modes,
  publish,
} from './model'

const advance = (s: GameState, n: number) => {
  for (let i = 0; i < n; i++) day(s)
}

test('公司起点、训练预测和逐日结算', () => {
  const s = initial('Parallel', 'compute')
  expect(s.company).toBe('Parallel')
  expect(s.gpu).toBe(1280)
  const { burn, due } = info(s)
  expect(due).toBe('2018-12-12')
  day(s)
  expect(s.cash).toBe(400 - burn)
  expect(s.news[0]?.title).toBe('Echo Live')
  expect(s.event).toBe('')
  advance(s, 9)
  expect(s.event).toMatch(/降到第 3/)
  day(s)
  expect(s.event).toMatch(/训练完成/)
  expect(s.progress).toBe(100)
})

test('融资会稀释股权，签约后本轮无法重复获得资金', () => {
  const s = initial('Parallel')
  const { amount, share } = deal(s)
  expect(act(s, 'deal').ok).toBe(true)
  expect(s.cash).toBe(400 + amount)
  expect(s.shares).toBe(88 - share)
  expect(act(s, 'deal').ok).toBe(false)
  expect(act(s, 'pledge', 68).ok).toBe(true)
  expect(act(s, 'pledge', 65).ok).toBe(false)
  const followers = s.followers
  act(s, 'post', '预告')
  act(s, 'post', '再发一次')
  expect(s.followers).toBe(followers + 511)
})

test('扩容受供电限制，降价会降低短期收入', () => {
  const s = initial('AI', 'cash')
  const income = info(s).income
  expect(act(s, 'price', 4.5).ok).toBe(true)
  expect(info(s).income).toBeLessThan(income)
  for (let i = 0; i < 2; i++) expect(act(s, 'upgrade', 'gpu').ok).toBe(true)
  expect(act(s, 'upgrade', 'gpu').ok).toBe(false)
  expect(act(s, 'upgrade', 'power').ok).toBe(true)
  expect(act(s, 'upgrade', 'gpu').ok).toBe(true)
  expect(s.gpu).toBe(1792)
})

test('无预热时同一款模型因发布方式不同产生不同的预期和信用结算', () => {
  const base = initial('Parallel')
  expect(publish(base, 'quiet')).toBe(null)
  advance(base, 12)
  const values = modes.map((m) => {
    const s = structuredClone(base)
    const target = expectation(s, m)
    const r = publish(s, m.id)!
    expect(r.target).toBe(target)
    expect(s.model).toBe('CHAIR-3')
    expect(s.current).toBe(r.model)
    expect(s.cash).toBe(Math.round((base.cash - m.cost) * 10) / 10)
    expect(publish(s, m.id)).toBe(null)
    expect(Boolean(s.social.mine)).toBe(m.id !== 'quiet')
    return r
  })
  expect(values[0]!.trust).toBeGreaterThan(0)
  expect(values[2]!.trust).toBeLessThan(0)
  expect(values[2]!.intelligence).toBe(values[0]!.intelligence)
  expect(values[0]!.rank).toBe(1)
  expect(values[2]!.rank).toBe(4)
  expect(values[2]!.index).toBeLessThan(values[0]!.index)
  expect(values[2]!.audience).toBe(8 * values[0]!.audience)
})

test('冲刺兑现智能指数 68，进入下一轮后可再签协议和预告', () => {
  const s = initial('Parallel')
  act(s, 'plan', 2)
  act(s, 'pledge', 68)
  act(s, 'deal')
  advance(s, 10)
  const result = publish(s, 'hall')!
  expect(result.score).toBe(68)
  expect(result.trust).toBeGreaterThan(0)
  expect(act(s, 'deal').ok).toBe(true)
  expect(act(s, 'pledge', 71).ok).toBe(true)
  expect(s.social.mine?.[0]?.pic?.intelligence).toBe('68.0')
  expect(s.social.mine?.[0]?.pic?.score).toBe(result.index.toFixed(1))
  expect(result.index).toBe(64.8)
  expect(result.rank).toBe(2)
  expect(s.social.mine?.[0]?.body).toMatch(/瘫坐指数 64.8/)
  advance(s, 12)
  expect(s.date).toBe('2018-12-23')
  expect(info(s).board[0]?.name).toBe('Astra-2')
  expect(info(s).rank).toBe(8)
  expect(info(s).board[7]?.name).toBe('CHAIR-2')
  expect(info(s).peak).toBe(68.7)
  expect(s.next).toBe(after(s.date, 12))
})

test('破产关停后不再接受采购、融资和发布', () => {
  const s = initial('Parallel')
  act(s, 'plan', 2)
  advance(s, 17)
  expect(s.over).toBe(true)
  expect(act(s, 'deal').ok).toBe(false)
  expect(act(s, 'upgrade', 'gpu').ok).toBe(false)
  expect(publish(s, 'quiet')).toBe(null)
})

test('总部账本、美元面值与 API 单价各自使用正确的单位', () => {
  const s = initial('Parallel')
  expect(s.date).toBe('2018-12-01')
  expect(ledgerDollars(s.cash)).toBe(1_000_000)
  expect(s.ledger[0]).toEqual({ date: s.date, label: '创业启动资金', amount: s.cash })
  expect(info(s).board.every((entry) => entry.date && entry.date <= s.date)).toBe(true)
  expect(funds(s.cash)).toBe('100 万美元')
  expect(funds(s.valuation)).toBe('3,125 万美元')
  expect(funds(-1.5)).toBe('−0.375 万美元')
  expect(funds(45, 'full', true)).toBe('+11.25 万美元')
  expect(ledgerDollars(deal(s).amount)).toBe(deal(s).amount * 2_500)
  expect(s.price).toBe(8)
})
