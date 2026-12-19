import { expect, test } from 'vitest'
import {
  advanceRush,
  beats,
  bill,
  coolingFee,
  endingTitles,
  finishRush,
  launchTarget,
  modelBoard,
  money,
  newRush,
  type RushReport,
  type RushState,
  rate,
  rivals,
  rushBoard,
  settleCooling,
} from './rushModel'

const limits: readonly (readonly [number, number])[] = [
  [0, 2],
  [0, 3],
  [0, 2],
  [0, 2],
  [1, 16],
  [0, 2],
]
const play = (moves: number[], rival = 0): RushState =>
  moves.reduce(advanceRush, newRush('测试智能', rival))

function enumerate(s: RushState, visit: (s: RushState, r: RushReport) => void): void {
  if (s.step === limits.length) {
    visit(s, finishRush(s))
    return
  }
  const [lo, hi] = limits[s.step]!
  for (let i = lo; i <= hi; i++) enumerate(advanceRush(s, i), visit)
}

test('每位对手的全部 5,184 种操作都能结算，九种结局各自可达', () => {
  expect(rivals.length).toBe(3)
  expect(new Set(endingTitles).size).toBe(9)
  expect(beats.map((b) => b[0])).toEqual(['pledge', 'gpu', 'train', 'board', 'price', 'channel'])
  for (const [i, rival] of rivals.entries()) {
    const counts = Array<number>(9).fill(0)
    const bets = new Set<number>()
    enumerate(newRush('全路线', i), (s, r) => {
      const q = r.summary
      const rivalEntry = q.board.find((v) => !v.player)!
      expect(rivalEntry.name).toBe(rival.name)
      expect(q.leader).toBe(rivalEntry.index)
      expect(q.rank).toBe(1 + q.board.filter((v) => v.index > q.index).length)
      expect(q.tied).toBe(q.board.some((v) => !v.player && v.index === q.index))
      expect(q.gap).toBe(Math.round((q.index - q.leader) * 10) / 10)
      expect(q.penalty).toBe(Math.min(12, 2 * Math.max(0, s.pledge - s.intelligence)))
      expect(q.price).toBe(s.price)
      expect(q.channel).toBe(s.channel)
      expect(q.quick).toBe(true)
      expect(r.bank).toBe(s.cash)
      expect(r.charge).toBe(s.contract === 'bet' && q.rank > 1 ? 160 : 0)
      expect(r.refund).toBe(s.contract === 'presale' && s.price > 8 ? 70 : 0)
      expect(r.cash).toBe(r.bank + r.gross - bill - r.charge - r.refund)
      expect(r.cash).toBe(rate(s).net - r.charge)
      expect(Number.isInteger(r.cash)).toBe(true)
      expect(r.title).toBe(endingTitles[r.id])
      expect(r.story.length).toBeGreaterThan(0)
      expect(r.cash < 0).toBe(r.id === 3 || r.id === 4)
      expect(q.rank === 1).toBe([0, 1, 2, 3].includes(r.id))
      if (s.contract === 'bet') bets.add(Math.sign(q.gap))
      switch (r.id) {
        case 0:
          expect(q.gap).toBeGreaterThanOrEqual(3)
          break
        case 1:
          expect(q.gap > 0 && q.gap < 3).toBe(true)
          break
        case 2:
          expect(q.tied && q.gap === 0).toBe(true)
          break
        case 3:
        case 4:
          break
        case 5:
          expect(q.penalty).toBeGreaterThan(0)
          break
        case 6:
          expect(!q.penalty && r.cash < 100 && q.intelligence > rivalEntry.intelligence).toBe(true)
          break
        case 7:
          expect(!q.penalty && r.cash >= 100).toBe(true)
          break
        case 8:
          expect(!q.penalty && r.cash < 100 && q.intelligence <= rivalEntry.intelligence).toBe(true)
          break
        default:
          throw new Error(`未知结局 ${r.id}`)
      }
      counts[r.id] = counts[r.id]! + 1
    })
    expect(counts.reduce((a, b) => a + b, 0)).toBe(5184)
    for (const n of counts) expect(n).toBeGreaterThan(0)
    expect(bets).toEqual(new Set([-1, 0, 1]))
  }
})

test('三家竞品在训练后更新，白板仍只显示已经发布的自家模型', () => {
  for (const [rival, { name }] of rivals.entries()) {
    const before = play([0, 2], rival)
    const after = advanceRush(before, 1)
    expect(launchTarget(before).index).toBe(65)
    expect(launchTarget(after).name).toBe(name)
    const listed = rushBoard(after).board
    expect(listed.filter((v) => v.name === name).length).toBe(1)
    expect(listed.find((v) => v.player)?.name).toBe('CHAIR-1')
    expect(listed.some((v) => v.name === 'CHAIR-2')).toBe(false)
    const preview = modelBoard(after).board
    expect(preview.find((v) => v.player)?.name).toBe('CHAIR-2')
    expect(preview.find((v) => v.name === name)?.index).toBe(
      listed.find((v) => v.name === name)?.index,
    )
  }
})

test('按每单位 0.1 亿美元结算，三种渠道的推送、补贴及预售退款只扣一次', () => {
  expect(bill).toBe(100)
  expect(money(160)).toBe('16 亿美元')
  expect(money(12)).toBe('1.2 亿美元')
  const checkpoint = play([1, 3, 1, 1])
  expect(checkpoint.cash).toBe(108 + 45 - 22 + 45)
  const channelCosts = [0, 12, 36] as const
  for (const [channel, loads] of [6, 11, 18].entries()) {
    let previous = Infinity
    for (let p = 1; p <= 16; p++) {
      const s = advanceRush(advanceRush(checkpoint, p), channel)
      const r = finishRush(s)
      expect(r.bank).toBe(checkpoint.cash - channelCosts[channel]!)
      expect(r.cost).toBe(5)
      expect(r.gross).toBe((p - 5) * loads)
      expect(r.refund).toBe(p > 8 ? 70 : 0)
      expect(r.cash).toBe(r.bank + (p - 5) * loads - (p > 8 ? 70 : 0) - 100)
      expect(r.summary.index).toBeLessThan(previous)
      previous = r.summary.index
    }
  }
})

