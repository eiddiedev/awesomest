import { expect, test } from 'vitest'
import { cue, decisiveFactor, margin, scoreSound } from './cues'
import { rehearsal } from './impact'

const trial = Object.freeze(rehearsal())

test('8F 先展示构成，再依次揭晓震惊、瘫坐和金色爆发', () => {
  expect(cue(-1)).toEqual(['standby'])
  expect(cue(1.2, trial)[0]).toBe('factors')
  expect(cue(2.58, trial)).toEqual(['count', '3'])
  expect(cue(7.71, trial)).toEqual(['score', 64, '震 惊'])
  expect(cue(8.51, trial)).toEqual(['score', 65, '瘫 坐'])
  expect(cue(10.26, trial)[1]).toBe(67)
  expect(cue(10.27, trial)).toEqual(['burst', 68, '仿佛 1 万颗原子弹爆炸'])
  expect(cue(15, trial)).toEqual(['end', 68, '超越榜首 3.0 分'])
  expect(decisiveFactor(trial)).toMatch(/舆情项.*多得 2\.4 分/)
})

test('保持智能指数不变，只调整定价也能落后、追平或超越', () => {
  for (const [price, index, label] of [
    [15.2, 64.9, '瘫坐的竟是我'],
    [15, 65, '追平榜首'],
    [14.5, 65.1, '超越榜首'],
  ] as const) {
    const s = rehearsal({ trial: { price } })
    expect(s.intelligence).toBe(trial.intelligence)
    expect(cue(11, s)).toEqual(['result', index, label])
    expect(margin(s)).toBe(Math.round((index - 65) * 10) / 10)
    if (price === 15.2) expect(decisiveFactor(s)).toMatch(/定价项.*少得 2\.0 分/)
    if (price === 15) expect(decisiveFactor(s)).toMatch(/舆情 .*定价/)
  }
})

test('原榜首及结局随瘫坐指数移动，小数差距不提前兑现', () => {
  for (const [index, phase, verdictText] of [
    [50.2, 'result', '落后榜首 14.6 分'],
    [64.7, 'result', '落后榜首 0.1 分'],
    [64.8, 'result', '追平榜首'],
    [64.9, 'result', '超越榜首 0.1 分'],
    [67.7, 'result', '超越榜首 2.9 分'],
    [67.8, 'burst', '超越榜首 3.0 分'],
    [87.3, 'burst', '超越榜首 22.5 分'],
  ] as const) {
    const s = Object.freeze({
      ...trial,
      leader: 64.8,
      index,
      tied: index === 64.8,
      rank: index < 64.8 ? 2 : 1,
    })
    let prev = 0
    for (let tick = 375; tick < 1027; tick += 1) {
      const [stage, rawN, word] = cue(tick / 100, s)
      const n = Number(rawN)
      expect(stage).toBe('score')
      expect(n >= prev && n < index).toBe(true)
      if (index < 64.8) expect(word).not.toBe('瘫 坐')
      prev = n
    }
    expect(cue(10.27, s).slice(0, 2)).toEqual([phase, index])
    expect(cue(15, s)).toEqual(['end', index, verdictText])
    if (index > 64.8) expect(cue(8.51, s)).toEqual(['score', 64.8, '瘫 坐'])
  }
})

test('高智能输给定价时反转，差 0.1 也不能提前播放瘫坐音效', () => {
  const expensive = rehearsal({ trial: { price: 16 } })
  expect(cue(11, expensive)[2]).toBe('瘫坐的竟是我')
  expect(cue(11, rehearsal({ trial: { intelligence: 50 } }))[2]).toBe('冲榜落败')
  expect(scoreSound(64.9, trial, 64.6)).toEqual(['tick'])
  expect(scoreSound(64.9, trial, 63.9)).toEqual(['count', 64])
  expect(scoreSound(65, trial, 64.9)).toEqual(['count', 65])
  expect(scoreSound(65.1, trial, 65)).toEqual(['tick'])
})
