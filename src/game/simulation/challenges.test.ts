import { expect, test } from 'vitest'
import { etching } from '../frontier/etchings'
import { news, projects } from '../frontier/frontierData'
import { additions, millennium, ten } from './challenges'

test('七道千禧年难题与三个特别挑战各自归类，不重复', () => {
  expect(new Set(millennium)).toEqual(
    new Set(['hodge', 'riemann', 'pnp', 'navier', 'poincare', 'yangMills', 'birchSwinnertonDyer']),
  )
  expect(new Set(additions)).toEqual(new Set(['abc', 'kakeya', 'fermatLast']))
  expect(new Set(ten).size).toBe(10)
  for (const k of ten) expect(projects[k]?.options.length).toBe(4)
})

test('数学题库包含可查的题目、背景、题图和一百条独立分支', () => {
  const math = Object.values(projects).filter((p) => p.field === '数学')
  expect(math.length).toBe(30)
  expect(new Set(math.map((x) => x.branch)).size).toBe(7)
  expect(new Set(math.map((x) => x.code)).size).toBe(30)
  const endings = new Set<string>()
  for (const p of math) {
    expect(Boolean(p.question && p.note && p.source?.[0] && p.art)).toBe(true)
    expect(etching(p.art ?? '')).toMatch(/^<svg/)
    expect(new URL(p.source?.[1] ?? '').protocol).toBe('https:')
    expect(p.stamp.startsWith('架空')).toBe(true)
    for (const option of p.options) {
      expect(option.length).toBe(6)
      expect(option.every((line) => typeof line === 'string' && line.trim().length > 0)).toBe(true)
      endings.add(option[2])
    }
  }
  expect(endings.size).toBe(100)
})

test('新闻日期倒序，每篇都可转入对应课题，2018 年开局可重读论文', () => {
  expect(news.length).toBe(11)
  expect(news.filter((n) => n.date <= '2018-12-01').map((n) => n.short)).toEqual([
    '重读《Attention Is All You Need》',
  ])
  for (const [i, n] of news.entries()) {
    expect(!i || news[i - 1]!.date >= n.date).toBe(true)
    expect(Boolean(n.links.length && projects[n.topic])).toBe(true)
    for (const [, url] of n.links) expect(new URL(url).protocol).toBe('https:')
  }
})