test('失约按智能指数扣分，兑现无罚，扣分上限为 12', () => {
  for (const [pledge, gpu, train, penalty] of [
    [0, 0, 2, 0],
    [1, 0, 1, 4],
    [1, 1, 1, 0],
    [2, 0, 2, 12],
  ] as const) {
    const s = play([pledge, gpu, train, 2, 8, 2])
    const q = finishRush(s).summary
    expect(q.penalty).toBe(penalty)
    expect(Math.round((modelBoard({ ...s, pledge: 0 }).index - q.index) * 10)).toBe(10 * penalty)
  }
})

test('承诺刚好兑现和超额兑现都在训练后加 8 点好评，无承诺或未达标不加', () => {
  for (const [pledge, gpu, train, bonus] of [
    [0, 3, 0, 0],
    [1, 0, 1, 0],
    [1, 1, 1, 8],
    [1, 2, 1, 8],
    [2, 2, 0, 0],
    [2, 3, 0, 8],
  ] as const) {
    const before = play([pledge, gpu])
    const trained = advanceRush(before, train)
    expect(trained.sentiment).toBe(before.sentiment + bonus)
    expect(trained.history.at(-1)?.diff.sentiment ?? 0).toBe(bonus)
    const published = [2, 8, 1].reduce(advanceRush, trained)
    expect(finishRush(published).summary.sentiment).toBe(before.sentiment + bonus + 5)
  }
  const capped = advanceRush({ ...play([1, 1]), sentiment: 97 }, 1)
  expect(capped.sentiment).toBe(100)
  expect(capped.history.at(-1)?.diff.sentiment).toBe(3)
})

test('所有步骤拒绝越界和非整数输入，未完成不能发布，结算后不能追加操作', () => {
  let s = newRush()
  for (const [min, max] of limits) {
    const before = structuredClone(s)
    expect(() => finishRush(s)).toThrow(/Unfinished release/)
    for (const value of [min - 1, max + 1, 1.5, '1', null, undefined, Number.NaN, Infinity]) {
      expect(() => advanceRush(s, value as number)).toThrow(/Invalid release action/)
    }
    expect(s).toEqual(before)
    s = advanceRush(s, min)
  }
  expect(() => advanceRush(s, 0)).toThrow(/Invalid release action/)
})

test('从定价回档与整局重玩互相独立，试算、重放都不写回第一局', () => {
  const base = play([2, 3, 1, 0])
  const snapshot = structuredClone(base)
  const first = advanceRush(advanceRush(base, 3), 1)
  const saved = structuredClone(first)
  const report = finishRush(first)
  const replay = advanceRush(advanceRush(base, 16), 2)
  expect(finishRush(replay).summary.index).not.toBe(report.summary.index)
  expect(replay.history.map((h) => h.value)).toEqual([2, 3, 1, 0, 16, 2])
  const next = newRush('下一局', 2)
  expect(next.rival).toBe(2)
  expect(next.price).toBe(8)
  expect(next.channel).toBe('')
  expect(next.pledge).toBe(0)
  expect(next.hits).toBe(0)
  expect(next.contract).toBeUndefined()
  expect(next.history).toEqual([])
  finishRush(play([0, 0, 2, 1, 9, 0], 2))
  expect(base).toEqual(snapshot)
  expect(first).toEqual(saved)
  expect(finishRush(first)).toEqual(report)
  expect(play(report.history.map((h) => h.value))).toEqual(first)
})

test('液冷需单独启用，三局中两局才降本，回档不会重复扣款', () => {
  const old = play([1, 3, 1])
  expect(() => settleCooling(play([1, 3]), 2)).toThrow()
  expect(() => settleCooling(play([1, 3, 1, 1]), 2)).toThrow()
  for (const n of [-1, 4, 0.5]) expect(() => settleCooling(old, n)).toThrow()
  expect(money(coolingFee)).toBe('2.4 亿美元')
  for (const n of [0, 1, 2, 3]) {
    const s = settleCooling(old, n)
    expect(() => settleCooling(s, n)).toThrow()
    expect(s.step).toBe(3)
    expect(s.cash).toBe(old.cash - 24)
    expect(rate(s).cost).toBe(n >= 2 ? 3 : 5)
    for (const [channel, loads] of [6, 11, 18].entries()) {
      const release = (x: RushState) => finishRush([1, 5, channel].reduce(advanceRush, x))
      const normal = release(old)
      const chilled = release(s)
      expect(chilled.summary.index).toBe(normal.summary.index)
      expect(chilled.cash - normal.cash).toBe((n >= 2 ? 2 * loads : 0) - 24)
      expect(chilled.cooling?.hits).toBe(n)
    }
  }
  expect(old.cash).toBe(131)
  expect(old.cooling).toBeUndefined()
})

test('同一份预售协议在现场发布，降价带来第一名和资金缺口', () => {
  const base = play([1, 3, 1, 1])
  const a = finishRush([5, 2].reduce(advanceRush, base))
  const b = finishRush([1, 2].reduce(advanceRush, base))
  expect([a.summary.index, a.cash, a.summary.rank]).toEqual([71.4, 40, 1])
  expect([b.summary.index, b.cash, b.summary.rank]).toEqual([76.9, -32, 1])
  expect(b.title).toBe('登顶即破产')
})
