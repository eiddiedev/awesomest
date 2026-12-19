import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import {
  BoxGeometry,
  BufferGeometry,
  CylinderGeometry,
  Euler,
  Float32BufferAttribute,
  type Material,
  type Object3D,
  PlaneGeometry,
  Quaternion,
  SphereGeometry,
  Vector3,
} from 'three/webgpu'
import {
  createAudienceMaterial,
  type TheatreUniforms,
} from '../../engine/render/tsl/TheatreShaders'
import { batch, flat, seed } from './geo'

const PI = Math.PI
const UP = new Vector3(0, 1, 0)

export interface AudienceLayout {
  count: number
  z(row: number): number
  height(row: number): number
  x(col: number): number
  yaw(x: number): number
}

export function profile(
  rings: readonly (readonly [number, number, number, number])[],
  sides = 13,
  hair = false,
): BufferGeometry {
  const positions: number[] = []
  const indices: number[] = []
  for (let k = 0; k < rings.length; k++) {
    const [y, w, d, z] = rings[k]!
    for (let j = 0; j < sides; j++) {
      const a = (2 * PI * j) / sides
      const c = Math.cos(a)
      const s = Math.sin(a)
      const grain = hair ? 0.0028 * Math.sin(3.7 * j + 0.28 * k) : 0
      positions.push((w + grain) * c, y + grain, z + (d + grain) * s)
      if (k) {
        const prev = (k - 1) * sides
        const cur = k * sides
        const l = (j + 1) % sides
        indices.push(prev + j, cur + j, prev + l, prev + l, cur + j, cur + l)
      }
    }
  }
  const geo = new BufferGeometry()
  geo.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

export function audience(
  scene: Object3D,
  uniforms: TheatreUniforms,
  phoneScreenMaterial: Material,
  layout: AudienceLayout | null = null,
): void {
  const rng = seed(92194)
  const skin = createAudienceMaterial(uniforms, false)
  const fabric = createAudienceMaterial(uniforms, true)
  const seatOpt = { extraAttributeName: 'aSeat' }

  const jacket = profile([
    [-0.34, 0.17, 0.11, 0],
    [-0.19, 0.211, 0.138, 0.006],
    [-0.064, 0.244, 0.138, 0.019],
    [-0.018, 0.239, 0.127, 0.023],
    [0.024, 0.204, 0.104, 0.019],
    [0.063, 0.111, 0.085, 0.012],
    [0.078, 0.083, 0.071, 0.008],
    [0.082, 0.012, 0.01, 0.008],
  ])
  const head = profile([
    [-0.113, 0.039, 0.062, -0.021],
    [-0.085, 0.068, 0.08, -0.012],
    [-0.034, 0.083, 0.091, 0],
    [0.022, 0.086, 0.104, 0.006],
    [0.06, 0.081, 0.098, 0.012],
    [0.097, 0.057, 0.069, 0.011],
    [0.112, 0.0001, 0.0001, 0.006],
  ])
  const shortHair = profile(
    [
      [-0.065, 0.049, 0.036, 0.054],
      [-0.043, 0.073, 0.06, 0.042],
      [-0.011, 0.083, 0.083, 0.024],
      [0.051, 0.091, 0.107, 0.008],
      [0.086, 0.082, 0.098, 0.005],
      [0.116, 0.055, 0.072, 0],
      [0.13, 0.027, 0.042, -0.013],
      [0.135, 0.001, 0.002, -0.019],
    ],
    15,
    true,
  )
  const longHair = profile(
    [
      [-0.251, 0.102, 0.048, 0.106],
      [-0.197, 0.12, 0.057, 0.089],
      [-0.124, 0.104, 0.067, 0.069],
      [-0.043, 0.095, 0.08, 0.046],
      [0.032, 0.094, 0.1, 0.017],
      [0.083, 0.086, 0.104, 0.012],
      [0.119, 0.058, 0.067, 0.004],
      [0.136, 0.002, 0.002, 0],
    ],
    15,
    true,
  )

  const jacketBatch = batch(scene, jacket, fabric, seatOpt)
  const faces = batch(scene, head, skin, seatOpt)
  const hair = [
    batch(scene, shortHair, skin, seatOpt),
    batch(scene, longHair, skin, seatOpt),
  ] as const
  const small = batch(scene, new SphereGeometry(1, 7, 5), skin, seatOpt)
  const seat = batch(
    scene,
    profile(
      [
        [-0.291, 0.231, 0.04, 0],
        [-0.27, 0.261, 0.074, 0],
        [0.184, 0.261, 0.065, 0.005],
        [0.26, 0.247, 0.064, 0.004],
        [0.278, 0.219, 0.057, 0.003],
        [0.295, 0.148, 0.045, 0.002],
        [0.298, 0.004, 0.001, 0],
      ],
      10,
    ),
    flat(0xffffff),
  )
  const band = batch(scene, new CylinderGeometry(1, 0.96, 1, 10, 1, true), fabric, seatOpt)
  const sleeve = batch(scene, new CylinderGeometry(0.84, 1, 1, 10), fabric, seatOpt)
  const parts = batch(scene, new BoxGeometry(), flat(0xffffff))
  const rgbs = batch(scene, new BoxGeometry(), flat(0xffffff))
  const caps = batch(scene, new BoxGeometry(), fabric, seatOpt)
  const phoneBody = batch(
    scene,
    new RoundedBoxGeometry(0.099, 0.171, 0.013, 2, 0.006),
    fabric,
    seatOpt,
  )
  const phoneScreen = batch(scene, new PlaneGeometry(), phoneScreenMaterial, seatOpt)

  function reach(
    a: readonly [number, number, number],
    b: readonly [number, number, number],
    r: number,
    color: number,
    seatOrigin: readonly [number, number, number],
  ): void {
    const u = new Vector3(a[0], a[1], a[2])
    const v = new Vector3(b[0], b[1], b[2])
    const p = u.clone().lerp(v, 0.5)
    const rot = new Euler().setFromQuaternion(
      new Quaternion().setFromUnitVectors(UP, v.clone().sub(u).normalize()),
    )
    sleeve.put(p.x, p.y, p.z, r, v.distanceTo(u), r, color, rot.x, rot.y, rot.z, seatOrigin)
  }

  const pick = <T>(arr: readonly T[]): T => arr[Math.floor(arr.length * rng())]!

  for (let row = 0; row < 10; row++) {
    const base = layout ? layout.height(row) : row * 0.181 + 0.041
    for (const sign of [-1, 1] as const) {
      const n = layout
        ? layout.count
        : Math.min(16, Math.ceil(((12.588 - row * 1.044) * 0.726) / 0.628))
      for (let j = 0; j < n; j++) {
        const x = sign * (layout ? layout.x(j) : 0.859 + j * 0.625)
        const z = layout ? layout.z(row) : -1.08 + row * 1.044 - x * x * 0.008
        const yaw = layout ? layout.yaw(x) : 0.041 * x
        const tilt = rng() * 0.1 - 0.053
        const fabricColor = pick([0x252438, 0x211f36, 0x231e2b])
        if (!layout) {
          seat.put(x, base + 0.674, z + 0.214, 1, 1, 1, fabricColor, 0.084, yaw)
          parts.put(x - sign * 0.27, base + 0.535, z, 0.048, 0.066, 0.509, 0x11151e, 0, yaw)
          if (j === 0)
            rgbs.put(x - sign * 0.276, base + 0.482, z + 0.242, 0.015, 0.028, 0.015, 0xf7b562)
          if (rng() < 0.06 && row < 7) continue
        }
        const shirt = pick([0x20242d, 0x3d4144, 0x131621, 0x171e29, 0x27272c, 0x16222b, 0x594e41])
        const tone = pick([0xa57757, 0x6d432d, 0xc79579, 0x946047, 0xb78367, 0x865a44])
        const hairColor = pick([
          0x100e0e, 0x201611, 0x171415, 0x302620, 0x1e1d1e, 0x38291d, 0x4e473d,
        ])
        const height = 0.9 + rng() * 0.21
        const ox = x + rng() * 0.117 - 0.058
        const y = base + 1.024 + (height - 1) * 0.69
        const seatOrigin: readonly [number, number, number] = [ox, y, z]
        const hx = ox + tilt * 0.67
        const hy = y + 0.193 + (height - 1) * 0.12
        const hz = z - 0.017 - rng() * 0.082
        const rot = yaw + (rng() - 0.5) * 0.54
        const lean = (rng() - 0.38) * 0.225

        jacketBatch.put(ox, y, z, 0.86 + rng() * 0.22, height, 1, shirt, 0, yaw, -tilt, seatOrigin)
        small.put(ox, y + 0.098, z - 0.03, 0.059, 0.11, 0.061, tone, 0, 0, 0, seatOrigin)
        const collar = rng()
        band.put(
          ox,
          y + 0.081,
          z - 0.022,
          0.079,
          0.06,
          0.081,
          collar < 0.27 ? 0x9a9389 : shirt,
          -0.072,
          yaw,
          -tilt,
          seatOrigin,
        )
        faces.put(hx, hy, hz, height, height, height, tone, lean, rot, -tilt, seatOrigin)
        for (const s of [-1, 1] as const) {
          small.put(
            hx + s * 0.083 * height,
            hy - 0.007,
            hz - s * 0.081 * rot,
            0.012,
            0.026,
            0.016,
            tone,
            0,
            rot,
            0,
            seatOrigin,
          )
        }
        const style = rng()
        if (style > 0.047) {
          hair[style < 0.24 ? 1 : 0].put(
            hx,
            hy,
            hz,
            height * (1 + rng() * 0.084),
            height * (0.928 + rng() * 0.23),
            height,
            hairColor,
            lean,
            rot,
            -tilt,
            seatOrigin,
          )
        }
        if (style > 0.945) {
          small.put(hx, hy + 0.063, hz + 0.006, 0.11, 0.091, 0.111, shirt, 0, 0, 0, seatOrigin)
          caps.put(
            hx + rot * 0.08,
            hy + 0.042,
            hz - 0.095,
            0.18,
            0.009,
            0.081,
            shirt,
            lean,
            rot,
            0,
            seatOrigin,
          )
        } else if (style > 0.88) {
          small.put(
            hx + 0.025 * rot,
            hy + 0.098,
            hz + 0.085,
            0.061,
            0.056,
            0.066,
            hairColor,
            0,
            0,
            0,
            seatOrigin,
          )
        } else if (style > 0.8) {
          for (let i = 0; i < 9; i++) {
            const a = i * 0.69
            small.put(
              hx + 0.06 * Math.cos(a),
              hy + 0.078 + 0.032 * rng(),
              hz + 0.067 * Math.sin(a),
              0.047,
              0.044,
              0.047,
              hairColor,
              0,
              0,
              0,
              seatOrigin,
            )
          }
        }
        const hasPhone =
          (row === 9 && j === 2 && sign > 0) ||
          (row === 8 && j === 1 && sign < 0) ||
          (row === 7 && j === 2 && sign > 0) ||
          (row === 5 && j === 0 && sign > 0) ||
          (row === 4 && j === 3 && sign < 0) ||
          (row === 2 && j === 6 && sign > 0) ||
          (row === 3 && j === 9 && sign < 0)
        if (hasPhone) {
          const px = hx - sign * 0.217
          const py = hy + 0.162 + rng() * 0.096
          const pz = hz - 0.072
          reach(
            [ox - sign * 0.201, y - 0.057, z],
            [ox - sign * 0.254, y + 0.078, z - 0.226],
            0.061,
            shirt,
            seatOrigin,
          )
          reach(
            [ox - sign * 0.254, y + 0.078, z - 0.226],
            [px - sign * 0.047, py - 0.071, pz - 0.032],
            0.043,
            shirt,
            seatOrigin,
          )
          small.put(
            px - sign * 0.038,
            py - 0.043,
            pz - 0.016,
            0.038,
            0.071,
            0.027,
            tone,
            -0.21,
            0,
            0,
            seatOrigin,
          )
          phoneBody.put(px, py, pz, 1, 1, 1, 0x101217, 0.107, 0, 0, seatOrigin)
          phoneScreen.put(px, py, pz + 0.009, 0.087, 0.15, 1, null, 0.107, 0, 0, seatOrigin)
          for (let k = 0; k < 4; k++) {
            small.put(
              px - sign * 0.045,
              py - 0.043 + k * 0.014,
              pz + 0.009,
              0.009,
              0.006,
              0.008,
              tone,
              0,
              0,
              0,
              seatOrigin,
            )
          }
        }
      }
    }
  }

  for (const set of [
    jacketBatch,
    faces,
    ...hair,
    small,
    seat,
    band,
    sleeve,
    parts,
    caps,
    rgbs,
    phoneBody,
    phoneScreen,
  ]) {
    set.end()
  }
}
