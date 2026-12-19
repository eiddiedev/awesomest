import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import {
  AdditiveBlending,
  BoxGeometry,
  BufferGeometry,
  Color,
  type ColorRepresentation,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  Euler,
  Float32BufferAttribute,
  FogExp2,
  type Group,
  HemisphereLight,
  type Material,
  MathUtils,
  Mesh,
  MeshStandardNodeMaterial,
  PlaneGeometry,
  PointLight,
  Quaternion,
  Scene,
  type Texture,
  Vector3,
} from 'three/webgpu'
import type { MaterialLibrary, PbrMaterialKey } from '../../engine/core/AssetManager'
import { type RehearsalSummary, rehearsal } from '../simulation/impact'
import type { AudienceLayout } from './audience'
import { type BatchBuilder, batch, flat, gradient, group, halo, panel, seed, tex } from './geo'
import { makeShow, type ShowController, type ShowFrameResult } from './theatreShow'
import type { CinematicShot, FloorBuildDeps, FloorRoom } from './types'

const PI = Math.PI
const H = PI / 2
const REAR = 16
const RISE = 0.17
const HEIGHT = 10 * RISE
const PITCH = 1.06
const START = -0.33
const rampEnd = START + PITCH * 10
const clamp = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v))
const level = (z: number): number => clamp((z - START) / PITCH, 0, 10) * RISE

const layout: AudienceLayout = {
  count: 12,
  z: (i) => START + (i + 0.5) * PITCH,
  height: (i) => (i + 0.5) * RISE,
  x: (i) => 1.28 + i * 0.66,
  yaw: (x) => x * 0.012,
}

const gold = 0xffca82
const ice = 0xb4cbff
const blue = 0x618cff
const floorHeight = (_x: number, z: number): number => level(z + REAR) - HEIGHT
const tint = (
  color: ColorRepresentation,
  roughness = 0.62,
  metalness = 0.13,
): MeshStandardNodeMaterial => new MeshStandardNodeMaterial({ color, roughness, metalness })

const UP = new Vector3(0, 1, 0)

