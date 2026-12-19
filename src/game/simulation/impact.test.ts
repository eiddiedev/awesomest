import { expect, test } from 'vitest'
import { impact, originalTrial, rehearsal, type TrialParams, weights } from './impact'
import { act, info, initial, publish } from './model'

test('技术参考与瘫坐指数分开，提价、降价和舆论翻车分别结算', () => {
  const s = initial('Parallel')
  const before = structuredClone(s)
  const scenarios: [Partial<TrialParams>, number, number][] = [
    [{}, 68, 1],
    [{ price: 4 }, 71.3, 1],
    [{ price: 16 }, 64.7, 2],
    [{ sentiment: 24, heat: 98 }, 57, 6],
  ]
  for (const [trial, index, rank] of scenarios) {
    const t = rehearsal({ ...s, trial })
    expect(t.org).toBe('Parallel')
    expect(t.intelligence).toBe(66)
    expect(t.index).toBe(index)
    expect(t.rank).toBe(rank)
    expect(t.leader).toBe(65)
    expect(t.board.some((v) => v.name === s.current)).toBe(false)
  }
  expect(s).toEqual(before)
  const q = info(s)
  expect(q.board.find((v) => v.player)?.org).toBe('Parallel')
  expect(q.board.find((v) => v.player)?.index).toBe(64.1)
  expect(q.peak).toBe(64.8)
  expect(q.leader).toBe(65)
  expect(q.board.some((v, i) => i > 0 && v.intelligence > q.board[i - 1]!.intelligence)).toBe(true)
})

test('热度放大两极评价，中性舆情不受宣发影响', () => {
  for (const sentiment of [0, 12, 50, 88, 100]) {
    const measure = (heat: number) => impact({ ...originalTrial, sentiment, heat }).index
    expect(Math.sign(measure(100) - measure(0))).toBe(Math.sign(sentiment - 50))
  }
})

test('承诺落空单独扣分，扣分有上限，免费定价与极端参数有界', () => {
  expect(Object.values(weights).reduce<number>((a, b) => a + b, 0)).toBe(100)
  expect(impact({ ...originalTrial, pledge: 65 }).penalty).toBe(0)
  expect(impact({ ...originalTrial, pledge: 68 }).index).toBe(64)
  expect(impact({ ...originalTrial, pledge: 100 }).penalty).toBe(12)
  expect(
    impact({ intelligence: 100, price: 0, sentiment: 100, heat: 100, trust: 100, users: 100 })
      .index,
  ).toBe(100)
  expect(
    impact({ intelligence: 0, price: 30, sentiment: 0, heat: 100, trust: 0, users: 0, pledge: 95 })
      .index,
  ).toBe(0)
  expect(impact({ price: 0 }).affordability).toBe(100)
  expect(impact({ price: 8 }).affordability).toBe(50)
})

test('一位小数相同即并列，智能更高不破同分，后续名次跳过并列项', () => {
  const s = rehearsal({ trial: { price: 15 } })
  expect(s.index).toBe(s.leader)
  expect(s.rank).toBe(1)
  expect(s.tied).toBe(true)
  expect(s.board.slice(0, 3).map((v) => v.rank)).toEqual([1, 1, 3])
})

test('在售模型随价格重排，技术预测保持，试算不改经营发布结果', () => {
  const s = initial('Parallel')
  const before = info(s)
  expect(act(s, 'price', 4).ok).toBe(true)
  expect(info(s).rank).toBe(1)
  expect(info(s).peak).toBe(before.peak)
  expect(info(s).range).toBe(before.range)
  expect(info(s).board[0]?.intelligence).toBe(s.base)
  expect(act(s, 'pledge', 68).ok).toBe(true)
  s.progress = 100
  const copy = structuredClone(s)
  s.trial = { price: 29, trust: 0, heat: 100, sentiment: 0 }
  const r = publish(s, 'social')!
  expect(r).toEqual(publish(copy, 'social'))
  const me = info(s).board.find((v) => v.player)!
  expect(r.index).toBe(me.index)
  expect(r.rank).toBe(me.rank)
  expect(me.penalty).toBe(4)
  expect(s.pledge).toBe(0)
  expect(s.social.mine?.[0]?.pic?.score).toBe(r.index.toFixed(1))
  expect(s.news[0]?.news).toMatch(new RegExp(`瘫坐指数 ${r.index.toFixed(1)}`))
})
