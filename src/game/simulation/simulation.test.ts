import { expect, test } from 'vitest'
import { due, initial, post, publish, rank, ready, type SimState, step } from './simulation'

function advanceTo(s: SimState, day: number) {
  for (let d = s.day; d < day; d++) step(s)
  expect(s.day).toBe(day)
}

test('默认快进经过 2 日新闻，在掉榜、训练完成、对手提速和验收时暂停', () => {
  const s = initial()
  expect(rank(s)).toBe(2)
  const stops: number[] = []
  for (let day = 2; day <= 15; day++) {
    const users = s.users
    step(s)
    expect(s.day).toBe(day)
    if (s.event) stops.push(day)
    if (day === 2) {
      expect(s.news[0]?.day).toBe(day)
      expect(s.news[0]?.title).toMatch(/Gemini/)
    }
    if (day === 10) expect(rank(s)).toBe(2)
    if (day === 11) expect(rank(s)).toBe(3)
    if (day === 12) expect(s.progress).toBeLessThan(100)
    if (day === 13) expect(s.progress).toBe(100)
    if (day === 14) {
      expect(s.event).toMatch(/提速/)
      expect(s.users).toBeLessThan(users)
    }
  }
  expect(stops).toEqual([11, 13, 14, 15])
  expect(s.event).toMatch(/发布/)
  expect(s.over).toBe(false)
  const lastDay = structuredClone(s)
  step(s)
  expect(s).toEqual(lastDay)
  expect(publish(s)).toBeTruthy()
})

test('预告只能融一次，不能换承诺再拿一笔', () => {
  const s = initial()
  const cash = s.cash
  post(s, 65)
  expect(s.cash).toBeGreaterThan(cash)
  const funded = structuredClone(s)
  post(s, 65)
  post(s, 68)
  expect(s).toEqual(funded)
})

test('分配算力会改变完工时间，优先服务能扛住对手提速', () => {
  const s = initial()
  const balanced = due(s)
  s.plan = 0
  expect(due(s)).toBeGreaterThan(balanced)
  s.plan = 2
  const sprint = due(s)
  expect(sprint).toBeLessThan(balanced)
  advanceTo(s, sprint - 1)
  expect(s.progress).toBeLessThan(100)
  step(s)
  expect(s.progress).toBe(100)

  const service = initial()
  service.plan = 0
  advanceTo(service, 13)
  const users = service.users
  step(service)
  expect(service.users).toBeGreaterThanOrEqual(users)
})

test('发布门槛前不能开榜，登顶也可能因承诺过高损失信任', () => {
  for (const pledge of [65, 68]) {
    const s = initial()
    post(s, pledge)
    const trust = s.trust
    expect(ready(s)).toBe(false)
    expect(publish(s)).toBeUndefined()
    advanceTo(s, due(s))
    const result = publish(s)!
    expect(result.rank).toBe(1)
    expect(result.score).toBe(s.published)
    expect(result.loss).toBe(pledge === 68)
    expect(result.loss ? s.trust < trust : s.trust > trust).toBe(true)
    expect(s.over).toBe(true)
    const finished = structuredClone(s)
    expect(publish(s)).toBeUndefined()
    step(s)
    expect(s).toEqual(finished)
  }
})

test('持续冲刺会在验收前破产，完成训练也不能再发榜或融资', () => {
  const s = initial()
  s.plan = 2
  for (let i = 0; i < 14 && !s.over; i++) step(s)
  expect(s.day < 15 && s.cash <= 0).toBe(true)
  expect(s.over).toBe(true)
  expect(s.event).toMatch(/清算/)
  expect(ready(s)).toBe(true)
  const liquidated = structuredClone(s)
  expect(publish(s)).toBeUndefined()
  post(s, 68)
  step(s)
  expect(s).toEqual(liquidated)
})

test('早完工并持续冲刺两天能兑现 68 分，保持优先服务则只能提前交付', () => {
  const s = initial()
  post(s, 68)
  s.plan = 2
  advanceTo(s, 9)
  expect(s.progress).toBe(100)
  expect(s.tuning).toBe(0)
  advanceTo(s, 11)
  expect(s.tuning).toBe(2)
  expect(publish(s)).toEqual({ score: 68, rank: 1, delta: 0, loss: false })
  const t = initial()
  t.plan = 0
  advanceTo(t, 15)
  expect(ready(t)).toBe(true)
  expect(publish(t)!.rank).toBeGreaterThan(1)
})
