import { uniform } from 'three/tsl'
import {
  BoxGeometry,
  type ColorRepresentation,
  type Object3D,
  PlaneGeometry,
  RepeatWrapping,
  SphereGeometry,
} from 'three/webgpu'
import {
  BAY_SCALE,
  createGlazingMaterial,
  createLightFieldMesh,
  createOceanMaterial,
  createRainGlass,
  createSkyMaterial,
  inBayFog,
  type LampSpec,
} from '../../engine/render/tsl/BayShaders'
import { batch, box, cyl, flat, group, half, mesh, panel, seed, tex } from './geo'

const block = 2.5
const streetY = -4
const waterY = streetY - 0.45
const bridgeX = 11.15
const bridgeZ = -29.02
const bridgeAngle = 0.162

function wetStreet() {
  const rand = seed(200)
  const map = tex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#111728'
    ctx.fillRect(0, 0, w, h)
    // A block with half a street on each side. The texture repeats at the kerb.
    ctx.fillStyle = '#303d52'
    ctx.fillRect(44, 44, 424, 424)
    ctx.strokeStyle = '#62738d'
    ctx.strokeRect(45, 45, 422, 422)
    ctx.fillStyle = '#222e41'
    ctx.fillRect(56, 56, 400, 400)
    ctx.translate(w / 2, h / 2)
    for (let i = 0; i < 4; i++) {
      ctx.rotate(half)
      ctx.fillStyle = '#ac9373'
      ctx.fillRect(-213, -254, 426, 2)
      for (let k = -192; k < 204; k += 30) ctx.fillRect(k, -235, 13, 1)
      ctx.fillStyle = '#8c9bb5'
      for (let k = 0; k < 7; k++) ctx.fillRect(-209, -253 + k * 5, 14, 2)
      for (let k = 0; k < 12; k++) {
        const x = rand() * 370 - 185
        const y = rand() > 0.5 ? -244 : -226
        ctx.shadowBlur = 12
        ctx.shadowColor = ctx.fillStyle = i % 2 ? '#ff325d' : '#53e7ff'
        ctx.fillRect(x, y, 10 + rand() * 24, 3)
        ctx.shadowBlur = 0
      }
    }
  })
  map.wrapS = map.wrapT = RepeatWrapping
  return map
}

function neonSign(label: string, tint: string) {
  return tex(192, 768, (ctx, w, h) => {
    ctx.fillStyle = '#091126'
    ctx.fillRect(0, 0, w, h)
    ctx.shadowColor = ctx.strokeStyle = ctx.fillStyle = tint
    ctx.shadowBlur = 19
    ctx.lineWidth = 6
    ctx.strokeRect(9, 9, w - 18, h - 18)
    ctx.beginPath()
    ctx.arc(96, 102, 48, 0, Math.PI * 2)
    ctx.stroke()
    for (let j = 0; j < 3; j++) ctx.fillRect(41 + j * 15, 90 + j * 14, 80, 6)
    ctx.textAlign = 'center'
    ctx.font = 'bold 128px sans-serif'
    for (const [i, char] of [...label].entries()) ctx.fillText(char, 96, 304 + i * 161)
    ctx.font = 'bold 34px sans-serif'
    ctx.fillText('S F  / /  0 9', 96, 715)
    ctx.shadowBlur = 0
    ctx.fillStyle = '#04112f55'
    for (let y = 0; y < h; y += 5) ctx.fillRect(0, y, w, 1)
  })
}

