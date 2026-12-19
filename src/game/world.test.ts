import { describe, expect, it } from 'vitest'
import { createClock, tick } from './clock'
import { beacons, createWorld, radius, step } from './world'

describe('rover', () => {
  it('normalizes diagonal input and clamps travel at the rim', () => {
    const world = createWorld()
    step(world, { x: 1, z: 1 }, 1)
    expect(world.distance).toBeCloseTo(7)
    step(world, { x: 1, z: 1 }, 1)
    expect(Math.hypot(world.x, world.z)).toBeCloseTo(radius)
  })
  it('collects each beacon once and starts a fresh round independently', () => {
    const world = createWorld()
    for (const point of beacons) {
      Object.assign(world, point)
      step(world, { x: 0, z: 0 }, tick)
      step(world, { x: 0, z: 0 }, tick)
    }
    expect(world.collected.size).toBe(beacons.length)
    expect(createWorld().collected.size).toBe(0)
  })
  it('produces the same motion across frame rates', () => {
    for (const fps of [30, 60, 120]) {
      const advance = createClock()
      const world = createWorld()
      for (let i = 0; i < fps; i++) advance(1 / fps, (dt) => step(world, { x: 0, z: -1 }, dt))
      expect(world.z).toBeCloseTo(3)
      expect(world.collected.has(0)).toBe(true)
    }
  })
  it('limits the work after a stall to six ticks', () => {
    let count = 0
    const advance = createClock()
    advance(10, () => {
      count++
    })
    expect(count).toBe(6)
  })
})
