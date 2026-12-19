import { describe, expect, it } from 'vitest'
import { EventBus } from './EventBus'
import { FixedLoop } from './FixedLoop'
import { QualityManager } from './QualityManager'
import { computeViewport } from './Viewport'

describe('engine/core', () => {
  it('computeViewport clamps pixelRatio to dprCap and pixelBudget', () => {
    const standard = computeViewport(1280, 720, 2, { dprCap: 1.5, pixelBudget: 3_072_000 })
    expect(standard.cssWidth).toBe(1280)
    expect(standard.cssHeight).toBe(720)
    expect(standard.pixelRatio).toBe(1.5)
    expect(standard.renderWidth).toBe(1920)
    expect(standard.renderHeight).toBe(1080)

    const cappedByBudget = computeViewport(2560, 1440, 2, { dprCap: 2, pixelBudget: 1_000_000 })
    expect(cappedByBudget.renderWidth * cappedByBudget.renderHeight).toBeLessThanOrEqual(1_050_000)

    const zeroGuard = computeViewport(0, 0, 1)
    expect(zeroGuard.cssWidth).toBe(1)
    expect(zeroGuard.cssHeight).toBe(1)
  })

  it('FixedLoop steps deterministically and caps frame spikes', () => {
    let fixedCount = 0
    let renderCount = 0
    const loop = new FixedLoop(
      {
        onFixedUpdate: () => fixedCount++,
        onRender: () => renderCount++,
      },
      { fixedDt: 1 / 60, maxFrameDt: 0.1, maxSubSteps: 4 },
    )
    loop.start()
    loop.tick(1000)
    expect(fixedCount).toBe(0)
    expect(renderCount).toBe(1)

    // 50 ms frame => 3 fixed steps at 60 Hz
    loop.tick(1050)
    expect(fixedCount).toBe(3)
    expect(renderCount).toBe(2)

    // 2 second tab-switch spike => clamped to 100 ms & capped at maxSubSteps (4)
    loop.tick(3050)
    expect(fixedCount).toBe(7)
    expect(loop.metrics.droppedSteps).toBeGreaterThanOrEqual(1)
    loop.stop()
  })

  it('QualityManager notifies subscribers when switching tier', () => {
    const qm = new QualityManager('high')
    const changes: string[] = []
    const unsub = qm.onChange((p) => changes.push(p.tier))
    qm.setTier('low')
    expect(qm.preset.shadows).toBe(false)
    expect(qm.preset.postProcessing).toBe(false)
    qm.setTier('low')
    unsub()
    qm.setTier('ultra')
    expect(changes).toEqual(['low'])
  })

  it('EventBus emits and unsubscribes cleanly', () => {
    const bus = new EventBus<{ ping: number }>()
    const seen: number[] = []
    const off = bus.on('ping', (v) => seen.push(v))
    bus.emit('ping', 1)
    off()
    bus.emit('ping', 2)
    expect(seen).toEqual([1])
  })
})
