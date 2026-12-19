import test from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera} from 'three'
import {player, walkable} from '../tower/walk.js'

// Only the B3 handrails and the rack beside the last cross aisle are needed.
// Rectangles already include the player's clearance, as in datacenter.js.
const hall = {
  bounds: [-12.028, 12.028, -33.606, -.3],
  obstacles: [
    [-2.028, -1.14, -13.245, -2.455],
    [1.14, 2.028, -13.245, -2.455],
    [1.9885, 3.9235, -32.26, -24.7]
  ],
  height(x, z) {
    if (Math.abs(x) > 1.54) return 0
    const distance = Math.min(-z - 2.76, z + 12.94)
    return .128 * Math.max(0, Math.min(7, Math.ceil(distance / .34)))
  }
}

const start = (x, z) => Object.assign(player(new PerspectiveCamera()), {x, z})
const tick = (me, door = 1) => me.tick(hall, 1 / 60, door, () => {})

function arrive(me, [x, z]) {
  for (let frame = 0; frame < 900 && me.path.length; frame++) {
    tick(me)
    assert.ok(walkable(hall, me.x, me.z), '路线进入了障碍物')
  }
  assert.equal(me.path.length, 0, '玩家未能走完规划路线')
  assert.ok(Math.hypot(me.x - x, me.z - z) < .001, '玩家提前结束了行走')
}

test('从 B3 冷却区返回电梯，进入轿厢后只触发一次到达回调', () => {
  // The same destinations as the cooling-area and lift actions in main.js.
  const me = start(0, -29.69)
  let arrivals = 0
  me.go(hall, [0, 1.96], [0, 1.51, -.42], () => arrivals++)
  arrive(me, [0, 1.96])
  tick(me)
  assert.equal(arrivals, 1)
  assert.ok(Math.abs(me.y - 1.64) < .001)
})

test('直线擦过机柜拐角时生成绕行路线，并准确走到终点', () => {
  // The direct segment crosses just 3 cm of the expanded rack corner.
  const me = start(0, -26.71)
  assert.equal(walkable(hall, 2, -24.71), false)
  me.go(hall, [4, -22.71])
  assert.ok(me.path.length > 1, '直线路线穿过了机柜拐角')
  arrive(me, [4, -22.71])
})

test('电梯门未打开时停在门外，开门后继续原路线', () => {
  const me = start(0, -1.79)
  me.go(hall, [0, 1.96])
  for (const door of [0, .8]) {
    for (let frame = 0; frame < 90; frame++) tick(me, door)
    assert.ok(me.z > -.3 && me.z < 0, '应停在门槛前')
    assert.ok(me.path.length > 0, '等待开门时不应取消路线')
  }
  arrive(me, [0, 1.96])
})

test('走上 B3 七级台阶时视角平滑升高，走下另一端回到地面高度', () => {
  const me = start(0, -2.75)
  me.go(hall, [0, -9.66])
  tick(me)
  assert.ok(me.y > 1.64 && me.y < 1.64 + .128, '第一步应缓动升高')
  arrive(me, [0, -9.66])
  assert.ok(Math.abs(me.y - 2.536) < .001)
  me.go(hall, [0, -15])
  arrive(me, [0, -15])
  assert.ok(Math.abs(me.y - 1.64) < .001)
})

test('点击地面后保持水平视线，到达终点时不回头',()=>{
  const me = start(0, -4)
  me.yaw=0
  me.go(hall,[0,-10])
  arrive(me,[0,-10])
  assert.ok(Math.abs(me.pitch)<.08)
  assert.ok(Math.abs(me.yaw)<.01)
})
