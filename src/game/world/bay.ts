import { uniform } from 'three/tsl'
import {
  BoxGeometry,
  type ColorRepresentation,
  type Object3D,
  PlaneGeometry,
  SphereGeometry,
} from 'three/webgpu'
import {
  type BayPreset,
  createGlazingMaterial,
  createHillsMaterial,
  createLightFieldMesh,
  createOceanMaterial,
  createSkyMaterial,
  type LampSpec,
} from '../../engine/render/tsl/BayShaders'
import { batch, box, cyl, flat, group, half, mesh, seed } from './geo'

export type { BayPreset }
export const createBayGlazingMaterial = createGlazingMaterial

export function bay(scene: Object3D, preset: BayPreset = 'default'): (t: number) => void {
  const tick = uniform(0)
  const rng = seed(5644)
  const cityLamps: LampSpec[] = []
  const lamp = (
    x: number,
    y: number,
    z: number,
    color: ColorRepresentation,
    diameter = 0.16,
    power = 1,
    speed = 0,
  ): void => {
    cityLamps.push({ x, y, z, color, diameter, power, speed })
  }

  const amber = 0xffad56
  const ivory = 0xffe4b6
  const ice = 0x9edaff
  const red = 0xff3a18

  const sky = createSkyMaterial(tick, preset)
  const skyDome = mesh(scene, new SphereGeometry(164, 44, 22), sky, 0, 0, 0)
  skyDome.renderOrder = -5

  const ocean = createOceanMaterial(tick, preset)
  mesh(scene, new PlaneGeometry(260, 180), ocean, 0, -4, -58).rotation.x = -half

  // Softly layered, inhabited East Bay hills and the lights at the piers.
  const hills = createHillsMaterial()
  for (let i = 0; i < 3; i++) {
    const g = new PlaneGeometry(244, 1, 380, 1)
    const p = g.attributes.position!
    const z = -112 + i * 16
    for (let j = 0; j < 381; j++) {
      const x = p.getX(j)
      const y =
        1.3 -
        i * 1.27 +
        Math.sin(x * 0.18 + i * 18) * 0.95 +
        Math.cos(x * 0.43 + i * 0.26) * 0.36 +
        Math.sin(x * 0.91) * 0.139 +
        rng() * 0.156
      p.setY(j, y)
      p.setY(j + 381, -4.5)
      const density = 0.5 + 0.48 * Math.sin(x * 0.74) + 0.31 * Math.cos(x * 0.21)
      for (let k = 0; k < 7 * density; k++) {
        lamp(
          x + rng() * 0.66,
          -3.81 + rng() ** 2 * (y + 3.74),
          z + 0.15,
          rng() > 0.24 ? amber : ice,
          0.22 + rng() * 0.49,
          0.105 + rng() * 0.44,
        )
      }
    }
    const hillMesh = mesh(scene, g, hills, 0, 0, z)
    hillMesh.userData.bayLayer = 'hills'
  }
  for (let j = 0; j < 800; j++) {
    const x = (rng() - 0.5) * 137
    lamp(
      x,
      -3.94 + rng() * 0.18,
      -75 + rng() * 2,
      rng() > 0.19 ? amber : ice,
      0.39 + rng() * 0.76,
      0.36 + rng() * 0.88,
    )
  }

  // Vary bay spacing and floor height per building. Bright rooms sit inside
  // contiguous suites, interspersed with dark lift shafts and reflected sky.
  const glazingInstanced = createGlazingMaterial({ instanced: true })
  const glazingStatic = createGlazingMaterial({ instanced: false })
  const blocks = batch(scene, new BoxGeometry(), glazingInstanced, { storeDimensions: true })
  const roof = batch(scene, new BoxGeometry(), flat(0xffffff))

  function tower(
    x: number,
    z: number,
    w: number,
    h: number,
    d: number,
    angle = 0,
    cap = false,
  ): void {
    const top = h - 4
    const paint = rng() > 0.42 ? 0x202b41 : 0x182539
    const slab = (y: number, a: number, b: number, c: number, col: number) =>
      roof.put(x, y, z, a, b, c, col, 0, angle)
    blocks.put(x, h * 0.5 - 4, z, w, h, d, null, 0, angle)
    slab(top, w + 0.015, 0.039, d + 0.016, paint)
    if (h < 2.3) return
    if (cap) {
      slab(top + 0.034, w, 0.019, d, rng() > 0.43 ? 0xffce83 : 0x94d8ff)
      slab(top + 0.07, w, 0.052, d, paint)
      const ht = 0.14 + rng() * 0.36
      blocks.put(x, top + 0.095 + ht / 2, z, w * 0.76, ht, d * 0.71, null, 0, angle)
      slab(top + 0.096 + ht, w * 0.79, 0.044, d * 0.74, paint)
    } else {
      slab(top + 0.056, w * 0.74, 0.09, d * 0.64, paint)
    }
    const post = 0.14 + rng() * 0.66
    slab(top + 0.134 + post * 0.5, 0.019, post, 0.02, 0x23253a)
    if (rng() > 0.59 || cap) {
      const yy = top + 0.14 + post
      slab(yy, 0.038, 0.051, 0.038, red)
      lamp(x, yy, z, red, 0.26, 0.93)
    }
    for (let j = 0; j < 3; j++) {
      const dx = (rng() - 0.5) * w * 0.55
      const dz = (rng() - 0.5) * d * 0.43
      roof.put(
        x + dx,
        top + (cap ? 0.384 : 0.148),
        z + dz,
        w * 0.19,
        0.143 * rng() + 0.089,
        d * 0.24,
        paint,
        0,
        angle,
      )
    }
    if (cap) {
      for (let j = 0; j < 4; j++) {
        const dx = (j < 2 ? -1 : 1) * w * 0.49
        const dz = (j % 2 ? -1 : 1) * d * 0.49
        lamp(
          x + dx * Math.cos(angle) + dz * Math.sin(angle),
          top + 0.057,
          z + dz * Math.cos(angle) - dx * Math.sin(angle),
          ivory,
          0.2,
          0.51,
        )
      }
    }
  }

  for (let i = 0; i < 215; i++) {
    tower((rng() - 0.5) * 133, -76 - rng() * 4, 0.39 + rng(), 0.15 + rng() ** 2 * 1.67, 0.8)
  }
  for (let i = 0; i < 170; i++) {
    const z = -23 - rng() * 27
    const x = (-0.92 + rng() * 0.97) * (-z + 6)
    tower(
      x,
      z,
      0.51 + rng() * 1.19,
      1.18 + rng() ** 1.5 * 6.96,
      0.77 + rng() * 0.82,
      (rng() - 0.5) * 0.89,
      i % 7 === 0,
    )
  }
  for (let i = 0; i < 97; i++) {
    const z = -9 - rng() * 11
    const x = -16 + rng() * 31
    tower(x, z, 0.74 + rng() * 1.17, 0.35 + rng() * 1.77, 0.65 + rng() * 0.78, 0.24)
  }

  // Camera-facing skyline with several setbacks and space around the spire.
  const near: readonly [number, number, number, number, number, number, boolean?][] = [
    [-11.91, -12.21, 1.48, 7.5, 1.77, 0.57, true],
    [-10.98, -12.9, 1.35, 7.73, 1.36, 0.46, true],
    [-8.16, -11.19, 1.11, 5.62, 1.44, -0.23, true],
    [-6.19, -10.92, 1.32, 6.27, 1.5, 0.17],
    [-9.01, -21, 1.86, 7.37, 1.34, 0.29, true],
    [-7.37, -23, 1.73, 6.89, 1.49, -0.38],
    [-6.16, -20, 1.14, 7.7, 1.44, 0.24, true],
    [-2.1, -20.58, 1.17, 7.15, 1.57, 0.19],
    [1.52, -21.2, 1.1, 6.78, 1.17, -0.32, true],
    [0.27, -23.45, 0.99, 7.67, 1.16, -0.32, true],
    [-0.91, -22.22, 0.9, 6.98, 1.21, -0.32],
    [-11.12, -17.79, 1.59, 6.05, 1.7, 0.57, true],
    [11.54, -11.74, 1.53, 5.6, 1.53, -0.19, true],
    [13.44, -14.16, 1.69, 6.67, 1.39, 0.47, true],
    [9.32, -10.42, 1.17, 3.27, 1.51, 0.31],
  ]
  for (const [x, z, w, h, d, angle, cap] of near) {
    tower(x, z, w, h, d, angle, cap)
  }

  const blocksMesh = blocks.end()
  if (blocksMesh) blocksMesh.userData.bayLayer = 'city'
  const roofMesh = roof.end()
  if (roofMesh) roofMesh.userData.bayLayer = 'city'

  const pyramid = group(scene, -3.86, -4, -23.5)
  const spire = cyl(pyramid, glazingStatic, 0.089, 9.54, 0, 4.77, 0, 1.55, 4)
  spire.rotation.y = 0.785
  for (const side of [-1, 1] as const) {
    box(pyramid, glazingStatic, 0.31, 6.66, 0.48, side * 0.51, 3.33, 0)
  }
  cyl(pyramid, flat(0xe6cba4), 0.023, 0.46, 0, 9.75, 0, 0.092, 4).rotation.y = 0.785
  cyl(pyramid, flat(0x253b5a), 0.016, 0.32, 0, 10.065, 0)
  lamp(-3.86, 6.24, -23.5, red, 0.29, 1.12)
  lamp(-3.86, 5.84, -23.4, ivory, 0.56, 0.46)
  scene.add(createLightFieldMesh(cityLamps, tick))

  // West span of the Bay Bridge. The light string actually follows each cable,
  // with two lanes advancing in opposite directions along the upper deck.
  const bridge = group(scene, 11.15, -0.62, -29.02)
  bridge.rotation.y = 0.162
  const iron = batch(bridge, new BoxGeometry(), flat(0xffffff))
  const roadLamps: LampSpec[] = []
  const roadLamp = (
    x: number,
    y: number,
    z: number,
    color: ColorRepresentation,
    diameter = 0.16,
    power = 1,
    speed = 0,
  ): void => {
    roadLamps.push({ x, y, z, color, diameter, power, speed })
  }

  const steel = 0x152341
  const edge = 0x425372
  const span = 9.49
  const top = 3.79
  const width = 0.59

  for (let k = -2; k <= 2; k++) {
    const x = k * span
    for (const b of [-1, 1] as const) {
      const z = b * width
      iron.put(x, -2.07, z, 0.405, 2.63, 0.42, steel)
      iron.put(x, 1.18, z, 0.15, 5.55, 0.158, steel)
      iron.put(x + 0.045, 1.24, z + 0.054, 0.045, 5.36, 0.081, edge)
      iron.put(x, top + 0.125, z, 0.166, 0.086, 0.156, red)
      roadLamp(x, top + 0.14, z + 0.02, red, 0.595, 0.95)
      roadLamp(x, top + 0.14, z + 0.02, ivory, 0.177, 1.2)
      for (let j = 0; j < 6; j++) {
        const y = (j + 0.26) * 0.603
        iron.put(x, y, z + 0.09, 0.078, 0.033, 0.018, 0xffc97a)
        roadLamp(x, y, z + 0.132, amber, 0.228, 0.87)
      }
    }
    for (let j = 0; j < 5; j++) {
      const y = 0.055 + j * 0.71
      iron.put(x, y, 0, 0.166, 0.11, 1.32, steel)
      for (const b of [-1, 1] as const) {
        iron.put(x, y + 0.352, 0, 0.072, 1.312, 0.035, edge, b * 1.014)
      }
    }
    iron.put(x, -1.03, 0, 0.57, 0.32, 1.65, edge)
    iron.put(x, -3.274, 0, 0.76, 0.413, 1.82, steel)
  }

  for (const b of [-1, 1] as const) {
    const z = b * width
    for (let k = -3; k <= 2; k++) {
      const pitch = span / 44
      for (let i = 0; i < 44; i++) {
        const a = i / 44
        const x = k * span + pitch * i
        const y = top - 3.12 * 4 * a * (1 - a)
        const dy = (3.12 * 4 * (2 * a + 1 / 44 - 1)) / 44
        iron.put(x, y / 2, z, 0.012, y, 0.014, edge)
        iron.put(
          x + pitch * 0.5,
          y + dy * 0.5,
          z,
          Math.hypot(pitch, dy) + 0.009,
          0.042,
          0.036,
          steel,
          0,
          0,
          Math.atan2(dy, pitch),
        )
        iron.put(x, -0.131, z, 0.018, 0.335, 0.028, steel, 0, 0, Math.PI * 0.242 * (i % 2 ? 1 : -1))
        if (i % 2 === 0) {
          iron.put(x, y + 0.037, z, 0.041, 0.045, 0.041, 0xffde91)
          roadLamp(x, y + 0.052, z, ivory, i % 4 ? 0.226 : 0.333, 1.12)
        }
        if (i % 3 === 0) {
          iron.put(x, 0.133, z, 0.024, 0.205, 0.024, steel)
          roadLamp(x, 0.239, z, i % 4 ? amber : ivory, 0.385, 0.94)
        }
      }
    }
  }
  iron.put(0, 0, 0, 61, 0.085, 1.21, steel)
  iron.put(0, -0.26, 0, 61, 0.056, 1.21, steel)
  iron.put(0, -0.069, 0.602, 61, 0.013, 0.026, 0x835334)
  iron.end()

  for (let i = 0; i < 244; i++) {
    roadLamp(
      -26 + rng() * 65,
      0.083,
      (i % 2 ? 0.45 : 0.03) + rng() * 0.084,
      i % 2 ? red : ivory,
      0.139 + rng() * 0.088,
      0.54 + rng() * 0.58,
      i % 2 ? 0.365 : -0.41,
    )
  }
  bridge.add(createLightFieldMesh(roadLamps, tick))

  return (t: number) => {
    tick.value = t
  }
}