function install(
  root: Group,
  materials: Partial<MaterialLibrary> | undefined,
  show: ShowController,
): void {
  const glow = halo()
  const rng = seed(819)
  const batches: { b: BatchBuilder; cast: boolean }[] = []

  function collect(geo: BufferGeometry, mat: Material, cast = false) {
    const b = batch(root, geo, mat)
    batches.push({ b, cast })
    return b.put
  }

  const cube = (mat: Material, cast = false) => collect(new BoxGeometry(), mat, cast)
  const surface = (
    name: PbrMaterialKey,
    x: number,
    y: number,
    color: ColorRepresentation = 0xffffff,
  ) => materials?.[name]?.(x, y, color) ?? tint(color)

  const steel = cube(tint(0xffffff, 0.37, 0.39))
  const shell = cube(tint(0xffffff, 0.74, 0.08))
  const wall = cube(surface('walnut', 0.5, 4))
  const stone = cube(surface('stone', 3, 3))
  const cloth = cube(surface('fabric', 3, 5))
  const lit = cube(flat(0xffffff))
  const cylinder = collect(new CylinderGeometry(1, 1, 1, 10), tint(0xffffff, 0.37, 0.51))
  const lens = collect(new CylinderGeometry(1, 1, 1, 18), flat(0xffffff))
  const soft = collect(
    new PlaneGeometry(),
    flat(0xffffff, {
      map: glow,
      transparent: true,
      blending: AdditiveBlending,
      opacity: 0.31,
      depthWrite: false,
    }),
  )
  const contact = collect(
    new PlaneGeometry(),
    flat(0x010104, { map: glow, transparent: true, depthWrite: false, opacity: 0.86 }),
  )
  const bloom = collect(
    new PlaneGeometry(),
    flat(0xffffff, {
      map: glow,
      transparent: true,
      blending: AdditiveBlending,
      opacity: 0.8,
      depthWrite: false,
    }),
  )
  const rounded = collect(new RoundedBoxGeometry(1, 1, 1, 1, 0.126), tint(0xffffff, 0.5, 0.22))
  const bronze = 0xbb8a54
  const black = 0x191d25
  const carbon = 0x282a34

  function rod(
    a: readonly [number, number, number],
    b: readonly [number, number, number],
    r: number,
    c: ColorRepresentation,
    fn = cylinder,
  ): void {
    const u = new Vector3(a[0], a[1], a[2])
    const v = new Vector3(b[0], b[1], b[2])
    const q = new Quaternion().setFromUnitVectors(UP, v.clone().sub(u).normalize())
    const e = new Euler().setFromQuaternion(q)
    const m = u.clone().lerp(v, 0.5)
    fn(m.x, m.y, m.z, r, u.distanceTo(v), r, c, e.x, e.y, e.z)
  }

  function screen(
    map: Texture,
    w: number,
    h: number,
    x: number,
    y: number,
    z: number,
    rx = 0,
    ry = 0,
  ): Mesh {
    const o = panel(root, flat(0xffffff, { map }), w, h, x, y, z)
    o.rotation.set(rx, ry, 0, 'YXZ')
    return o
  }

  function legend(top: string, bottom: string, accent = '#f1bd85') {
    return tex(640, 232, (p, w, h) => {
      p.fillStyle = gradient(p, 0, 0, w, h, '#151820', '#07090e')
      p.fillRect(0, 0, w, h)
      p.textBaseline = 'middle'
      p.textAlign = 'center'
      p.fillStyle = accent
      p.font = '600 42px Arial'
      p.fillText(top, w / 2, 58, w - 46)
      p.fillStyle = '#faf3e7'
      p.font = '600 76px "PingFang SC",Arial,sans-serif'
      p.fillText(bottom, w / 2, 148, w - 44)
    })
  }

  const back = 12.44
  shell(0, HEIGHT + 2.945, 14.22, 4.82, 0.21, 3.8, 0x211f24)
  shell(0, HEIGHT + 2.735, 16.078, 4.91, 0.37, 0.16, black)
  for (const s of [-1, 1] as const) {
    stone(s * 1.704, HEIGHT + 1.3, 16.12, 1.448, 2.6, 0.24, 0x747179)
    wall(s * 2.385, HEIGHT + 1.52, 14.26, 0.17, 3.14, 3.94, 0xc3a891)
    steel(s * 2.275, HEIGHT + 0.077, 14.18, 0.056, 0.153, 3.89, 0x64564b)
    for (let i = 0; i < 22; i++) {
      const z = 12.52 + i * 0.158
      steel(s * 2.27, HEIGHT + 1.506, z, 0.062, 2.73, 0.034, 0x68503d)
    }
    lit(s * 2.189, HEIGHT + 1.46, 15.62, 0.033, 2.79, 0.04, gold)
    soft(s * 2.153, HEIGHT + 1.46, 15.62, 0.76, 4.55, 1, gold, 0, -s * H)
    lit(s * 1.78, HEIGHT + 2.833, 14.27, 0.045, 0.02, 3.55, gold)
    shell(s * 6.927, 5.42, back, 9.3, 10.1, 0.276, 0x201c23)
    for (let i = 0; i < 10; i++) {
      const x = s * (2.66 + 0.883 * i)
      wall(x, 4.927, 12.25, 0.842, 7.16, 0.137, 0x977f6e)
      for (let k = 0; k < 5; k++)
        steel(x + 0.162 * (k - 2), 4.885, 12.143, 0.05, 7.1, 0.092, 0x634b39)
    }
    steel(s * 2.24, HEIGHT + 1.48, 12.27, 0.18, 2.96, 0.32, 0x54463c)
    lit(s * 2.138, HEIGHT + 1.48, 12.405, 0.024, 2.92, 0.044, gold)
    soft(s * 2.125, HEIGHT + 1.48, 12.267, 0.38, 4.2, 1, gold, 0, -s * H)
    soft(s * 2.18, HEIGHT + 1.48, 12.082, 0.51, 4, 1, gold, 0, PI)
    shell(s * 2.645, HEIGHT + 1.38, 11.976, 0.8, 2.76, 0.19, 0x1c1e26)
    steel(s * 2.671, HEIGHT + 1.172, 11.859, 0.528, 0.044, 0.052, bronze)
  }

  shell(0, 7.48, back, 4.635, 5.9, 0.35, 0x1b1e2b)
  steel(0, HEIGHT + 2.902, 12.32, 4.662, 0.186, 0.3, 0x54463c)
  lit(0, HEIGHT + 2.8, 12.4, 4.376, 0.025, 0.046, gold)
  screen(legend('08    /    EXIT', '返回电梯'), 1.64, 0.595, 0, HEIGHT + 2.463, 12.129, 0, PI)
  for (let i = -2; i <= 2; i++) {
    const x = i * 1.91
    shell(x, 6.78, 11.895, 1.938, 2.846, 0.41, black)
    steel(x, 6.806, 11.652, 1.825, 2.316, 0.094, 0x243040)
    shell(x, 6.83, 11.591, 1.727, 2.15, 0.04, 0x0a111e)
    for (let k = 0; k < 6; k++) {
      lit(x - 0.724 + k * 0.139, 5.856, 11.561, 0.064, 0.026, 0.021, rng() > 0.3 ? 0xff9b4f : ice)
    }
  }

  const incline = -Math.atan(RISE / PITCH)
  const length = Math.hypot(10 * PITCH, HEIGHT)
  const carpet = surface('fabric', 2, 11, 0x594e5a)
  carpet.roughness = 0.95
  const floorStrip = (x: number, w: number) => {
    const o = panel(root, carpet, w, length, x, HEIGHT / 2, (START + rampEnd) / 2)
    o.rotation.x = -H + incline
    o.receiveShadow = true
    for (const side of [-1, 1] as const) {
      steel(
        x + side * (w / 2 - 0.061),
        HEIGHT / 2 - 0.007,
        (START + rampEnd) / 2,
        0.026,
        0.021,
        length,
        bronze,
        incline,
      )
    }
  }
  floorStrip(0, 1.93)
  for (const s of [-1, 1] as const) floorStrip(s * 10.083, 2.46)
  const rearFloor = panel(
    root,
    surface('fabric', 15, 6, 0x564d54),
    22.8,
    16.025 - rampEnd,
    0,
    HEIGHT,
    (16.025 + rampEnd) / 2,
  )
  rearFloor.rotation.x = -H
  rearFloor.receiveShadow = true
  const foreFloor = panel(
    root,
    surface('fabric', 15, 3, 0x403c47),
    22.8,
    3.17,
    0,
    0,
    (START - 3.5) / 2,
  )
  foreFloor.rotation.x = -H
  foreFloor.receiveShadow = true
  shell(0, -0.189, 3.5, 23, 0.295, 25.25, 0x10131d)

  const upholstery = surface('fabric', 1, 1)
  upholstery.roughness = 0.92
  const cushion = collect(new RoundedBoxGeometry(1, 1, 1, 1, 0.17), upholstery, true)
  const frame = collect(new RoundedBoxGeometry(1, 1, 1, 1, 0.115), tint(0xffffff, 0.38, 0.18))
  const widths = [0x635561, 0x605465, 0x6e5a62, 0x645c6b, 0x686171] as const
  const atlas = tex(640, 256, (p, w, h) => {
    p.fillStyle = '#1a1618'
    p.fillRect(0, 0, w, h)
    p.textAlign = 'center'
    p.textBaseline = 'middle'
    p.fillStyle = '#efc386'
    p.font = '600 78px Arial'
    for (let i = 0; i < 10; i++) {
      p.fillText(String.fromCharCode(65 + i), 64 + 128 * (i % 5), 64 + 128 * Math.floor(i / 5))
    }
  })
  const letters: number[] = []
  const indices: number[] = []
  const uvCoords: number[] = []

  for (let row = 0; row < 10; row++) {
    const z = layout.z(row)
    const base = layout.height(row)
    for (const s of [-1, 1] as const) {
      shell(s * 4.91, base / 2 - 0.08, z, 7.922, base + 0.16, PITCH, 0x2a2631)
      const x0 = s * 0.892
      const depth = 0.195
      const idx = letters.length / 3
      const u = (row % 5) / 5
      const v = 0.5 - 0.5 * Math.floor(row / 5)
      letters.push(
        x0,
        base + 0.252,
        z - (s * depth) / 2,
        x0,
        base + 0.252,
        z + (s * depth) / 2,
        x0,
        base + 0.421,
        z + (s * depth) / 2,
        x0,
        base + 0.421,
        z - (s * depth) / 2,
      )
      indices.push(idx, idx + 1, idx + 2, idx, idx + 2, idx + 3)
      uvCoords.push(u, v, u + 0.2, v, u + 0.2, v + 0.5, u, v + 0.5)

      for (let j = 0; j < layout.count; j++) {
        const x = s * layout.x(j)
        const yaw = layout.yaw(x)
        const color = widths[(rng() * widths.length) | 0]!
        frame(x, base + 0.659, z + 0.236, 0.567, 0.676, 0.104, 0x1e222c, 0.124, yaw)
        cushion(x, base + 0.697, z + 0.171, 0.55, 0.648, 0.139, color, 0.118, yaw)
        cushion(x, base + 0.955, z + 0.19, 0.503, 0.132, 0.149, color, 0.11, yaw)
        cushion(x, base + 0.448, z - 0.079, 0.539, 0.145, 0.495, color, -0.057, yaw)
        steel(x, base + 0.355, z - 0.06, 0.522, 0.08, 0.424, carbon, 0, yaw)
        steel(x, base + 0.204, z + 0.04, 0.146, 0.382, 0.112, black, 0, yaw)
        steel(x, base + 0.025, z + 0.034, 0.377, 0.045, 0.31, carbon)
        contact(x, base + 0.006, z, 0.976, 1, 1, 0xffffff, -H)
        steel(x + 0.036 * yaw, base + 0.837, z + 0.316, 0.286, 0.014, 0.012, 0x867461, 0.121, yaw)
        for (const d of [-1, 1] as const) {
          if (j > 0 && d === -1) continue
          const ax = x + s * d * 0.33
          const edge = (j === 0 && d === -1) || (j === layout.count - 1 && d === 1)
          steel(ax, base + 0.334, z + 0.042, 0.081, 0.582, 0.288, 0x25222b)
          rounded(ax, base + 0.615, z - 0.007, 0.104, 0.071, 0.506, 0x2d2a33)
          if (edge) {
            steel(ax, base + 0.305, z, 0.109, 0.502, 0.385, 0x38323a)
            lit(ax, base + 0.483, z + 0.201, 0.078, 0.017, 0.017, gold)
            soft(ax, base + 0.48, z + 0.213, 0.32, 0.35, 1, gold)
          }
        }
      }
      for (let k = 0; k < 2; k++) {
        const tz = z + ((k - 0.5) * PITCH) / 2
        const y = level(tz)
        lit(s * 0.83, y + 0.009, tz, 0.15, 0.008, 0.037, 0xffcc87, incline)
        soft(s * 0.82, y + 0.014, tz, 0.71, 0.55, 1, 0xffaa56, -H + incline)
        lit(s * 9.13, y + 0.007, tz, 0.18, 0.004, 0.039, 0xffcc87, incline)
      }
      contact(s * 4.914, base + 0.002, z + 0.213, 9.37, 0.525, 1, 0xffffff, -H)
    }
  }

  const signs = new BufferGeometry()
  signs.setAttribute('position', new Float32BufferAttribute(letters, 3))
  signs.setAttribute('uv', new Float32BufferAttribute(uvCoords, 2))
  signs.setIndex(indices)
  root.add(new Mesh(signs, flat(0xffffff, { map: atlas, side: DoubleSide })))

  shell(0, 4.793, -8.335, 23.8, 10.99, 0.563, 0x11121c)
  shell(0, 4.69, -8.036, 15.85, 6.37, 0.075, 0x282734)
  shell(0, 0.462, -5.544, 21.701, 1.062, 5.518, 0x15171f)
  steel(0, 0.897, -2.768, 21.735, 0.09, 0.052, carbon)
  lit(0, 0.929, -2.734, 21.67, 0.023, 0.028, ice)
  soft(0, 0.883, -2.699, 28, 0.379, 1, blue)
  for (let k = 0; k < 4; k++) {
    const z = -1.699 - k * 0.313
    const h = (k + 1) * 0.199
    shell(0, h * 0.5, z, 2.88, h, 0.316, 0x292935)
    steel(0, h - 0.025, z + 0.157, 2.89, 0.05, 0.027, 0x66534c)
    lit(0, h - 0.026, z + 0.174, 2.739, 0.013, 0.009, gold)
  }

  for (const s of [-1, 1] as const) {
    for (let i = 0; i < 20; i++) {
      const x = s * (7.996 + i * 0.174)
      steel(x, 4.86, -7.886, 0.098, 7.676, 0.257, 0x302e40, 0, s * 0.268)
    }
    for (let j = 0; j < 5; j++) {
      const x = s * (8.233 + 0.55 * j)
      const c = j === 1 ? 0xffbd72 : 0x98b9ff
      lit(x, 4.44, -7.71, 0.032, 6.63, 0.021, c)
      soft(x, 4.45, -7.691, 0.758, 9.11, 1, c)
    }
    for (let i = 0; i < 9; i++) {
      const y = 8.11 - i * 0.302
      const x = s * 9.795
      const z = -5.634 - (i / 8) ** 3 * 0.22
      rounded(x, y, z, 0.859, 0.296, 0.58, 0x20212a, -0.038 * i, -s * 0.24)
      steel(x, y, z + 0.234, 0.783, 0.214, 0.221, 0x070812, -0.038 * i, -s * 0.24)
    }
    for (let i = 0; i < 3; i++) {
      rod([s * (9.54 + i * 0.23), 8.1, -5.68], [s * 9.74, 9.8, -5.86], 0.011, black)
    }
    for (let i = 0; i < 2; i++) {
      rounded(s * (3.83 + i * 3.2), 1.138, -3.111, 0.744, 0.253, 0.357, black, -0.179)
      steel(s * (3.83 + i * 3.2), 1.245, -3.231, 0.629, 0.046, 0.148, 0x2d3441, -0.179)
    }
  }

  const lectern = -4.94
  steel(lectern, 1.042, -4.188, 0.769, 0.087, 0.602, carbon)
  steel(lectern, 1.521, -4.188, 0.533, 1.04, 0.318, 0x1a2130)
  lit(lectern - 0.266, 1.49, -4.016, 0.018, 0.846, 0.019, blue)
  steel(lectern, 2.08, -4.188, 0.796, 0.093, 0.554, 0x3e455a, -0.175)
  for (const s of [-1, 1] as const) {
    rod([lectern + 0.283 * s, 2.113, -4.053], [lectern + 0.209 * s, 2.367, -4.129], 0.009, black)
    rod([lectern + 0.209 * s, 2.367, -4.129], [lectern + 0.118 * s, 2.407, -4.228], 0.013, black)
    rod([lectern + 0.159 * s, 2.391, -4.186], [lectern + 0.109 * s, 2.412, -4.239], 0.021, carbon)
  }
  const logo = tex(192, 192, (p) => {
    p.fillStyle = '#151d30'
    p.fillRect(0, 0, 192, 192)
    p.fillStyle = '#e3eeff'
    p.scale(8, 8)
    p.fill(new Path2D('M2 3h12v5H7v9H2zM9 10h13v5h-8v6H9Z'))
  })
  screen(logo, 0.322, 0.322, lectern, 1.784, -4.024)

  for (const s of [-1, 1] as const) {
    shell(11.507 * s, 4.96, 2.02, 0.364, 10.47, 21.33, 0x252332)
    for (let i = 0; i < 15; i++) {
      const z = -7.455 + 1.373 * i
      const x = s * 11.164
      const a = s * (i % 2 ? 0.127 : -0.127)
      cloth(x, 4.81, z, 0.145, 9.75, 1.46, i % 2 ? 0x5b4f56 : 0x5a505e, 0, a)
      if (i % 3 === 0) {
        for (let j = 0; j < 7; j++) {
          wall(x - 0.197 * s, 4.91, z - 0.54 + j * 0.174, 0.214, 9.59, 0.078, 0xac8e7c, 0, s * 0.26)
        }
        lit(s * 10.796, 4.83, z - 0.044, 0.032, 8.42, 0.046, 0xedaf70)
        soft(s * 10.758, 4.85, z - 0.044, 0.88, 10.71, 1, 0xffa65e, 0, -s * H)
      }
      const height = level(z) + 0.225
      shell(s * 10.964, height, z, 0.207, 0.354, 1.386, black, incline)
      lit(s * 10.825, height + 0.05, z, 0.032, 0.032, 1.35, 0xc4875a, incline)
    }
    shell(10.46 * s, 5.071, 3.007, 1.66, 0.485, 18.527, black)
    steel(9.58 * s, 5.167, 3.007, 0.2, 0.325, 18.576, 0x6e5a4a)
    lit(9.478 * s, 5.204, 3.007, 0.022, 0.05, 18.49, 0xffcc83)
    soft(s * 9.458, 5.203, 2.91, 27.5, 0.577, 1, 0xffbc70, 0, -s * H)
    for (let k = 0; k < 38; k++) {
      const z = -6.033 + k * 0.49
      steel(9.652 * s, 5.787, z, 0.047, 0.951, 0.047, carbon)
    }
    for (let j = 0; j < 3; j++) {
      rod(
        [s * 9.631, 5.535 + j * 0.336, -6.108],
        [s * 9.631, 5.535 + j * 0.336, 12.34],
        0.026,
        bronze,
      )
    }
    for (let i = 0; i < 6; i++) {
      const z = -4.41 + i * 2.925
      lens(10.282 * s, 4.82, z, 0.098, 0.021, 0.098, gold)
      soft(10.273 * s, 4.791, z, 1.135, 1.135, 1, 0xfbb275, -H)
      soft(10.128 * s, level(z) + 0.012, z, 2.373, 2.74, 1, 0xea994f, -H + incline)
    }
  }

  shell(0, 5.122, 11.967, 21.774, 0.45, 0.467, black)
  lit(0, 5.19, 11.721, 19.116, 0.052, 0.033, gold)
  shell(0, 10.128, 1.911, 24.03, 0.31, 21.741, 0x171829)
  for (let i = 0; i < 35; i++) {
    const z = -7.79 + i * 0.587
    steel(0, 9.836, z, 22.87, 0.236, 0.104, 0x282a36)
    if (i % 3 === 2) {
      for (const s of [-1, 1] as const) {
        const x = (i * 0.056 + 4.91) * s
        lit(x, 9.707, z, 7.065, 0.024, 0.042, 0x958577)
      }
    }
  }
  for (const [y, z] of [
    [8.972, -7.088],
    [8.616, -4.921],
    [9.115, 2.174],
    [9.115, 8.468],
  ] as const) {
    for (const a of [0, 0.292]) {
      for (const b of [-0.14, 0.14]) {
        rod([-11.257, y + a, z + b], [11.257, y + a, z + b], 0.032, 0x383b4e)
      }
    }
    for (let i = 0; i < 68; i++) {
      const x = -11.246 + i * 0.329
      rod(
        [x, y + 0.29 * (i % 2), z + 0.14],
        [x + 0.329, y + 0.29 * ((i + 1) % 2), z + 0.14],
        0.017,
        0x414655,
      )
      if (i % 4 === 0) rod([x, y, z - 0.147], [x, y, z + 0.147], 0.019, carbon)
      if (i % 11 === 0) rod([x, y + 0.271, z], [x, 10, z], 0.03, carbon)
    }
  }
  for (let i = 0; i < 29; i++) {
    const x = (i - 14) * 0.694
    const c = i % 3 ? 0xf1b977 : 0xa1c5ff
    steel(x, 8.748, -7.006, 0.454, 0.249, 0.247, black)
    lit(x, 8.686, -6.874, 0.275, 0.079, 0.028, c)
    soft(x, 8.692, -6.851, 1.027, 0.752, 1, c)
    bloom(x, 8.677, -6.842, 0.52, 0.19, 1, c)
  }
  for (const [x, y, z, X, Y, Z, , , color] of show.lamps) {
    const dir = new Vector3(X - x, Y - y, Z - z).normalize()
    const at = (d: number): readonly [number, number, number] => [
      x + dir.x * d,
      y + dir.y * d,
      z + dir.z * d,
    ]
    const side = y < 2 ? -1 : 1
    steel(x, y + side * 0.324, z, 0.354, 0.22, 0.286, black)
    rod(at(-0.383), at(-0.062), 0.174, 0x262839)
    rod(at(-0.061), at(-0.01), 0.186, 0x414455)
    rod(at(-0.01), at(0.007), 0.136, color, lens)
    soft(x, y, z + 0.174, 2.52, 2.5, 1, color)
    bloom(x, y, z + 0.188, 0.727, 0.638, 1, color)
    bloom(x, y, z + 0.198, 2.33, 0.028, 1, color)
    lit(x, y, z + 0.15, 0.104, 0.072, 0.048, 0xf8fcff)
  }

  const cx = 1.51
  const cz = 11.659
  steel(cx, HEIGHT + 0.035, cz, 0.64, 0.07, 0.536, black)
  steel(cx, HEIGHT + 0.514, cz, 0.338, 0.978, 0.285, 0x383740)
  wall(cx, HEIGHT + 0.56, cz + 0.155, 0.295, 0.92, 0.036, 0x9a7963)
  rounded(cx, HEIGHT + 1.057, cz, 0.695, 0.094, 0.492, 0x242936, 0.378)
  const consoleMap = tex(672, 432, (p, w, h) => {
    p.fillStyle = '#071526'
    p.fillRect(0, 0, w, h)
    p.fillStyle = '#87ffe2'
    p.font = 'bold 29px Arial'
    p.fillText('08    /    SHOW CONTROL', 34, 55)
    p.fillStyle = '#eef4fe'
    p.font = '600 79px "PingFang SC", Arial, sans-serif'
    p.fillText('开发布会', 34, 181)
    p.fillStyle = '#829eb1'
    p.font = '500 31px Arial'
    p.fillText('彩排模式', 36, 241)
    p.fillStyle = '#81efd4'
    p.beginPath()
    p.roundRect(36, 298, 600, 98, 15)
    p.fill()
    p.fillStyle = '#102534'
    p.font = '600 40px Arial'
    p.textAlign = 'center'
    p.fillText('▶     开 始', 336, 363)
  })
  screen(consoleMap, 0.626, 0.42, cx, HEIGHT + 1.107, cz + 0.019, -H + 0.378)
  lit(cx, HEIGHT + 0.926, cz + 0.249, 0.432, 0.013, 0.015, 0x8ff5dc)
  contact(cx, HEIGHT + 0.005, cz, 1.14, 0.94, 1, 0xffffff, -H)

  for (const { b, cast } of batches) {
    const o = b.end()
    if (!o) continue
    o.castShadow = cast
    o.receiveShadow = cast
  }
}

