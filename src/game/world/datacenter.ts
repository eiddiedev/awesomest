// B3 / compute hall. All textures are generated in memory. The grating, cable
// looms, blade housings, heat exchangers and service stairs are actual geometry.
import { uniform } from 'three/tsl'
import {
  BoxGeometry,
  type BufferGeometry,
  CatmullRomCurve3,
  CircleGeometry,
  Color,
  type ColorRepresentation,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  FogExp2,
  Group,
  HemisphereLight,
  InstancedMesh,
  type Material,
  Matrix4,
  MeshBasicNodeMaterial,
  MeshStandardNodeMaterial,
  Object3D,
  PlaneGeometry,
  PointLight,
  Quaternion,
  Scene,
  Shape,
  ShapeGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector3,
} from 'three/webgpu'
import {
  atmosphere,
  cooling,
  floorSurface,
  halo,
  patina,
  rackSkin,
  signage,
  type VolumeSlice,
} from './datacenterMats'
import type { FloorBuildDeps, FloorRoom } from './types'
import type { RectBounds } from './walk'

const H = Math.PI * 0.5
const v = (x: number, y: number, z: number): Vector3 => new Vector3(x, y, z)
const black = 0x11171c
const dark = 0x27313a
const iron = 0x485765
const silver = 0x9ba7a8
const zinc = 0x869495
const copper = 0xb66031
const orange = 0xea8c25
const petrol = 0x156777
const signal = 0xce4125
const frost = 0x9edefa

