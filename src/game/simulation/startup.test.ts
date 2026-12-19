import { expect, test } from 'vitest'
import { foundCompany, monthlyCosts, nextMonth, rentCompute, runway, study } from './startup'

test('六月开业，跨年逐月付租，第十次结算后停止', () => {
  const state = foundCompany('新公司')
  expect(monthlyCosts).toEqual({ rent: 100000, payroll: 0, compute: 0 })
  for (let i = 0; i <= 10; i++) {
    expect(state.date).toBe(new Date(Date.UTC(2025, 5 + i, 1)).toISOString().slice(0, 10))
    expect(state.cash).toBe(1000000 - i * 100000)
    expect(runway(state)).toBe(10 - i)
    nextMonth(state)
  }
  expect(state.date).toBe('2026-04-01')
  expect(state.cash).toBe(0)
})

test('预付一个月算力，不能重扣、跳过前置或重复点亮', () => {
  const state = foundCompany('新公司')
  expect(study(state, 'attention')).toBe(false)
  expect(rentCompute(state)).toBe(true)
  expect(state.cash).toBe(900000)
  expect(rentCompute(state)).toBe(false)
  expect(study(state, 'decoder')).toBe(false)
  expect(study(state, 'attention')).toBe(true)
  expect(study(state, 'heads')).toBe(false)
  expect(rentCompute(state)).toBe(false)
  nextMonth(state)
  expect(state.cash).toBe(800000)
  expect(state.compute).toBe('none')
  expect(state.researched).toEqual(['attention'])
  expect(rentCompute(state)).toBe(true)
  expect(study(state, 'attention')).toBe(false)
  expect(study(state, 'heads')).toBe(true)
})
test('闲置算力也会到期，不自动续租，不动用本月房租', () => {
  const state = foundCompany('新公司')
  rentCompute(state)
  nextMonth(state)
  expect(study(state, 'attention')).toBe(false)
  nextMonth(state)
  expect(state.cash).toBe(700000)
  state.cash = 100000
  expect(rentCompute(state)).toBe(false)
  expect(state.cash).toBe(100000)
})