export function theatre({ state, materials }: Partial<FloorBuildDeps> = {}): FloorRoom {
  const scene = new Scene()
  scene.background = new Color(0x080b13)
  scene.environmentIntensity = 0.14
  scene.fog = new FogExp2(0x101827, 0.014)
  const root = group(scene, 0, -HEIGHT, -REAR)
  const show = makeShow(root, layout, state ?? {})
  install(root, materials, show)

  const hemi = new HemisphereLight(0xd3e1ff, 0x624235, 1.05)
  const key = new DirectionalLight(0xf5d9c0, 1.38)
  key.position.set(4, 10, -3.1)
  key.target.position.set(0, 0.3, 1)
  key.castShadow = true
  key.shadow.mapSize.set(1024, 1024)
  Object.assign(key.shadow.camera, {
    left: -11,
    right: 11,
    top: 11,
    bottom: -11,
    near: 0.1,
    far: 32,
  })
  key.shadow.bias = -0.00024
  key.shadow.normalBias = 0.024
  root.add(hemi, key, key.target)

  const spill = new PointLight(0x638bff, 173, 23, 2)
  spill.position.set(0, 4.22, -6.37)
  root.add(spill)
  const rim = new PointLight(0xffbe80, 12.7, 7.4, 2)
  rim.position.set(0.1, 4.124, 13.836)
  root.add(rim)
  const brush = new PointLight(0xecd2a4, 9, 7.5, 2)
  brush.position.set(-4.905, 4.794, -2.42)
  root.add(brush)

  let time = 0
  let summary: RehearsalSummary | null = null

  function lights({ fire, flash, live, style }: ShowFrameResult): void {
    const quiet = style === 'quiet'
    const social = style === 'social'
    const opening = style === 'promo'
    hemi.intensity = opening ? 0.38 : quiet ? 0.34 : live ? 0.599 : 1.05
    key.intensity = opening ? 0.47 : quiet ? 0.41 : live ? 0.71 : 1.38
    spill.intensity = (opening ? 247 : quiet ? 115 : live ? 198 : 151) + fire * 117 + flash * 569
    const cold = 1 - fire
    spill.color.setRGB(
      0.12 + 0.87 * fire + (social ? 0.26 : 0) * cold,
      0.235 + 0.064 * fire + (quiet ? 0.47 : 0) * cold,
      1 - 0.928 * fire,
    )
    rim.intensity = live ? 3.16 : 12.7
  }

  function update(t: number, _dt?: number, company?: string): void {
    time = t
    if (!show.playing) lights(show.tick(-1, t, undefined, false, company))
  }

  function promo(t: number): CinematicShot {
    summary = null
    lights(show.promo(t))
    const aspect = (globalThis.innerWidth || 1920) / (globalThis.innerHeight || 1080)
    const wide = MathUtils.smoothstep(aspect, 0.72, 1.57)
    const x = -0.48 - 7.32 * wide + 0.34 * Math.sin(t * 0.17)
    const z = 11.04 + 0.22 * Math.cos(t * 0.19)
    const fov = (2 * Math.atan(0.79 / clamp(aspect, 1.39, 2.15)) * 180) / PI
    const turn =
      Math.atan2(-x, z + 8) - Math.atan(0.46 * wide * Math.tan((fov * PI) / 360) * aspect)
    return {
      eye: [x, 5.48 - HEIGHT + 0.09 * Math.sin(t * 0.23), z - REAR],
      look: [x + (z + 8) * Math.tan(turn), 3.01 - HEIGHT + 0.07 * Math.sin(0.25 * t), -8 - REAR],
      fov,
      caption: '',
    }
  }

  function cinematic(t: number, overrideSummary?: RehearsalSummary): CinematicShot | null {
    if (t < 0 || t >= show.duration) {
      summary = null
      lights(show.tick(-1, time))
      return null
    }
    summary ??= overrideSummary ? structuredClone(overrideSummary) : rehearsal(state)
    const frame = show.tick(t, time, summary)
    lights(frame)
    const aspect = (globalThis.innerWidth || 1920) / (globalThis.innerHeight || 1080)
    return {
      eye: [0, 4.32 - HEIGHT, 12.02 - REAR],
      look: [0, 3.39 - HEIGHT, -8 - REAR],
      fov: 38 + 15 * (1 - MathUtils.smoothstep(aspect, 0.64, 1.51)),
      caption: frame.caption,
      summary,
    }
  }

  update(0)

  return {
    scene,
    update,
    cinematic,
    promo,
    bounds: [-10.46, 10.46, -18.394, -0.3],
    obstacles: [
      [-11, -1.837, -4.227, -0.29],
      [1.837, 11, -4.227, -0.29],
      [-9.225, -0.621, -16.473, -5.433],
      [0.621, 9.225, -16.473, -5.433],
      [0.872, 2.148, -4.894, -3.814],
      [-1.752, 1.752, -18.74, -17.232],
    ],
    action: { name: '开发布会', point: [1.51, 1.127, -4.294], range: 2.16 },
    height: floorHeight,
  }
}
