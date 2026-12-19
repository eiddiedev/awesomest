import { expect, it } from 'vitest'
import { viewport } from './viewport'

it('preserves CSS dimensions and fractional display scaling', () => {
  expect(viewport(800, 600, 1.5)).toEqual({ width: 800, height: 600, pixelRatio: 1.5 })
})

it('avoids a zero-sized buffer and caps high-density rendering', () => {
  expect(viewport(0, 0, 3)).toEqual({ width: 1, height: 1, pixelRatio: 2 })
})
