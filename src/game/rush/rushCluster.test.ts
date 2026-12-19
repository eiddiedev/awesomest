import { PerspectiveCamera, Raycaster, Scene, Vector2 } from 'three/webgpu'
import { afterEach, expect, test } from 'vitest'
import { createGPU, createTrain } from './rushCluster'
import type { RushDeviceHandle, RushPointerEventType, RushState } from './rushModel'

const cleanups: (() => void)[] = []
afterEach(() => {
  while (cleanups.length) cleanups.pop()?.()
})

function station(
  factory: (opts: {
    space: { scene: Scene }
    state: Partial<RushState>
    done: (value: number) => void
  }) => RushDeviceHandle,
  state: Partial<RushState> = {},
  aspect = 16 / 9,
) {
  const scene = new Scene()
  const results: number[] = []
  const camera = new PerspectiveCamera(60, aspect, 0.034, 850)
  const gradient = () => ({ addColorStop() {} })
  const context = {
    fillRect() {},
    fillText() {},
    createRadialGradient: gradient,
    createLinearGradient: gradient,
  }
  const previous = globalThis.document
  let unit: RushDeviceHandle
  try {
    ;(globalThis as unknown as { document: unknown }).document = {
      createElement: () => ({ getContext: () => context }),
    }
    unit = factory({
      space: { scene },
      state: Object.freeze(state),
      done: (value) => results.push(value),
    })
  } finally {
    if (previous === undefined) {
      delete (globalThis as unknown as { document?: unknown }).document
    } else {
      ;(globalThis as unknown as { document: unknown }).document = previous
    }
  }
  cleanups.push(() => unit.destroy())
  const { eye, look, fov } = unit.view(aspect)
  camera.position.set(eye[0], eye[1], eye[2])
  camera.lookAt(look[0], look[1], look[2])
  camera.fov = fov
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
  const ray = new Raycaster()
  const ndc = new Vector2()
  function pointer(type: RushPointerEventType, x: number, y: number) {
    ndc.set(x * 2 - 1, 1 - y * 2)
    ray.setFromCamera(ndc, camera)
    unit.pointer(type, ray.ray)
  }
  let now = 0
  return {
    unit,
    scene,
    results,
    pointer,
    step: (dt: number) => {
      now += dt
      unit.tick(now, dt)
    },
  }
}

test('B3 三组开关可由横竖屏射线接通，连续按下只结算一次', () => {
  for (const [rival, order] of [
    [0, [1, 0, 2]],
    [1, [2, 1, 0]],
    [2, [0, 2, 1]],
  ] as const) {
    const portrait = rival === 1
    const { pointer, results, step } = station(createGPU, { rival }, portrait ? 390 / 844 : 16 / 9)
    for (const i of order) {
      const x = 0.5 + (i - 1) * (portrait ? 0.25 : 0.22)
      const y = portrait ? 0.56 : 0.68
      pointer('down', x, y)
      pointer('down', x, y)
      step(1.2)
    }
    step(10)
    expect(results).toEqual([3])
  }
})

test('按错只损失本组，仍可接通后续组；完全超时返回零', () => {
  const manual = station(createGPU)
  for (const key of ['1', '1', '3']) {
    manual.unit.key(key)
    manual.step(1.2)
  }
  expect(manual.results).toEqual([2])
  const idle = station(createGPU)
  for (let i = 0; i < 180; i++) idle.step(0.1)
  expect(idle.results).toEqual([0])
})

test('喝过咖啡后三组分别允许 7.5、6.6、5.7 秒，销毁时取消待结算动作', () => {
  const { unit, step, results, scene } = station(createGPU, { coffee: true })
  for (const limit of [7.5, 6.6, 5.7]) {
    step(limit - 0.01)
    expect(unit.hint()).not.toMatch(/超时/)
    step(0.02)
    expect(unit.hint()).toMatch(/超时/)
    if (limit !== 5.7) step(0.9)
  }
  unit.destroy()
  step(5)
  expect(results).toEqual([])
  expect(scene.children.length).toBe(0)
})

test('调度推杆可在执行前反复调整，执行后锁定所选档位', () => {
  for (const [index, x] of [
    [0, 0.24],
    [1, 0.42],
    [2, 0.59],
  ] as const) {
    const portrait = index === 2
    const { unit, step, pointer, results } = station(createTrain, {}, portrait ? 390 / 844 : 16 / 9)
    const y = portrait ? 0.53 : 0.61
    pointer('down', 0.42, y)
    pointer('move', 0.59, y)
    pointer('move', x, y)
    pointer('up', x, y)
    step(0.45)
    expect(results).toEqual([])
    pointer('down', portrait ? 0.8 : 0.75, y)
    unit.key('arrowleft')
    unit.key('e')
    step(1)
    step(1)
    expect(results).toEqual([index])
  }
})
