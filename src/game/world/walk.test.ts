import { PerspectiveCamera } from 'three/webgpu'
import { expect, test } from 'vitest'
import { type PlayerController, type Point2, player, type WalkableRoom, walkable } from './walk'

const hall: WalkableRoom = {
  bounds: [-12.028, 12.028, -33.606, -0.3],
  obstacles: [
    [-2.028, -1.14, -13.245, -2.455],
    [1.14, 2.028, -13.245, -2.455],
    [1.9885, 3.9235, -32.26, -24.7],
  ],
  height(x, z) {
    if (Math.abs(x) > 1.54) return 0
    const distance = Math.min(-z - 2.76, z + 12.94)
    return 0.128 * Math.max(0, Math.min(7, Math.ceil(distance / 0.34)))
  },
}

const start = (x: number, z: number): PlayerController =>
  Object.assign(player(new PerspectiveCamera()), { x, z })
const tick = (me: PlayerController, door = 1) => me.tick(hall, 1 / 60, door, () => {})

function arrive(me: PlayerController, [x, z]: Point2) {
  for (let frame = 0; frame < 900 && me.path.length; frame++) {
    tick(me)
    expect(walkable(hall, me.x, me.z)).toBe(true)
  }
  expect(me.path.length).toBe(0)
  expect(Math.hypot(me.x - x, me.z - z)).toBeLessThan(0.001)
}

test('从 B3 冷却区返回电梯，进入轿厢后只触发一次到达回调', () => {
  const me = start(0, -29.69)
  let arrivals = 0
  me.go(hall, [0, 1.96], [0, 1.51, -0.42], () => arrivals++)
  arrive(me, [0, 1.96])
  tick(me)
  expect(arrivals).toBe(1)
  expect(Math.abs(me.y - 1.64)).toBeLessThan(0.001)
})

test('直线擦过机柜拐角时生成绕行路线，并准确走到终点', () => {
  const me = start(0, -26.71)
  expect(walkable(hall, 2, -24.71)).toBe(false)
  me.go(hall, [4, -22.71])
  expect(me.path.length).toBeGreaterThan(1)
  arrive(me, [4, -22.71])
})

test('电梯门未打开时停在门外，开门后继续原路线', () => {
  const me = start(0, -1.79)
  me.go(hall, [0, 1.96])
  for (const door of [0, 0.8]) {
    for (let frame = 0; frame < 90; frame++) tick(me, door)
    expect(me.z > -0.3 && me.z < 0).toBe(true)
    expect(me.path.length).toBeGreaterThan(0)
  }
  arrive(me, [0, 1.96])
})

test('走上 B3 七级台阶时视角平滑升高，走下另一端回到地面高度', () => {
  const me = start(0, -2.75)
  me.go(hall, [0, -9.66])
  tick(me)
  expect(me.y > 1.64 && me.y < 1.64 + 0.128).toBe(true)
  arrive(me, [0, -9.66])
  expect(Math.abs(me.y - 2.536)).toBeLessThan(0.001)
  me.go(hall, [0, -15])
  arrive(me, [0, -15])
  expect(Math.abs(me.y - 1.64)).toBeLessThan(0.001)
})

test('点击地面后保持水平视线，到达终点时不回头', () => {
  const me = start(0, -4)
  me.yaw = 0
  me.go(hall, [0, -10])
  arrive(me, [0, -10])
  expect(Math.abs(me.pitch)).toBeLessThan(0.08)
  expect(Math.abs(me.yaw)).toBeLessThan(0.01)
})