export function bay(scene: Object3D) {
  scene.scale.setScalar(BAY_SCALE)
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
  ): void => {
    cityLamps.push({ x, y, z, color, diameter, power })
  }
  const coral = 0xff6585
  const ivory = 0xffebca
  const ice = 0x47faff
  const pink = 0xff277e
  const red = 0xff3044
  const skyDome = mesh(scene, new SphereGeometry(164, 44, 22), createSkyMaterial(tick), 0, 0, 0)
  skyDome.renderOrder = -5
  mesh(scene, new PlaneGeometry(260, 260), createOceanMaterial(tick), 0, waterY, 0).rotation.x =
    -half

  const glazingInstanced = inBayFog(createGlazingMaterial({ instanced: true }), tick)
  const glazingStatic = inBayFog(createGlazingMaterial({ instanced: false }), tick)
  const blocks = batch(scene, new BoxGeometry(), glazingInstanced, { storeDimensions: true })
  const roof = batch(scene, new BoxGeometry(), inBayFog(flat(0xffffff), tick))
  const neon = batch(scene, new BoxGeometry(), inBayFog(flat(0xffffff), tick, 3.2))
  const signs = [
    inBayFog(flat(0xffffff, { map: neonSign('星港站', '#36faff') }), tick, 2.4),
    inBayFog(flat(0xffffff, { map: neonSign('雲端社', '#ff227c') }), tick, 2.4),
    inBayFog(flat(0xffffff, { map: neonSign('電波塔', '#c687ff') }), tick, 2.4),
  ] as const

  function tower(
    x: number,
    z: number,
    w: number,
    h: number,
    d: number,
    cap: boolean,
    sign?: 0 | 1 | 2,
  ) {
    const top = streetY + h
    blocks.put(x, streetY + h / 2, z, w, h, d)

    // Pick the entire roof profile before culling details to keep the seeded
    // skyline stable when the fog cutoff changes.
    const paint = rng() > 0.42 ? 0x23334a : 0x14243b
    const accent = rng() < 0.42 ? pink : rng() > 0.25 ? ice : 0x986aff
    const ht = cap ? 0.22 + rng() * 0.51 : 0.1
    const edge = cap && h > 4 ? (rng() > 0.5 ? 1 : -1) : 0
    const vents = [rng(), rng(), rng()]
    const post = h > 4 ? 0.22 + rng() * 0.84 : 0
    if (Math.hypot(x, z) >= 32) return

    roof.put(x, top, z, w + 0.015, 0.04, d + 0.016, paint)
    if (cap) {
      neon.put(x, top + 0.043, z, w, 0.042, d, accent)
      roof.put(x, top + 0.105, z, w, 0.083, d, paint)
      blocks.put(x, top + 0.14 + ht / 2, z, w * 0.76, ht, d * 0.71)
      roof.put(x, top + 0.14 + ht, z, w * 0.78, 0.047, d * 0.74, paint)
      if (edge) {
        for (const offset of [0, 0.084]) {
          const xx = x + edge * (w / 2 - offset)
          neon.put(xx, top - h * 0.36, z + d / 2, 0.025, h * 0.72, 0.026, accent)
          neon.put(
            x + w / 2,
            top - h * 0.36,
            z - edge * (d / 2 - offset),
            0.026,
            h * 0.72,
            0.025,
            accent,
          )
        }
        for (const side of [-1, 1]) {
          lamp(x + (side * w) / 2, top + 0.05, z + d / 2, accent, 0.76, 0.76)
        }
      }
    } else {
      roof.put(x, top + 0.065, z, w * 0.74, 0.1, d * 0.64, paint)
    }
    for (const [j, vent] of vents.entries()) {
      const dx = (j - 1) * w * 0.21
      const dz = (vent - 0.5) * d * 0.36
      roof.put(x + dx, top + ht + (cap ? 0.21 : 0.073), z + dz, w * 0.16, 0.14, d * 0.23, paint)
    }
    if (post) {
      const base = top + ht + (cap ? 0.14 : 0)
      roof.put(x, base + post / 2, z, 0.021, post, 0.022, paint)
      neon.put(x, base + post, z, 0.039, 0.053, 0.039, red)
      lamp(x, base + post, z, red, 0.46, 1.25)
    }
    if (sign !== undefined) {
      const y = top - 1.72
      const side = Math.abs(x) > Math.abs(z)
      const xx = side ? x - Math.sign(x) * (w / 2 + 0.027) : x + w * 0.2
      const zz = side ? z + d * 0.18 : z + d / 2 + 0.027
      const ad = panel(scene, signs[sign], 0.69, 2.76, xx, y, zz)
      if (side) ad.rotation.y = -Math.sign(x) * half
      for (let j = -1; j <= 1; j++) lamp(xx, y + j, zz, [ice, pink, 0xc687ff][sign]!, 2.9, 0.29)
    }
  }

  // Land parcels share street boundaries. Only the middle of the bay is open water.
  // Generate the paving and the buildings from the same integer block ranges.
  const streets = inBayFog(flat(0xffffff, { map: wetStreet() }), tick)
  function district(x0: number, x1: number, z0: number, z1: number) {
    const w = (x1 - x0) * block
    const d = (z1 - z0) * block
    const x = ((x0 + x1) * block) / 2
    const z = ((z0 + z1) * block) / 2
    const plane = new PlaneGeometry(w, d)
    const uv = plane.attributes.uv!
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (x1 - x0), uv.getY(i) * (z1 - z0))
    mesh(scene, plane, streets, x, streetY, z).rotation.x = -half
    roof.put(x, streetY - 0.35, z, w, 0.66, d, 0x1c2841)
    for (let i = x0; i < x1; i++) {
      for (let j = z0; j < z1; j++) {
        const cx = (i + 0.5) * block
        const cz = (j + 0.5) * block
        const radius = Math.hypot(cx, cz)
        if (radius < 5 || radius > 62) continue
        if (i === -2 && j === -10) continue // pyramid
        const width = 1.12 + rng() * 0.71
        const depth = 1.14 + rng() * 0.7
        const near = radius < 10 || (Math.abs(cx) < 10 && cz < 0 && cz > -17.5)
        // Keep low-rise blocks beneath the elevated bridge and in front of the landmarks.
        const approach = bridgeZ - (cx - bridgeX) * Math.tan(bridgeAngle)
        const underBridge = Math.abs(cz - approach) < 1.76 && cx > -20 && cx < 42
        const height = near ? 0.46 + rng() * 1.67 : 1.1 + rng() ** 1.7 * 9.6
        const h = underBridge ? Math.min(height, 1.6) : height
        if (i === -3 && j === -5) tower(cx, cz, 1.78, 7.44, 1.59, true, 1)
        else if (i === 4 && j === -5) tower(cx, cz, 1.67, 8.39, 1.62, true, 0)
        else if (i === 0 && j === -9) tower(cx, cz, 1.58, 9.04, 1.58, true, 2)
        else if (i === 0 && j === -8) tower(cx, cz, width, 4.22, depth, rng() < 0.28)
        else if (i === 5 && j === 1) tower(cx, cz, 1.64, 7.46, 1.53, true, 1)
        else if (i === -5 && j === 2) tower(cx, cz, 1.72, 7.15, 1.57, true, 0)
        else tower(cx, cz, width, h, depth, rng() < 0.28)
      }
    }
  }
  district(-24, 24, -7, 24)
  district(-24, 1, -22, -7)
  district(10, 24, -22, -7)
  district(-24, 24, -26, -22)
  neon.put(13.75, streetY + 0.02, -17.5, 22.5, 0.04, 0.04, ice)
  neon.put(2.5, streetY + 0.02, -36.25, 0.04, 0.04, 37.5, pink)
  blocks.end()
  roof.end()
  neon.end()
  const pyramid = group(scene, -3.75, streetY, -23.75)
  const spire = cyl(pyramid, glazingStatic, 0.089, 11.54, 0, 5.77, 0, 1.55, 4)
  spire.rotation.y = 0.785
  for (const side of [-1, 1] as const) {
    box(pyramid, glazingStatic, 0.31, 6.66, 0.48, side * 0.51, 3.33, 0)
  }
  cyl(pyramid, flat(0xe6cba4), 0.023, 0.46, 0, 11.75, 0, 0.092, 4).rotation.y = 0.785
  cyl(pyramid, flat(0x253b5a), 0.016, 0.32, 0, 12.065, 0)
  lamp(-3.75, 8.24, -23.75, red, 0.29, 1.12)
  lamp(-3.75, 7.84, -23.65, ivory, 0.56, 0.46)
  scene.add(createLightFieldMesh(cityLamps, tick))

  // West span of the Bay Bridge. The light string actually follows each cable,
  // with two lanes advancing in opposite directions along the upper deck.
  const bridge = group(scene, bridgeX, -0.62, bridgeZ)
  bridge.rotation.y = bridgeAngle
  const iron = batch(bridge, new BoxGeometry(), inBayFog(flat(0xffffff), tick))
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
        iron.put(x, y, z + 0.09, 0.078, 0.033, 0.018, 0x55daff)
        roadLamp(x, y, z + 0.132, coral, 0.228, 0.87)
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
    iron.put(x, -3.62, 0, 0.76, 0.98, 1.82, steel)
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
          iron.put(x, y + 0.037, z, 0.041, 0.045, 0.041, 0x8feaff)
          roadLamp(x, y + 0.052, z, ivory, i % 4 ? 0.33 : 0.475, 1.38)
        }
        if (i % 3 === 0) {
          iron.put(x, 0.133, z, 0.024, 0.205, 0.024, steel)
          roadLamp(x, 0.239, z, i % 4 ? coral : ivory, 0.385, 0.94)
        }
      }
    }
  }
  iron.put(0, 0, 0, 61, 0.085, 1.21, steel)
  iron.put(0, -0.26, 0, 61, 0.056, 1.21, steel)
  iron.put(0, -0.069, 0.602, 61, 0.013, 0.026, 0xe82d77)
  iron.end()

  for (let i = 0; i < 244; i++) {
    roadLamp(
      -30.5 + rng() * 61,
      0.083,
      (i % 2 ? 0.45 : 0.03) + rng() * 0.084,
      i % 2 ? red : ivory,
      0.215 + rng() * 0.088,
      0.54 + rng() * 0.58,
      i % 2 ? 0.365 : -0.41,
    )
  }
  bridge.add(createLightFieldMesh(roadLamps, tick))

  return {
    glass: createRainGlass(tick),
    update(t: number) {
      tick.value = t
    },
  }
}
