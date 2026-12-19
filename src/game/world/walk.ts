import { MathUtils, type PerspectiveCamera } from 'three/webgpu'

export type Point2 = [number, number]
export type Point3 = [number, number, number]
export type RectBounds = [number, number, number, number]

export interface WalkableRoom {
  hasLift?: boolean
  bounds: RectBounds
  obstacles: RectBounds[]
  height?: ((x: number, z: number) => number) | undefined
}

export interface PlayerController {
  x: number
  z: number
  y: number
  yaw: number
  pitch: number
  zoom: number
  speed: number
  keys: Set<string>
  forward: number
  strafe: number
  mode: string
  door: number
  path: Point2[]
  go(room: WalkableRoom, dest: Point2, target?: Point3 | null, callback?: (() => void) | null): void
  stop(): void
  look(point: readonly [number, number, number], f?: number): void
  turn(dx: number, dy: number): void
  positionCamera(fov: number, seated?: boolean): void
  tick(room: WalkableRoom, dt: number, door: number, footstep: () => void): void
}

const norm = (n: number): number => Math.atan2(Math.sin(n), Math.cos(n))
const length = (a: readonly [number, number], b: readonly [number, number]): number =>
  Math.hypot(a[0] - b[0], a[1] - b[1])

export function walkable(room: WalkableRoom, x: number, z: number): boolean {
  if (room.hasLift !== false && z > -0.31 && Math.abs(x) < 0.691 && z < 0.69) return true
  if (room.hasLift !== false && z >= 0.584 && z <= 2.331 && Math.abs(x) <= 1.171) return true
  const [left, right, back, front] = room.bounds
  if (x < left || x > right || z < back || z > front) return false
  return !room.obstacles.some(([a, b, c, d]) => x >= a && x <= b && z >= c && z <= d)
}

function clear(
  room: WalkableRoom,
  a: readonly [number, number],
  b: readonly [number, number],
): boolean {
  const n = Math.ceil(length(a, b) / 0.016)
  for (let i = 1; i <= n; i++) {
    if (!walkable(room, a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n)) {
      return false
    }
  }
  return true
}

interface RouteNode {
  p: Point2
  prev: RouteNode | null
  cost?: number
}

export function route(room: WalkableRoom, from: Point2, to: Point2): Point2[] {
  if (clear(room, from, to)) return [to]
  const step = 0.195
  const seen = new Map<number, RouteNode>()
  const startNode: RouteNode = { p: from, prev: null, cost: 0 }
  const queue: RouteNode[] = [startNode]
  const code = (a: number, b: number) => a * 1024 + b
  seen.set(0, startNode)
  let best = startNode
  let near = length(from, to)

  for (let q = 0; q < queue.length && q < 38_000; q++) {
    const current = queue[q]!
    const p = current.p
    const ix = Math.round((p[0] - from[0]) / step)
    const iz = Math.round((p[1] - from[1]) / step)
    const dist = length(p, to)
    if (dist < near) {
      near = dist
      best = current
    }
    if (dist <= step * 1.15 && clear(room, p, to)) {
      best = { p: to, prev: current }
      break
    }
    for (const [u, v] of [
      [-1, 0],
      [1, 0],
      [0, 1],
      [0, -1],
    ] as const) {
      const key = code(ix + u, iz + v)
      if (seen.has(key)) continue
      const x = from[0] + (ix + u) * step
      const z = from[1] + (iz + v) * step
      if (!walkable(room, x, z)) continue
      const entry: RouteNode = { p: [x, z], prev: current }
      queue.push(entry)
      seen.set(key, entry)
    }
  }

  const path: Point2[] = []
  for (let node: RouteNode = best; node.prev; ) {
    path.unshift(node.p)
    let n = node.prev
    while (n.prev && clear(room, n.prev.p, node.p)) n = n.prev
    node = n
  }
  return path
}