export function datacenter({ materials }: Partial<FloorBuildDeps> = {}): FloorRoom {
  const scene = new Scene()
  const obstacles: RectBounds[] = []
  scene.name = 'B3 · Exchange hall'
  scene.background = new Color(0x0b151f)
  scene.fog = new FogExp2(0x2b4053, 0.0269)
  scene.environmentIntensity = 0.084

  const time = uniform(0)
  const updates: ((t: number, dt?: number) => void)[] = []
  let serial = 5453
  const rand = () => {
    serial = (Math.imul(serial, 1664525) + 1013904223) >>> 0
    return serial / 4294967296
  }

  const batches = new Map<
    string,
    { g: BufferGeometry; m: Material; instances: [Matrix4, ColorRepresentation][] }
  >()
  const obj = new Object3D()
  const cube = new BoxGeometry(1, 1, 1)
  const tube = new CylinderGeometry(1, 1, 1, 12)
  const ring = new TorusGeometry(1, 0.034, 6, 46)
  const face = new PlaneGeometry()

  const steel = new MeshStandardNodeMaterial({ metalness: 0.54, roughness: 0.37 })
  const satin = new MeshStandardNodeMaterial({ metalness: 0.32, roughness: 0.51 })
  const enamel = new MeshStandardNodeMaterial({ metalness: 0.38, roughness: 0.29 })
  const flat = new MeshBasicNodeMaterial()
  const concrete = materials?.stone?.(6, 2, 0x858680) ?? patina(false)
  const grate = materials?.metal?.(2, 1, 0x6b7377) ?? patina(true)
  const posts = materials?.metal?.(1, 3, 0x90979a) ?? grate
  const aged = materials?.metal?.(1, 1, 0xffffff) ?? patina(true)
  const aprons = materials?.stone?.(1, 1, 0x919694) ?? patina(false)
  const cast = new Set<Material>([satin, grate, posts, aprons, aged])

  const skins = [0, 1, 2, 3].map((i) => rackSkin(i, time))
  const glass = cooling(time)
  const abrasion = patina(true)
  const stencilled = signage('B3', 'COMPUTE HALL', 'deck', 3.48)
  const flares = halo()
  const paint = (hex: number, intensity = 1) => new Color(hex).multiplyScalar(intensity)
  const white = paint(0xe0f4ff, 2.47)
  const yellow = paint(0xffb959, 3.1)

  function put(
    g: BufferGeometry,
    m: Material,
    c: ColorRepresentation,
    x: number,
    y: number,
    z: number,
    w = 1,
    h = 1,
    d = 1,
    rx = 0,
    ry = 0,
    rz = 0,
    q: Quaternion | null = null,
  ): void {
    const key = `${g.id}-${m.id}`
    let entry = batches.get(key)
    if (!entry) {
      entry = { g, m, instances: [] }
      batches.set(key, entry)
    }
    obj.position.set(x, y, z)
    obj.scale.set(w, h, d)
    if (q) obj.quaternion.copy(q)
    else obj.rotation.set(rx, ry, rz)
    obj.updateMatrix()
    entry.instances.push([obj.matrix.clone(), c])
  }

  function finish(): void {
    const tint = new Color()
    for (const { m, g, instances } of batches.values()) {
      const b = new InstancedMesh(g, m, instances.length)
      b.name = `B3 / ${m.name || g.type}`
      for (let i = 0; i < instances.length; i++) {
        const [matrix, c] = instances[i]!
        b.setMatrixAt(i, matrix)
        b.setColorAt(i, tint.set(c))
      }
      b.instanceMatrix.needsUpdate = true
      if (b.instanceColor) b.instanceColor.needsUpdate = true
      b.castShadow = cast.has(m)
      b.receiveShadow = m instanceof MeshStandardNodeMaterial
      scene.add(b)
    }
    batches.clear()
  }

  const box = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: ColorRepresentation,
    m: Material = steel,
    rx = 0,
    ry = 0,
    rz = 0,
  ) => put(cube, m, c, x, y, z, w, h, d, rx, ry, rz)
  const light = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: ColorRepresentation,
  ) => box(x, y, z, w, h, d, c, flat)
  const pipe = (
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    c: ColorRepresentation,
    rx = 0,
    rz = 0,
    m: Material = steel,
  ) => put(tube, m, c, x, y, z, r, h, r, rx, 0, rz)
  const panel = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    m: Material,
    ry = 0,
    rx = 0,
    c: ColorRepresentation = 0xffffff,
  ) => put(face, m, c, x, y, z, w, h, 1, rx, ry)
  const flare = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    c: ColorRepresentation,
    ry = 0,
  ) => panel(x, y, z, w, h, flares, ry, 0, c)
  const block = (x: number, z: number, w: number, d: number, p = 0.28) =>
    obstacles.push([x - w * 0.5 - p, x + w * 0.5 + p, z - d * 0.5 - p, z + d * 0.5 + p])

  const up = v(0, 1, 0)
  function strut(
    a: readonly [number, number, number],
    b: readonly [number, number, number],
    w: number,
    d: number,
    c: ColorRepresentation,
    m: Material = steel,
    round = false,
  ): void {
    const p = v(a[0], a[1], a[2])
    const q = v(b[0], b[1], b[2])
    const center = p.clone().lerp(q, 0.5)
    const length = p.distanceTo(q)
    const orientation = new Quaternion().setFromUnitVectors(up, q.sub(p).normalize())
    put(round ? tube : cube, m, c, center.x, center.y, center.z, w, length, d, 0, 0, 0, orientation)
  }

  const curve = (
    pts: readonly (readonly [number, number, number])[],
    r: number,
    n = 13,
    sides = 6,
  ) =>
    new TubeGeometry(new CatmullRomCurve3(pts.map((p) => v(p[0], p[1], p[2]))), n, r, sides, false)

  const label = (txt: string, sub = '', style = 'white', ratio = 2) =>
    signage(txt, sub, style, ratio)
  const hazard = label('', '', 'hazard', 7)
  const ventilation = label('', '', 'vent', 1)
  const tag = label('CAUTION', 'HIGH VOLTAGE', 'warning', 1.37)
  const valve = label('16.8°C', 'RETURN   /   LOOP 02', 'meter', 1.65)
  const seal = label('FIRE DOOR', 'KEEP CLOSED', 'red', 2)
  const exit = label('EXIT', '↑', 'exit', 2.8)
  const signs = ['A1', 'B1', 'C1', 'D1', 'A2', 'B2', 'C2', 'D2', 'A3', 'B3', 'C3', 'D3'].map(
    (id, i) => label(id, i % 4 < 2 ? 'TRAINING' : 'INFERENCE', 'bay', 1.03),
  )
  const station = label('B3', 'COMPUTE HALL', 'wall', 1.28)
  const noStep = label('WATCH YOUR STEP', '', 'orange', 8)
  const north = label('03', 'CHILLED WATER', 'wall', 1.3)
  const watt = label('04', 'SWITCHGEAR', 'wall', 1.3)
  const floors = floorSurface(time, rand)
  const full = 0xffffff

  const half = 12.4
  const roofY = 8.9
  box(0, -0.139, -17, 24.8, 0.27, 34, 0x1d252a, satin)
  panel(0, 0, -17, 24.8, 34, floors, 0, -H)
  box(0, roofY + 0.11, -17, 24.8, 0.22, 34, 0x262f34, steel)
  box(0, roofY * 0.5, -34.11, 24.8, roofY, 0.22, full, concrete)
  box(0, (roofY + 2.55) * 0.5, 0.12, 1.96, roofY - 2.55, 0.24, full, aprons)
  for (const s of [-1, 1] as const) {
    box(s * (half + 0.98) * 0.5, roofY * 0.5, 0.12, half - 0.98, roofY, 0.24, full, concrete)
    box(s * (half + 0.11), roofY * 0.5, -17, 0.22, roofY, 34, full, concrete)
    box(s * half, 0.29, -17, 0.12, 0.58, 34, 0x374953, satin)
    box(s * half, 1.85, -17, 0.057, 0.14, 34, 0x9d6427, aged)
    box(s * (half + 0.98) * 0.5, 0.21, -0.04, half - 0.98, 0.42, 0.08, dark, satin)
    for (let i = 0; i < 5; i++) {
      const x = s * (1.937 + i * 2.45)
      box(x, 4.633, -0.064, 0.158, 8.63, 0.159, 0xa2acae, posts)
      for (const y of [3.876, 6.099]) box(x, y, -0.119, 0.292, 0.184, 0.148, dark, satin)
      for (let k = 0; k < 3; k++)
        pipe(x + s * (0.153 + 0.155 * k), 4.737, -0.141, 0.042, 8.299, k === 0 ? copper : silver)
    }
    for (const y of [3.671, 3.836, 6.233]) {
      pipe(s * 6.2, y, -0.283, 0.069, 12.4, y < 3.8 ? petrol : zinc, 0, H)
      for (let i = 0; i < 5; i++) pipe(s * (1.962 + i * 2.453), y, -0.283, 0.093, 0.163, iron, 0, H)
    }
    box(s * 3.502, 3.363, -0.235, 1.784, 0.178, 0.37, dark)
    light(s * 3.502, 3.257, -0.301, 1.386, 0.044, 0.141, frost)
    flare(s * 3.502, 3.246, -0.411, 2.083, 1.091, 0x72bde8, Math.PI)
    for (let i = 0; i < 4; i++) {
      const x = s * (2.061 + 2.832 * i)
      box(x, 5.048, -0.162, 2.22, 1.411, 0.212, iron, satin)
      panel(x, 5.048, -0.273, 2.089, 1.321, ventilation, Math.PI)
    }
    panel(s * 3.6, 1.94, -0.012, 2.2, 1.72, station, Math.PI)
    for (let j = 0; j < 8; j++) box(s * half, 3.94, -1.24 - j * 4.3, 0.055, 7.88, 0.043, iron)
  }
  panel(0, 2.93, -0.022, 0.91, 0.327, exit, Math.PI)
  box(0, 0.24, -33.96, 24.8, 0.48, 0.08, dark, satin)

  const top = 0.896
  const rise = top / 7
  const run = 0.34
  const first = 2.76
  const last = 12.94
  const mid = -(first + last) / 2
  const span = last - first - 14 * run

  function height(x: number, z: number): number {
    if (Math.abs(x) > 1.54) return 0
    const d = Math.min(-z - first, last + z)
    return Math.max(0, Math.min(top, Math.ceil(d / run) * rise))
  }

  box(0, top - 0.151, mid, 3.04, 0.294, span, 0x445463, grate)
  panel(0, top, mid, 3.04, span, floors, 0, -H)
  panel(0, top + 0.003, mid - 0.635, 1.832, 0.527, stencilled, 0, -H)
  for (const z of [-15.341, -25.735]) panel(0, 0.003, z, 2.109, 0.606, stencilled, 0, -H)

  for (const end of [1, -1] as const) {
    const start = end > 0 ? -first : -last
    for (let step = 0; step < 7; step++) {
      const z = start - end * (step + 0.5) * run
      const y = (step + 1) * rise
      box(0, y - 0.035, z, 3.08, 0.07, 0.336, 0x95a3af, aged)
      box(0, y - 0.042, z + end * 0.158, 3.04, 0.075, 0.023, silver)
      for (let i = 0; i < 3; i++)
        box(0, y + 0.003, z + end * (0.124 - i * 0.042), 2.97, 0.005, 0.015, i ? dark : 0xe7a82a)
      for (const s of [-1, 1] as const) {
        box(s * 1.241, y + 0.001, z, 0.243, 0.004, 0.238, 0xd49231, aged)
        light(s * 0.995, y - 0.044, z + end * 0.171, 0.306, 0.013, 0.014, frost)
      }
    }
    for (const s of [-1, 1] as const) {
      const a = -end * 7 * run
      const x = s * 1.485
      strut([x, 0.04, start], [x, top - 0.06, start + a], 0.115, 0.203, dark, satin)
      for (const u of [0.07, 0.54, 1]) pipe(x, top * u + 0.502, start + a * u, 0.036, 1.045, silver)
      for (const y of [0.51, 1.02]) {
        strut(
          [x, y, start],
          [x, top + y, start + a],
          0.039,
          0.039,
          y === 0.51 ? zinc : orange,
          y > 0.51 ? abrasion : steel,
          true,
        )
      }
      for (const u of [0, 0.538, 1]) {
        pipe(x, top * u + 0.506, start + a * u, 0.051, 0.108, iron, H + 0.342 * end)
        pipe(x, top * u + 0.967, start + a * u, 0.053, 0.066, zinc)
        box(x, top * u + 0.073, start + a * u, 0.122, 0.126, 0.135, dark)
      }
      for (const u of [0.209, 0.249, 0.289, 0.671, 0.711, 0.751]) {
        pipe(x, top * u + 1.02, start + a * u, 0.041, 0.046, 0x303338, H + 0.362 * end)
      }
      for (const u of [0.192, 0.772]) {
        pipe(x, top * u + 1.02, start + a * u, 0.042, 0.026, 0xecd7a2, H + 0.362 * end)
      }
      for (const u of [0.169, 0.581]) {
        strut(
          [x, top * u + 0.062, start + a * u],
          [x, top * (u + 0.34) + 0.467, start + a * (u + 0.34)],
          0.021,
          0.021,
          iron,
          steel,
          true,
        )
      }
      for (const u of [0, 0.54, 1])
        pipe(x, top * u + 1.017, start + a * u, 0.05, 0.102, dark, H + 0.342 * end)
      pipe(x, 0.531, start, 0.039, 0.98, orange, 0, 0, abrasion)
    }
    panel(0, 0.089, start + end * 0.006, 0.515, 0.064, noStep, end === 1 ? 0 : Math.PI)
  }

  for (const s of [-1, 1] as const) {
    const x = s * 1.485
    block(x + 0.099 * s, mid, 0.328, last - first + 0.05)
    box(x, top - 0.105, mid, 0.11, 0.24, span + 0.06, dark, satin)
    for (let i = 0; i <= 5; i++) {
      const z = mid + span * (i * 0.2 - 0.5)
      pipe(x, top + 0.519, z, 0.033, 1.036, silver)
      box(x, top + 0.062, z, 0.109, 0.133, 0.125, iron)
      pipe(x, top + 1.017, z, 0.052, 0.084, iron, H)
      pipe(x, top + 0.519, z, 0.045, 0.082, dark, H)
      pipe(x, top + 0.961, z, 0.047, 0.046, zinc)
      box(x, top - 0.47, z, 0.139, 0.873, 0.139, iron, satin)
    }
    pipe(x, top + 1.02, mid, 0.039, span, orange, H, 0, abrasion)
    pipe(x, top + 0.51, mid, 0.029, span, zinc, H)
    light(x, top - 0.135, mid, 0.125, 0.031, span - 0.067, frost)
    for (const y of [0.21, 0.36, 0.51]) pipe(x, y, mid, 0.053, span, y < 0.42 ? dark : copper, H)
    for (let i = 0; i < 2; i++) {
      strut(
        [x, 0.092, mid - span / 2 + (i * span) / 2],
        [x, top - 0.16, mid + (i * span) / 2],
        0.059,
        0.062,
        dark,
      )
    }
  }

  const pitch = 0.85
  const count = 8
  const length = count * pitch
  const loom = curve(
    [
      [0, 2.44, 0],
      [0.122, 2.88, 0.02],
      [0.378, 3.17, 0.1],
      [0.611, 3.18, 0.22],
      [0.901, 3.66, 0.24],
    ],
    0.025,
    9,
    5,
  )
  const tail = curve(
    [
      [0, 2.34, 0],
      [0.082, 2.122, -0.066],
      [0.143, 1.221, 0.039],
      [0.134, 0.46, 0.095],
      [0, 0.342, 0.18],
    ],
    0.014,
    8,
    5,
  )
  const endCaps = label('SFO', 'CLUSTER   /   07', 'bay', 1.91)
  const bayZ = [-7.68, -18.08, -28.48] as const

  for (let k = 0; k < 3; k++) {
    for (const s of [-1, 1] as const) {
      for (let outer = 0; outer < 2; outer++) {
        const z0 = bayZ[k]!
        const x = s * (2.956 + outer * 3.97)
        const front = x - s * 0.601
        const back = x + s * 0.601
        const angle = -s * H
        const index = k * 4 + outer * 2 + (s + 1) / 2
        block(x, z0, 1.375, length + 0.2)
        box(x, 0.112, z0, 1.23, 0.224, length + 0.065, black, satin)
        box(x, 2.587, z0, 1.231, 0.123, length + 0.05, 0x323e45, satin)
        box(x, 2.716, z0, 1.08, 0.135, length - 0.089, dark)
        for (const d of [-1, 1] as const) {
          box(x + d * 0.577, 2.776, z0, 0.033, 0.079, length, silver)
          box(x + d * 0.587, 0.18, z0, 0.068, 0.037, length, zinc)
          if (!outer) light(x + d * 0.597, 0.162, z0, 0.038, 0.017, length - 0.081, 0x74b5d8)
        }
        for (let j = 0; j < count; j++) {
          const z = z0 + pitch * (j - (count - 1) * 0.5)
          box(x, 1.391, z, 1.19, 2.338, pitch - 0.011, 0x1b272e, satin)
          panel(front, 1.389, z, 0.785, 2.28, skins[(j + k + outer) % 3]!, angle)
          panel(back, 1.389, z, 0.782, 2.281, skins[3]!, -angle)
          const latch = front - 0.038 * s
          box(front - s * 0.014, 1.397, z - 0.396, 0.07, 2.366, 0.045, dark)
          box(latch, 1.369, z + 0.351, 0.048, 0.306, 0.039, black)
          box(latch - s * 0.027, 1.395, z + 0.351, 0.035, 0.143, 0.036, silver)
          box(front - s * 0.027, 2.49, z, 0.025, 0.068, 0.722, iron)
          for (let u = 0; u < 4; u++)
            box(front - s * 0.016, 0.37 + 0.523 * u, z, 0.043, 0.018, 0.729, 0x415562)
          if (j % 2 === 0) {
            const loomColors = [copper, petrol, 0x253943] as const
            const tailColors = [dark, copper, petrol] as const
            for (let b = 0; b < 3; b++) {
              put(
                loom,
                enamel,
                loomColors[b]!,
                x - s * 0.37,
                0,
                z + b * 0.078,
                1,
                1,
                1,
                0,
                s < 0 ? Math.PI : 0,
              )
              put(
                tail,
                enamel,
                tailColors[b]!,
                back,
                0,
                z - 0.24 + b * 0.041,
                1,
                1,
                1,
                0,
                s < 0 ? Math.PI : 0,
              )
            }
          }
        }
        for (const end of [-1, 1] as const) {
          const z = z0 + end * length * 0.5
          const ry = end === 1 ? 0 : Math.PI
          box(x, 1.392, z, 1.19, 2.351, 0.047, 0xc2d7e4, aged)
          for (const d of [-1, 1] as const)
            box(x + d * 0.546, 1.387, z + end * 0.029, 0.052, 2.351, 0.086, iron)
          box(x, 1.996, z + end * 0.042, 0.906, 0.899, 0.05, black, satin)
          for (const d of [-1, 1] as const) {
            for (const y of [0.317, 1.214, 1.544, 2.464])
              pipe(x + d * 0.482, y, z + end * 0.051, 0.015, 0.049, silver, H)
          }
          for (let n = 0; n < 3; n++)
            box(x - 0.317 + n * 0.317, 0.318, z + end * 0.031, 0.244, 0.031, 0.02, black)
          panel(x, 0.236, z + end * 0.049, 0.761, 0.078, hazard, ry)
          panel(x, 1.993, z + end * 0.07, 0.866, 0.846, signs[index]!, ry)
          panel(x, 0.774, z + end * 0.032, 0.835, 0.7, ventilation, ry)
          panel(x + s * 0.26, 1.34, z + end * 0.033, 0.219, 0.16, tag, ry)
          panel(x - s * 0.216, 1.343, z + end * 0.033, 0.282, 0.147, endCaps, ry)
          box(x, 2.538, z + end * 0.095, 1.066, 0.068, 0.152, dark, satin)
          light(x, 2.508, z + end * 0.151, 0.836, 0.022, 0.075, outer ? yellow : white)
          flare(x, 2.491, z + end * 0.19, 1.51, 0.352, outer ? 0xf99129 : 0x9ed5f2, ry)
          for (const d of [-1, 1] as const) {
            const xx = x + d * 0.497
            box(xx, 0.228, z + end * 0.065, 0.108, 0.42, 0.109, 0xdb8628, aged)
            for (let m = 0; m < 2; m++)
              box(xx, 0.17 + 0.129 * m, z + end * 0.065, 0.11, 0.062, 0.111, black)
          }
        }
      }
    }
  }

  for (const s of [-1, 1] as const) {
    for (const [row, x] of [
      [0, 3.49 * s],
      [1, 7.466 * s],
    ] as const) {
      const side = row === 0 ? s : -s
      for (const d of [-1, 1] as const) {
        box(x + d * 0.307, 3.699, -17, 0.046, 0.171, 33, iron)
        box(x + d * 0.305, 3.639, -17, 0.071, 0.049, 33.01, silver)
      }
      for (let i = 0; i < 81; i++) box(x, 3.641, -0.58 - i * 0.409, 0.583, 0.026, 0.056, zinc)
      const pipeColors = [dark, copper, iron, petrol, black] as const
      for (let i = 0; i < 5; i++)
        pipe(x + (0.106 * i - 0.213), 3.718, -17, 0.052, 33, pipeColors[i]!, H)
      for (let i = 0; i < 8; i++) {
        const z = -2.17 - i * 4.225
        box(x, 3.599, z, 0.799, 0.061, 0.108, dark)
        for (const d of [-1, 1] as const) pipe(x + d * 0.367, 5.295, z, 0.014, 3.377, zinc)
      }
      for (let k = 0; k < 3; k++) {
        const z = bayZ[k]!
        const X = x - side * 1.053
        for (let i = 0; i < 3; i++) {
          const zz = z - 2.36 + 2.36 * i
          box(X, 3.382, zz, 0.231, 0.092, 2.089, dark, satin)
          box(X, 3.424, zz, 0.103, 0.081, 2.01, zinc)
          light(X, 3.328, zz, 0.128, 0.016, 1.96, row ? yellow : white)
          for (const d of [-1, 1] as const)
            box(X + side * 0.538, 3.51, zz + d * 0.766, 1.268, 0.109, 0.039, iron)
        }
      }
      for (let i = 0; i < 2; i++) {
        const X = x + side * (0.691 + 0.345 * i)
        const Y = 4.196 + row * 0.532
        pipe(X, Y, -17, 0.147, 33.96, i ? (s > 0 ? petrol : copper) : silver, H, 0, enamel)
        for (let j = 0; j < 7; j++) {
          const z = -1.132 - j * 5.109
          pipe(X, Y, z, 0.162, 0.234, iron, H)
          for (const a of [-1, 1] as const) pipe(X, Y, z + 0.096 * a, 0.182, 0.049, silver, H)
        }
      }
    }
  }

  const columns = [-3.302, -13.026, -23.31, -31.567] as const
  for (const z of columns) {
    box(0, 7.928, z, 24.7, 0.679, 0.198, 0x435762, posts)
    for (const y of [7.59, 8.252]) box(0, y, z, 24.719, 0.077, 0.522, silver, satin)
    box(0, 6.392, z, 24.6, 0.171, 0.256, zinc, satin)
    for (let i = 0; i < 16; i++) {
      strut(
        [-12.24 + i * 1.53, i % 2 ? 7.583 : 6.438, z],
        [-12.24 + (i + 1) * 1.53, i % 2 ? 6.438 : 7.583, z],
        0.148,
        0.175,
        iron,
      )
    }
    for (const s of [-1, 1] as const) {
      for (const n of [0, 1] as const) {
        const x = s * (4.812 + n * 5.765)
        block(x, z, 0.682, 0.634)
        box(x, 0.286, z, 0.682, 0.576, 0.632, 0xbcc1bc, aprons)
        box(x, 3.883, z, 0.15, 7.766, 0.41, 0xc4d7e2, aged)
        for (const a of [-1, 1] as const) {
          box(x, 3.848, z + a * 0.224, 0.433, 7.696, 0.078, 0xc9d7e1, aged)
          box(x, 0.91, z + a * 0.274, 0.447, 0.742, 0.044, orange, aged)
          panel(x, 0.962, z + a * 0.301, 0.421, 0.133, hazard, a === 1 ? 0 : Math.PI)
          box(x, 1.884, z + a * 0.27, 0.391, 0.485, 0.017, dark)
          panel(x, 1.885, z + a * 0.283, 0.34, 0.261, tag, a === 1 ? 0 : Math.PI)
          strut([x, 5.111, z], [x + a * 1.886, 6.383, z], 0.18, 0.229, iron, satin)
          for (const b of [-1, 1] as const)
            box(x + a * 0.161, 0.391, z + b * 0.229, 0.098, 0.61, 0.096, orange, enamel)
        }
        for (const y of [0.594, 1.298, 4.923, 6.278]) box(x, y, z, 0.505, 0.079, 0.572, dark)
        const X = x - s * 0.245
        box(X, 2.69, z, 0.189, 0.623, 0.196, black)
        light(X - s * 0.103, 2.729, z, 0.075, 0.392, 0.166, n ? frost : yellow)
        for (const a of [-1, 1] as const) {
          flare(
            X - s * 0.152,
            2.731,
            z + a * 0.07,
            1.667,
            1.96,
            n ? 0x93c1eb : 0xf77919,
            a < 0 ? Math.PI - 0.666 * s : 0.666 * -s,
          )
        }
      }
    }
  }

  for (let i = 0; i < 21; i++) {
    const x = i * 1.18 - 11.8
    box(x, 8.622, -17, 0.125, 0.377, 34, iron)
    box(x, 8.449, -17, 0.274, 0.068, 34, 0x586a73)
    if (i % 3 === 0) {
      pipe(x + 0.319, 8.521, -17, 0.094, 34, silver, H)
      pipe(x + 0.552, 8.529, -17, 0.111, 34, copper, H)
    }
  }

  for (const z of [-13.026, -23.31] as const) {
    box(0, 4.523, z, 24.78, 0.177, 1.381, dark, satin)
    for (const a of [-1, 1] as const) {
      const Z = z + a * 0.661
      box(0, 4.611, Z, 24.77, 0.221, 0.072, silver, grate)
      box(0, 4.733, Z, 24.77, 0.093, 0.061, orange, enamel)
      for (let i = 0; i < 19; i++) box(-11.73 + 1.3 * i, 5.148, Z, 0.042, 1.064, 0.053, zinc)
      for (const y of [5.14, 5.684])
        pipe(0, y, Z, 0.039, 24.77, y === 5.14 ? zinc : orange, 0, H, abrasion)
      for (let i = 0; i < 3; i++) {
        const x = (i - 1) * 8.09
        box(x, 4.415, Z, 0.409, 0.142, 0.196, dark, satin)
        light(x, 4.354, Z, 0.282, 0.067, 0.091, yellow)
        flare(x, 4.337, Z + a * 0.101, 1.489, 1.202, 0xff8327, a < 0 ? Math.PI : 0)
      }
    }
    for (const x of [-3.98, -1.99, 0, 1.99, 3.98]) box(x, 4.398, z, 0.077, 0.111, 1.388, zinc)
    for (const a of [-1, 1] as const)
      pipe(0, 4.201, z + a * 0.26, 0.119, 24.8, a === 1 ? copper : iron, 0, H)
  }

  const barrel = new CylinderGeometry(1, 1, 1, 28)
  const elbow = curve(
    [
      [0, 0, 0],
      [0, 0.607, 0],
      [-0.119, 0.929, 0],
      [-0.439, 1.063, 0],
      [-1.239, 1.063, 0],
    ],
    0.176,
    17,
    12,
  )

  for (let k = 0; k < 3; k++) {
    const z0 = bayZ[k]!
    panel(-12.367, 5.398, z0, 3.94, 3.032, north, H)
    panel(12.367, 2.46, z0 + 2.652, 1.534, 1.18, watt, -H)
    for (const a of [-1, 1] as const) {
      const z = z0 + a * 1.722
      const x = -11.077
      block(x, z, 2.638, 2.127)
      box(x, 0.155, z, 2.187, 0.307, 2.136, iron, satin)
      put(barrel, abrasion, 0xc0cdd6, x, 1.61, z, 0.873, 2.667, 0.873)
      for (let i = 0; i < 16; i++) {
        const ang = (Math.PI * i) / 8
        box(x + Math.sin(ang) * 0.874, 1.581, z + Math.cos(ang) * 0.874, 0.017, 2.173, 0.019, iron)
        pipe(x + Math.sin(ang) * 0.851, 2.928, z + Math.cos(ang) * 0.851, 0.026, 0.092, silver)
      }
      for (const y of [0.903, 2.126]) put(barrel, steel, zinc, x, y, z, 0.886, 0.036, 0.886)
      for (let i = 0; i < 18; i++)
        box(
          x + 1.053,
          0.836 + i * 0.087,
          z + 0.141,
          0.037,
          0.013,
          i % 5 === 0 ? 0.116 : 0.055,
          silver,
        )
      flare(x + 1.133, 1.619, z, 0.629, 2.718, 0x3dc9f5, H)
      panel(x + 0.771, 1.534, z + 0.437, 0.241, 0.186, tag, H + 0.54)
      for (const [y, h, r, c] of [
        [0.466, 0.126, 0.901, black],
        [0.58, 0.102, 0.913, silver],
        [2.455, 0.086, 0.885, petrol],
        [2.79, 0.211, 0.925, silver],
        [2.973, 0.12, 0.781, zinc],
        [3.081, 0.151, 0.312, iron],
      ] as const) {
        put(barrel, steel, c, x, y, z, r, h, r)
      }
      put(elbow, enamel, a < 0 ? petrol : signal, x, 3.1, z)
      pipe(x + 0.919, 1.601, z, 0.11, 2.042, black)
      pipe(x + 1.035, 1.603, z, 0.064, 1.722, frost, 0, 0, glass)
      for (const y of [0.721, 2.448]) {
        pipe(x + 1.035, y, z, 0.119, 0.142, silver)
        pipe(x + 0.908, y, z, 0.093, 0.337, iron, 0, H)
      }
      box(x + 0.932, 1.595, z - 0.365, 0.212, 0.367, 0.557, dark)
      panel(x + 1.049, 1.594, z - 0.365, 0.495, 0.295, valve, H)
      for (let i = 0; i < 3; i++)
        pipe(
          x + 0.803 + (i & 1) * 0.077,
          1.745,
          z + 0.612 + i * 0.182,
          0.065,
          3.417,
          i ? iron : copper,
        )
      put(ring, enamel, signal, x + 1.013, 1.368, z + 0.832, 0.189, 0.189, 0.369, 0, H)
      for (const angle of [0, Math.PI / 3, (Math.PI * 2) / 3]) {
        box(x + 1.013, 1.368, z + 0.832, 0.029, 0.37, 0.025, signal, enamel, angle)
      }
      pipe(x + 0.968, 1.368, z + 0.832, 0.047, 0.216, zinc, 0, H)
    }

    box(12.103, 5.413, z0, 0.562, 2.734, 8.68, 0x344554, satin)
    for (let i = 0; i < 7; i++) {
      const z = z0 + (i - 3) * 1.172
      const tone = paint(
        k === 1 ? 0x71b4de : 0xffbd71,
        (i % 4 === 0 ? 0.36 : 1) * (i % 3 === 0 ? 1.58 : 1),
      )
      light(11.815, 5.479, z, 0.049, 2.021, 1.108, tone)
      box(11.736, 5.432, z - 0.569, 0.118, 2.242, 0.086, black)
      for (let j = 0; j < ((i % 4) + 1) * 2; j++) {
        box(11.682, 6.489 - j * 0.113, z, 0.162, 0.057, 1.141, iron, steel, 0, 0, -0.362)
      }
      for (const y of [4.469, 5.793, 6.511]) box(11.699, y, z, 0.224, 0.073, 1.174, zinc)
    }
    box(11.622, 4.287, z0, 0.673, 0.16, 8.805, iron, satin)
    const x = 11.748
    block(x, z0 - 0.931, 1.284, 5.04)
    for (let i = 0; i < 5; i++) {
      const z = z0 + 0.998 - i * 0.98
      box(x, 1.497, z, 1.249, 2.994, 0.978, 0x939c9c, satin)
      box(x - 0.655, 1.54, z, 0.079, 2.675, 0.913, 0x99aeb1, posts)
      panel(x - 0.697, 0.655, z, 0.695, 0.719, ventilation, -H)
      panel(x - 0.698, 2.446, z, 0.337, 0.245, tag, -H)
      box(x - 0.72, 1.626, z - 0.287, 0.063, 0.376, 0.049, black)
      for (let b = 0; b < 3; b++)
        light(x - 0.699, 1.934, z + 0.082 * b, 0.02, 0.043, 0.043, b ? 0x7ac768 : 0xff9729)
    }
  }
  const sidePipeColors = [iron, signal, zinc] as const
  for (const s of [-1, 1] as const) {
    for (let i = 0; i < 3; i++)
      pipe(s * 11.864, 3.369 + i * 0.235, -17, 0.096, 34, sidePipeColors[i]!, H)
  }

  const fan = v(0, 3.697, -33.575)
  const wheel = new Group()
  scene.add(wheel)
  wheel.position.copy(fan)
  const circle = new CircleGeometry(1, 64)
  const perimeter = new TorusGeometry(2.429, 0.164, 14, 76)
  put(perimeter, abrasion, 0x9ca7aa, 0, fan.y, -33.389)
  box(0, fan.y, -33.781, 5.625, 5.527, 0.132, 0x7c9198, posts)
  for (const s of [-1, 1] as const) {
    const x = 2.753 * s
    box(x, 3.268, -33.542, 0.217, 6.497, 0.294, 0x757e81, satin)
    box(x, 0.487, -33.47, 0.631, 0.972, 0.831, 0xb6c2c2, aprons)
    box(x, 0.986, -33.47, 0.724, 0.108, 0.857, dark)
    block(x, -33.533, 0.729, 0.869)
    for (const d of [-1, 1] as const) {
      box(x, fan.y + 1.597 * d, -33.372, 0.116, 1.488, 0.067, orange, abrasion)
      strut(
        [x, fan.y + d * 0.866, -33.486],
        [s * 0.931, fan.y + d * 2.712, -33.486],
        0.134,
        0.111,
        iron,
      )
      panel(s * 2.333, fan.y + d * 2.292, -33.535, 0.349, 0.257, tag)
    }
    box(s * 1.454, 0.692, -33.426, 2.573, 0.627, 0.548, 0x728088, posts)
    panel(s * 1.454, 0.691, -33.142, 1.924, 0.521, ventilation)
    for (const a of [-1, 1] as const) {
      box(s * 1.456 + a * 0.869, 1.148, -33.353, 0.221, 0.162, 0.196, iron)
      light(s * 1.456 + a * 0.869, 1.148, -33.236, 0.176, 0.079, 0.048, yellow)
      flare(s * 1.456 + a * 0.869, 1.148, -33.177, 0.895, 1.377, 0xff5c1b)
    }
  }
  box(0, 6.453, -33.45, 5.804, 0.192, 0.277, zinc)
  box(0, 1.036, -33.45, 5.804, 0.126, 0.277, orange, abrasion)
  for (let i = 0; i < 44; i++) {
    const a = (i * Math.PI) / 22
    pipe(2.423 * Math.sin(a), fan.y + 2.423 * Math.cos(a), -33.219, 0.048, 0.101, iron, H)
  }
  for (let i = 0; i < 3; i++)
    put(ring, steel, dark, 0, fan.y, -33.237, 0.873 + 0.566 * i, 0.873 + 0.566 * i, 0.347)
  for (let i = 0; i < 9; i++) {
    pipe(
      0,
      fan.y - 1.783 + i * 0.444,
      -33.691,
      0.052,
      Math.sqrt(4.905 - (i - 4) * (i - 4) * 0.197) * 2,
      dark,
      0,
      H,
    )
  }
  put(circle, flat, paint(0xffa04b, 3.74), 0, fan.y, -33.699, 2.231, 2.231)
  const fanRadii = [2.282, 2.178, 1.776, 1.252, 0.677] as const
  for (let i = 0; i < 5; i++) {
    const r = fanRadii[i]!
    put(ring, steel, i === 1 ? orange : silver, 0, fan.y, -33.315, r, r, i < 2 ? 4.3 : 0.597)
  }
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6
    box(0, fan.y, -33.353, 0.025, 4.398, 0.033, dark, steel, 0, 0, a)
  }
  pipe(0, fan.y, -33.422, 0.453, 0.462, dark, H)
  pipe(0, fan.y, -33.166, 0.299, 0.118, orange, H)
  pipe(0, fan.y, -33.103, 0.177, 0.037, zinc, H)
  block(0, -33.573, 4.721, 0.993)

  const vane = new Shape()
  vane.moveTo(-0.17, 0.26)
  vane.quadraticCurveTo(-0.35, 1.241, -0.756, 1.945)
  vane.lineTo(0.259, 2.105)
  vane.quadraticCurveTo(0.113, 1.388, 0.074, 0.267)
  vane.closePath()
  const blades = new InstancedMesh(
    new ShapeGeometry(vane, 6),
    new MeshStandardNodeMaterial({ color: 0x192226, metalness: 0.4, side: DoubleSide }),
    10,
  )
  for (let i = 0; i < 10; i++) blades.setMatrixAt(i, new Matrix4().makeRotationZ(i * Math.PI * 0.2))
  blades.instanceMatrix.needsUpdate = true
  wheel.add(blades)
  updates.push((t) => {
    wheel.rotation.z = -0.533 * t
  })

  for (const s of [-1, 1] as const) {
    const x = s * 5.305
    box(x, 1.755, -33.928, 2.592, 3.511, 0.135, black, satin)
    for (const a of [-1, 1] as const) {
      box(x + a * 0.559, 1.612, -33.821, 1.093, 3.221, 0.102, 0x627384, posts)
      box(x + a * 0.548, 2.124, -33.754, 0.414, 0.421, 0.05, black)
      light(x + a * 0.548, 2.132, -33.722, 0.344, 0.363, 0.029, frost)
      box(x + a * 0.552, 1.062, -33.749, 0.83, 0.088, 0.098, iron)
    }
    panel(x, 3.705, -33.8, 0.913, 0.326, exit)
    panel(x - 0.549, 1.528, -33.745, 0.405, 0.203, seal)
    for (const X of [3.521, 7.126, 9.239, 10.982]) {
      pipe(s * X, 4.434, -33.578, 0.264, 8.784, X < 4 ? petrol : iron)
      for (const y of [0.581, 3.421, 6.545]) pipe(s * X, y, -33.578, 0.292, 0.176, zinc)
      block(s * X, -33.582, 0.571, 0.835)
    }
    const signX = s * 8.013
    panel(signX, 1.638, -0.037, 1.462, 0.423, seal, Math.PI)
    for (let i = 0; i < 3; i++) {
      const xx = s * (5.49 + 0.472 * i)
      box(xx, 1.216, -0.248, 0.457, 2.446, 0.489, 0x8d989d, satin)
      panel(xx, 1.879, -0.496, 0.246, 0.18, tag, Math.PI)
      box(xx, 1.017, -0.519, 0.147, 0.277, 0.103, signal)
      pipe(xx, 3.721, -0.126, 0.033, 2.537, zinc)
    }
    block(s * 5.96, -0.273, 1.475, 0.573)
  }

  const cx = -3.101
  const cz = -14.18
  block(cx, cz, 1.261, 0.676)
  for (const z of [cz - 0.269, cz + 0.269]) {
    for (const x of [cx - 0.502, cx + 0.502]) {
      pipe(x, 0.101, z, 0.077, 0.05, black, H)
      box(x, 0.53, z, 0.045, 0.794, 0.045, silver)
    }
  }
  for (const y of [0.222, 0.863]) box(cx, y, cz, 1.219, 0.086, 0.688, signal, enamel)
  for (let i = 0; i < 4; i++) {
    box(cx, 0.317 + i * 0.145, cz, 0.998, 0.126, 0.534, 0x91371d)
    box(cx, 0.328 + i * 0.145, cz + 0.294, 0.804, 0.019, 0.063, silver)
  }
  box(cx, 0.931, cz, 0.578, 0.035, 0.371, dark)
  box(cx, 1.095, cz - 0.176, 0.571, 0.335, 0.027, black, steel, -0.178)
  panel(
    cx,
    1.095,
    cz - 0.155,
    0.542,
    0.3,
    label('RACK A2', 'THERMAL LOAD', 'scope', 1.807),
    0,
    -0.178,
  )
  for (let i = 0; i < 6; i++) {
    for (let j = 0; j < 13; j++) {
      box(cx + (j - 6) * 0.037, 0.953, cz + i * 0.032 - 0.121, 0.03, 0.009, 0.026, black)
    }
  }
  box(cx, 0.95, cz + 0.121, 0.164, 0.006, 0.09, 0x67737b)
  for (let i = 0; i < 3; i++) {
    box(
      cx - 0.394,
      0.914 + i * 0.011,
      cz + 0.066,
      0.176,
      0.009,
      0.257,
      i === 0 ? orange : 0xb8b298,
      satin,
      0,
      0.16 - i * 0.055,
    )
  }
  box(cx - 0.392, 0.953, cz + 0.037, 0.012, 0.012, 0.156, black, steel, 0, 0.312)
  const diagnostic = curve(
    [
      [0, 0, 0],
      [0.241, -0.187, 0.076],
      [0.26, -0.658, 0.095],
      [0.414, -0.892, 0.123],
      [0.544, -0.978, -0.116],
      [0.441, -0.904, -0.289],
      [0.279, -0.781, -0.151],
      [0.396, -0.311, -0.179],
      [0.511, 0.154, -0.193],
    ],
    0.012,
    27,
    6,
  )
  put(diagnostic, enamel, black, cx + 0.248, 0.925, cz - 0.135)
  pipe(cx + 0.442, 1.005, cz + 0.025, 0.055, 0.202, 0xd48326)
  pipe(cx + 0.442, 1.11, cz + 0.025, 0.046, 0.02, black)

  const slices: VolumeSlice[] = []
  for (const z of [-7.332, -17.744, -28.22] as const) {
    if (z > -27) {
      slices.push([11.571, 5.885, z + 1.254, -9.98, -6.16, 4.793, 0xffab57, 0.512])
      slices.push([-10.639, 6.039, z + 0.792, 6.123, -5.86, 1.591, 0x44a4ff, 0.326])
    }
    for (const s of [-1, 1] as const) {
      const X = s * 2.361
      box(X, 7.475, z, 2.608, 0.199, 3.612, iron)
      for (let i = 0; i < 5; i++) {
        const Z = z + (i - 2) * 0.691
        light(X, 7.365, Z, 2.367, 0.044, 0.567, s < 0 ? yellow : white)
        box(X, 7.298, Z - 0.316, 2.603, 0.132, 0.069, dark)
      }
      for (const dx of [-1, 0, 1] as const) box(X + dx * 1.205, 7.294, z, 0.068, 0.151, 3.572, dark)
      if (s < 0 || z < -12) {
        slices.push([
          X,
          7.289,
          z,
          5.28,
          -7.1,
          2.586,
          s === -1 ? 0xffac55 : 0x83c9f5,
          s === -1 ? 1.028 : 0.329,
        ])
      }
    }
  }

  scene.add(atmosphere(slices, time, rand))
  scene.add(new HemisphereLight(0x78bdea, 0x556986, 0.332))
  const key = new DirectionalLight(0xffb975, 1.737)
  key.target.position.set(0.193, 0.172, -15.971)
  key.position.copy(key.target.position).add(v(-12, 17.5, -6.32))
  key.castShadow = true
  Object.assign(key.shadow.camera, {
    left: -21,
    right: 21,
    bottom: -15,
    top: 15,
    near: 0.5,
    far: 46,
  })
  key.shadow.camera.updateProjectionMatrix()
  key.shadow.mapSize.set(2048, 2048)
  key.shadow.bias = -0.0003
  key.shadow.normalBias = 0.012
  key.shadow.autoUpdate = false
  key.shadow.needsUpdate = true
  scene.add(key, key.target)

  function bulb(
    c: ColorRepresentation,
    x: number,
    y: number,
    z: number,
    power: number,
    reach = 13,
  ): void {
    const l = new PointLight(c, power, reach, 2)
    l.position.set(x, y, z)
    scene.add(l)
  }
  bulb(0x389cf1, -1.517, 2.683, -3.146, 8.66)
  bulb(0xff8433, 4.511, 2.724, -3.211, 10.9)
  bulb(0x4ea7ef, 0.276, 2.923, -10.973, 12.8)
  bulb(0x4991ce, -2.291, 3.494, -21.694, 15.4, 21)
  bulb(0xff932e, 1.34, 3.504, -6.523, 9.07, 6.913)
  bulb(0x389fe4, -8.702, 3.583, -12.87, 14, 17)
  bulb(0xff6925, -0.22, 2.734, -32.974, 14.89)
  finish()

  return {
    scene,
    obstacles,
    height,
    bounds: [-12.028, 12.028, -33.606, -0.3],
    update(t: number, dt?: number) {
      time.value = t
      for (const cb of updates) cb(t, dt)
    },
  }
}
