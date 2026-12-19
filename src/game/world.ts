// Metres, +Y up. The fixed camera faces -Z.
export const radius = 18
export const beacons = [
  { x: 0, z: 2 },
  { x: -6, z: -2 },
  { x: 8, z: -5 },
  { x: -12, z: 7 },
  { x: 11, z: 10 },
] as const

export interface Input {
  x: number
  z: number
}

export function createWorld() {
  return { x: 0, z: 10, yaw: -0.52, distance: 0, collected: new Set<number>() }
}

export type World = ReturnType<typeof createWorld>

export function step(world: World, input: Input, dt: number) {
  const length = Math.hypot(input.x, input.z)
  if (length > 0) {
    const stride = (7 * dt) / Math.max(1, length)
    const x = world.x + input.x * stride
    const z = world.z + input.z * stride
    const scale = radius / Math.max(radius, Math.hypot(x, z))
    world.distance += Math.hypot(world.x - x * scale, world.z - z * scale)
    world.x = x * scale
    world.z = z * scale
    world.yaw = Math.atan2(-input.x, -input.z)
  }
  beacons.forEach(({ x, z }, index) => {
    if (Math.hypot(x - world.x, z - world.z) < 1.25) world.collected.add(index)
  })
}