export function player(camera: PerspectiveCamera): PlayerController {
  let complete: (() => void) | null = null
  let lookAtEnd: Point3 | null = null
  let feet = 0
  let travel = 0

  const me: PlayerController = {
    x: -1.99,
    z: -4.594,
    y: 1.64,
    yaw: -0.347,
    pitch: -0.033,
    zoom: 1,
    speed: 0,
    keys: new Set<string>(),
    forward: 0,
    strafe: 0,
    mode: 'walk',
    door: 0,
    path: [],
    go(room, dest, target = null, callback = null) {
      me.path = route(room, [me.x, me.z], dest)
      if (!me.path.length) return
      lookAtEnd = target ?? null
      complete = callback ?? null
    },
    stop() {
      me.path = []
      complete = null
      lookAtEnd = null
      me.forward = 0
      me.strafe = 0
      me.keys.clear()
    },
    look(point, f = 1) {
      const dx = point[0] - me.x
      const dz = point[2] - me.z
      me.yaw += f * norm(Math.atan2(-dx, -dz) - me.yaw)
      me.pitch += (Math.atan2(point[1] - me.y, Math.hypot(dx, dz)) - me.pitch) * f
    },
    turn(dx, dy) {
      me.yaw -= dx
      me.pitch = MathUtils.clamp(me.pitch - dy, -1.37, 1.38)
    },
    positionCamera(fov, seated = false) {
      const bob = seated ? 0 : Math.min(me.speed, 1)
      camera.position.set(me.x, me.y + Math.sin(feet) * 0.018 * bob, me.z)
      camera.rotation.set(me.pitch, me.yaw, 0.0055 * Math.cos(feet * 0.5) * bob, 'YXZ')
      camera.fov = fov * me.zoom
      camera.updateProjectionMatrix()
    },
    tick(room, dt, door, footstep) {
      const key = (k: string) => Number(me.keys.has(k))
      const forward = me.forward + key('w') - key('s') + key('arrowup') - key('arrowdown')
      const strafe = me.strafe + key('d') - key('a')
      me.turn((key('arrowright') - key('arrowleft')) * dt * 1.82, 0)
      const manual = Math.hypot(forward, strafe)
      let dx = 0
      let dz = 0
      const limit = dt * (key('shift') ? 4.9 : me.path.length ? 3.66 : 2.857)

      if (manual > 0.03 || key('arrowleft') || key('arrowright')) {
        me.path = []
        complete = null
        const normal = Math.max(1, manual)
        dx = ((Math.cos(me.yaw) * strafe - Math.sin(me.yaw) * forward) * limit) / normal
        dz = ((-Math.sin(me.yaw) * strafe - Math.cos(me.yaw) * forward) * limit) / normal
      } else if (me.path.length) {
        const dest = me.path[0]!
        const a = dest[0] - me.x
        const b = dest[1] - me.z
        const d = Math.hypot(a, b)
        let target: Point3 | null = d > 0.0001 ? [me.x + a / d, me.y - 0.064, me.z + b / d] : null
        if (me.path.length === 1 && lookAtEnd && d < (dest[1] > 0 ? 1.95 : 1.36)) {
          target = lookAtEnd
        }
        if (target) me.look(target, 1 - Math.exp(-dt * 6.58))
        if (d < 0.0001) {
          me.path.shift()
          if (!me.path.length) {
            const done = complete
            complete = null
            if (done) {
              done()
              return
            }
          }
        } else {
          dx = a * Math.min(1, limit / d)
          dz = b * Math.min(1, limit / d)
        }
      }

      const can = (x: number, z: number) =>
        walkable(room, x, z) && !(door < 0.802 && Math.abs(z - 0.086) < 0.19)
      const x0 = me.x
      const z0 = me.z
      const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.059))
      for (let i = 0; i < steps; i++) {
        if (can(me.x + dx / steps, me.z)) me.x += dx / steps
        if (can(me.x, me.z + dz / steps)) me.z += dz / steps
      }
      const moved = Math.hypot(me.x - x0, me.z - z0)
      me.speed = MathUtils.damp(me.speed, moved / Math.max(0.001, dt), 15, dt)
      if (moved > 0) {
        feet += moved * 8.5
        travel += moved
        if (travel > 0.763) {
          travel = 0
          footstep()
        }
      }
      const y = 1.64 + (me.z < -0.28 && room.height ? room.height(me.x, me.z) : 0)
      me.y = MathUtils.damp(me.y, y, 16, dt)
    },
  }

  return me
}
